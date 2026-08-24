import { config, isUploadConfigured } from './config';
import { getSupabase } from './supabase';
import { buildPublicUrl } from './image-processing';

export interface UploadResult {
  storageKey: string;
  publicUrl: string;
}

function uploadConfigurationError(): string {
  return 'Image upload is not configured. Set VITE_UPLOAD_API_URL to your deployed Cloudflare Worker URL.';
}

function networkUploadError(): string {
  return 'Could not reach the upload service. Check that the Cloudflare R2 Worker is deployed and VITE_UPLOAD_API_URL is correct.';
}

export async function uploadImageToR2(
  blob: Blob,
  storageKey: string
): Promise<UploadResult> {
  if (!isUploadConfigured()) {
    throw new Error(uploadConfigurationError());
  }

  const supabase = getSupabase();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('You must be logged in to upload images.');
  }

  const formData = new FormData();
  formData.append('file', blob, 'image.webp');
  formData.append('storageKey', storageKey);

  const baseUrl = config.uploadApiUrl.replace(/\/$/, '');

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      body: formData,
    });
  } catch {
    throw new Error(networkUploadError());
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Upload failed (${response.status}). Check Worker logs.`);
  }

  const result = await response.json();
  return {
    storageKey: result.storageKey,
    publicUrl: result.publicUrl || buildPublicUrl(storageKey, config.r2PublicUrl),
  };
}

export async function deleteImageFromR2(storageKey: string): Promise<void> {
  if (!isUploadConfigured()) return;

  const supabase = getSupabase();
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) return;

  const baseUrl = config.uploadApiUrl.replace(/\/$/, '');

  try {
    await fetch(`${baseUrl}/delete`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ storageKey }),
    });
  } catch {
    // Best-effort delete; ignore network errors
  }
}

export function getUploadStatusMessage(): string | null {
  if (!isUploadConfigured()) {
    return 'R2 upload Worker not configured — set VITE_UPLOAD_API_URL in .env.';
  }
  return 'Images are stored in Cloudflare R2 via the secure upload Worker.';
}
