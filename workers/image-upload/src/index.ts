interface Env {
  BUCKET: R2Bucket;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  R2_PUBLIC_URL: string;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB processed WEBP
const STORAGE_KEY_PATTERN = /^products\/[a-z0-9-]+\/[a-f0-9-]+\/[a-f0-9-]+\.webp$/;

async function verifyAdmin(request: Request, env: Env): Promise<boolean> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return false;

  const token = authHeader.slice(7);
  const response = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    },
  });

  if (!response.ok) return false;
  const user = await response.json() as { id: string };

  const adminCheck = await fetch(
    `${env.SUPABASE_URL}/rest/v1/admin_users?id=eq.${user.id}&select=id`,
    {
      headers: {
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      },
    }
  );

  if (!adminCheck.ok) return false;
  const admins = await adminCheck.json() as Array<{ id: string }>;
  return admins.length > 0;
}

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  };
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders() },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders() });
    }

    const url = new URL(request.url);

    if (url.pathname === '/upload' && request.method === 'POST') {
      const isAdmin = await verifyAdmin(request, env);
      if (!isAdmin) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }

      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      const storageKey = formData.get('storageKey') as string | null;

      if (!file || !storageKey) {
        return jsonResponse({ error: 'Missing file or storage key' }, 400);
      }

      if (!STORAGE_KEY_PATTERN.test(storageKey)) {
        return jsonResponse({ error: 'Invalid storage key format' }, 400);
      }

      if (file.size > MAX_FILE_SIZE) {
        return jsonResponse({ error: 'File too large' }, 400);
      }

      if (file.type !== 'image/webp') {
        return jsonResponse({ error: 'Only WEBP images are accepted' }, 400);
      }

      try {
        await env.BUCKET.put(storageKey, file.stream(), {
          httpMetadata: { contentType: 'image/webp' },
        });

        const publicUrl = `${env.R2_PUBLIC_URL.replace(/\/$/, '')}/${storageKey}`;
        return jsonResponse({ storageKey, publicUrl });
      } catch {
        return jsonResponse({ error: 'Upload failed' }, 500);
      }
    }

    if (url.pathname === '/delete' && request.method === 'POST') {
      const isAdmin = await verifyAdmin(request, env);
      if (!isAdmin) {
        return jsonResponse({ error: 'Unauthorized' }, 401);
      }

      const body = await request.json() as { storageKey?: string };
      if (!body.storageKey || !STORAGE_KEY_PATTERN.test(body.storageKey)) {
        return jsonResponse({ error: 'Invalid storage key' }, 400);
      }

      try {
        await env.BUCKET.delete(body.storageKey);
        return jsonResponse({ success: true });
      } catch {
        return jsonResponse({ error: 'Delete failed' }, 500);
      }
    }

    return jsonResponse({ error: 'Not found' }, 404);
  },
};
