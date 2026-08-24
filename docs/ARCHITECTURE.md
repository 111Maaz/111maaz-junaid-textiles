# Architecture

## Overview

Junaid Textiles is a **React 19 + Vite 7** single-page application evolved into a dynamic product catalogue with an owner admin panel. The public showroom preserves the existing premium one-page design; catalogue and admin features are added via new routes.

## Current Stack (Preserved)

| Layer | Technology |
|-------|------------|
| Frontend | React 19, TypeScript, Vite 7 |
| Routing | Wouter |
| Styling | Tailwind CSS v4, shadcn/ui (Radix) |
| Animation | Framer Motion |
| Data fetching | TanStack React Query |
| Deployment (frontend) | Vercel (Speed Insights present) |

## New Stack (Catalogue System)

| Layer | Technology | Purpose |
|-------|------------|---------|
| Database | Supabase PostgreSQL | Categories, products, image metadata |
| Auth | Supabase Auth | Owner/admin login |
| Security | Row Level Security (RLS) | Public read / admin write separation |
| Object storage | Cloudflare R2 | Product image files (WEBP) |
| Upload API | Cloudflare Worker | Authenticated R2 upload/delete; secrets never in browser |
| Image processing | Browser Canvas API | Crop, resize, compress, WEBP conversion before upload |

## System Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Public Website (Vite SPA)                 │
│  Home · /collections/:slug · /products/:code · /search    │
└──────────────────────────┬──────────────────────────────────┘
                           │ read (anon key + RLS)
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                      Supabase                                │
│  PostgreSQL (categories, products, product_images)          │
│  Auth (admin users) · RLS policies                         │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────┴──────────────────────────────────┐
│                    Admin Panel (/admin/*)                    │
│  Login · Products · Categories · Camera/Upload               │
└──────────┬───────────────────────────────┬────────────────────┘
           │ mutate (auth + RLS)          │ upload processed WEBP
           ▼                              ▼
    Supabase DB                   Cloudflare Worker
                                         │
                                         ▼
                                   Cloudflare R2
                              products/{slug}/{id}/{img}.webp
```

## Route Architecture

| Route | Purpose |
|-------|---------|
| `/` | Existing homepage (preserved) |
| `/collections/:slug` | Category product grid |
| `/products/:code` | Product detail page |
| `/search` | Catalogue search |
| `/custom-orders` | Custom tailoring enquiry (not a catalogue category) |
| `/admin` | Admin dashboard (auth required) |
| `/admin/login` | Supabase Auth login |
| `/admin/reset-password` | New password after email reset link |
| `/admin/products` | Product list |
| `/admin/products/new` | Add product |
| `/admin/products/:id/edit` | Edit product |
| `/admin/categories` | Category management |

## Key Design Decisions

1. **No full rebuild** — Existing hero, navbar, footer, typography, and sections are preserved.
2. **Client-side image processing** — Crop/resize/WEBP conversion runs in the browser before upload. Keeps the Worker simple and works well for mobile admin usage.
3. **Category-level image config** — Aspect ratio and dimensions stored in `categories` table, not hardcoded in components.
4. **Stable product codes** — `JT-SHW-001` style codes generated via database function with per-category sequences; codes preserved when published.
5. **Portable configuration** — All credentials via environment variables; no hardcoded account ownership.

## Directory Structure

```
docs/                    # Project documentation (source of truth)
supabase/migrations/     # Versioned SQL schema
workers/image-upload/    # Cloudflare Worker for R2
src/
  lib/                   # supabase, config, whatsapp, image-processing, upload
  types/                 # TypeScript types
  hooks/                 # React Query hooks
  components/
    catalogue/           # Public catalogue UI
    admin/               # Admin panel UI
  pages/
    collections/         # Category + product detail
    admin/               # Admin pages
```

## Portability

The application can be moved to the client's own Supabase project, Cloudflare account, R2 bucket, and domain by updating environment variables only. No application code changes required.
