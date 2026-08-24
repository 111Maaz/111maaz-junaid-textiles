# Junaid Image Upload Worker

Secure upload/delete API for product images. Uses **R2 bucket binding** — R2 API tokens are **not** stored in this Worker.

## Required configuration

### 1. `wrangler.toml` → `[vars]` (non-secret, committed)

| Variable | Where to get it | Example |
|----------|-----------------|---------|
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL | `https://abcdefgh.supabase.co` |
| `R2_PUBLIC_URL` | Cloudflare R2 → bucket `junaid-textiles-media` → Public access or custom domain | `https://pub-xxxx.r2.dev` |

Edit `workers/image-upload/wrangler.toml` and replace the placeholder values.

### 2. Worker secret (encrypted, never committed)

| Variable | Where to get it | How to set |
|----------|-----------------|------------|
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` key | `npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY` |

This is the **only secret** the Worker needs. Wrangler encrypts it in Cloudflare; it is not written to source control.

### 3. R2 bucket binding (in `wrangler.toml`, not an env var)

```toml
[[r2_buckets]]
binding = "BUCKET"
bucket_name = "junaid-textiles-media"
```

Cloudflare grants the Worker access to the bucket at runtime. **Do not** add `R2_ACCESS_KEY_ID` or `R2_SECRET_ACCESS_KEY` to the Worker.

### 4. R2 User API token — not used by this Worker

If you created an R2 API token with Object Read & Write for `junaid-textiles-media`, keep it in a password manager or Cloudflare dashboard only. Use it for:

- S3-compatible clients (e.g. local backup scripts)
- CI/CD that talks to R2 outside Workers

**Do not** put it in:

- `wrangler.toml`
- `.dev.vars` (for this Worker)
- Frontend `.env`
- Git

## Local development

```bash
cd workers/image-upload
npm install
cp .dev.vars.example .dev.vars
# Edit .dev.vars — add SUPABASE_SERVICE_ROLE_KEY only
# Edit wrangler.toml [vars] with real SUPABASE_URL and R2_PUBLIC_URL
npm run dev
```

## Deploy

```bash
cd workers/image-upload
npm install
npx wrangler login
# Set secret once (or again after rotation):
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npm run deploy
```

After deploy, copy the Worker URL (e.g. `https://junaid-image-upload.<account>.workers.dev`) into the frontend:

```env
VITE_UPLOAD_API_URL=https://junaid-image-upload.<account>.workers.dev
```

## Frontend variables (separate from Worker)

Set in project root `.env` (see `.env.example`):

| Variable | Purpose |
|----------|---------|
| `VITE_R2_PUBLIC_URL` | Same base URL as Worker `R2_PUBLIC_URL` — used to display images |
| `VITE_UPLOAD_API_URL` | Deployed Worker URL |

Never put `SUPABASE_SERVICE_ROLE_KEY` or R2 API tokens in frontend env vars.
