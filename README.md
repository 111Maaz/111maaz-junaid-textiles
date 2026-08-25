# Junaid Textiles — Luxury Heritage Website

A luxury digital flagship website for Junaid Textiles, Hyderabad's premier destination for traditional menswear — Sherwanis, Suits, Kurta Pajamas, and Custom Tailoring.

Includes a dynamic product catalogue, owner admin panel, Supabase backend, and Cloudflare R2 image storage.

## Quick Start (Local)

```bash
npm install
cp .env.example .env   # then fill in your values
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

```bash
npm run build      # production build
npm run typecheck  # TypeScript check
npm run preview    # preview production build locally
```

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite 7 |
| Styling | Tailwind CSS v4, shadcn/ui |
| Routing | Wouter |
| Data | TanStack React Query + Supabase |
| Auth | Supabase Auth (admin panel) |
| Images | Cloudflare R2 + Worker |
| Hosting | Vercel (frontend) |

## Environment Variables

Copy `.env.example` → `.env` for local development. **Never commit `.env`.**

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | Yes | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase anon (public) key |
| `VITE_R2_PUBLIC_URL` | Yes | R2 public bucket URL |
| `VITE_UPLOAD_API_URL` | Yes | Deployed Cloudflare Worker URL |
| `VITE_WHATSAPP_NUMBER` | Yes | WhatsApp contact number |
| `VITE_SITE_URL` | Yes | Public site URL (password-reset links) |

Full setup: [`docs/ENVIRONMENT.md`](docs/ENVIRONMENT.md)  
Disaster recovery / full rebuild: [`docs/DISASTER_RECOVERY.md`](docs/DISASTER_RECOVERY.md)

## Deploy to Vercel (via GitHub)

### 1. Push to GitHub

```bash
git add .
git commit -m "Initial catalogue + admin deployment"
git push -u origin main
```

### 2. Import in Vercel

1. [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repo
2. Framework preset: **Vite** (auto-detected)
3. Build command: `npm run build`
4. Output directory: `dist`
5. `vercel.json` in this repo configures SPA routing rewrites

### 3. Set Vercel environment variables

Add these in **Vercel → Project → Settings → Environment Variables** (Production + Preview):

```
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_R2_PUBLIC_URL=https://pub-xxxx.r2.dev
VITE_UPLOAD_API_URL=https://junaid-image-upload.YOUR_ACCOUNT.workers.dev
VITE_WHATSAPP_NUMBER=918978678653
VITE_SITE_URL=https://YOUR-VERCEL-DOMAIN.vercel.app
```

> **Important:** `VITE_SITE_URL` must match your live Vercel URL (or custom domain). It is baked in at build time — redeploy after changing it.

### 4. Supabase redirect URLs (required for admin password reset)

In **Supabase → Authentication → URL Configuration → Redirect URLs**, add:

```
http://localhost:5173/admin/reset-password
https://YOUR-VERCEL-DOMAIN.vercel.app/admin/reset-password
```

Set **Site URL** to your production domain when live.

### 5. Cloudflare Worker (images)

The frontend does **not** deploy with Vercel. Deploy the image Worker separately:

```bash
cd workers/image-upload
npm install
npx wrangler login
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npm run deploy
```

See [`workers/image-upload/README.md`](workers/image-upload/README.md)

### 6. Supabase database

Run migrations in order in Supabase SQL Editor:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_seed_categories.sql`
3. `supabase/migrations/003_fix_category_code_sequences.sql`
4. `supabase/migrations/004_admin_category_rpc.sql`

Create admin user in Supabase Auth, then:

```sql
INSERT INTO admin_users (id, email)
VALUES ('your-auth-user-uuid', 'owner@email.com');
```

## Routes

| Route | Description |
|-------|-------------|
| `/` | Homepage |
| `/collections/:slug` | Category product grid |
| `/products/:code` | Product detail |
| `/search` | Catalogue search |
| `/custom-orders` | Custom tailoring enquiry |
| `/admin/login` | Owner login |
| `/admin/reset-password` | Password reset (from email) |
| `/admin` | Admin dashboard |

## Documentation

| Doc | Contents |
|-----|----------|
| [Catalogue Blueprint](docs/CATALOGUE_BLUEPRINT.md) | **Reusable template** for new clients (same logic, new brand) |
| [Architecture](docs/ARCHITECTURE.md) | System design |
| [Database](docs/DATABASE.md) | Schema & migrations |
| [Security](docs/SECURITY.md) | Auth, RLS, upload security |
| [Image Pipeline](docs/IMAGE_PIPELINE.md) | Crop, WEBP, R2 |
| [Admin Panel](docs/ADMIN.md) | Owner workflows |
| [Environment](docs/ENVIRONMENT.md) | Env var reference |
| [Implementation Status](docs/IMPLEMENTATION_STATUS.md) | Feature completion checklist |
| [Disaster Recovery](docs/DISASTER_RECOVERY.md) | Full infrastructure rebuild |

## Project Structure

```
docs/                      # Project documentation
supabase/migrations/       # Database schema (run in Supabase)
workers/image-upload/      # Cloudflare R2 upload Worker
src/
  components/
    Navbar.tsx             # Desktop nav + mobile Sheet menu
    Footer.tsx             # Home only
    ScrollToTop.tsx
    admin/                 # Admin panel UI
    catalogue/             # ProductCard, galleries, lightbox, infinite grid
  hooks/                   # React Query, auth, infinite scroll, swipe
  lib/                     # Supabase, config, layout, routes, upload, images
  pages/
    admin/                 # Admin pages
    collections/           # Category + product pages
  types/                   # TypeScript types
```

## Requirements

- Node.js 18+
- npm 9+

## What NOT to commit

- `.env` (secrets)
- `workers/image-upload/.dev.vars` (service role key)
- `.vercel/` (local Vercel CLI state)
- R2 API tokens or Supabase `service_role` key
