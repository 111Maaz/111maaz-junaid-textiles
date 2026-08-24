# Admin Panel

## Access

- URL: `/admin`
- Login: `/admin/login` (Supabase Auth email/password)
- Password reset: `/admin/login` → **Forgot password?** → email link → `/admin/reset-password`
- Session persists until **Sign Out** — returning via Owner Login auto-redirects to dashboard if still signed in
- First-time setup: create admin user in Supabase, add to `admin_users` table (see [`DISASTER_RECOVERY.md`](./DISASTER_RECOVERY.md))

## Dashboard Sections

| Section | Route | Capabilities |
|---------|-------|--------------|
| Dashboard | `/admin` | Overview, quick links |
| Products | `/admin/products` | List, search, publish/unpublish |
| Add Product | `/admin/products/new` | Create with images |
| Edit Product | `/admin/products/:id/edit` | Full edit |
| Categories | `/admin/categories` | CRUD, reorder, activate/deactivate |

## Add Product Flow

1. Select category (required)
2. Product code auto-generated on save
3. Product name (optional — fallback name generated from category + code)
4. Description (optional)
5. Images (1–4 required to publish):
   - **[ Upload from Device ]** — file picker
   - **[ Take Photo ]** — camera with category framing guide
6. Image management: preview, remove, reorder, primary indicator
7. Counter: `Images: X / 4`
8. Publish toggle

### Validation (frontend + backend)

- Category required
- At least 1 image to publish
- Max 4 images (UI disables further selection)
- Unique product code (DB constraint)

## Edit Product

- Change name, description, category
- Add/remove/reorder/replace images
- Publish/unpublish
- **Product codes are stable** once published — category change does not alter existing code

## Category Management

- Add new categories (e.g. Shirts, Pants, Blazers)
- Edit name, slug, description, image config
- Reorder via display_order
- Deactivate (hide from public)
- Delete with safety dialog when products exist

## Mobile-First Design

- Touch-friendly buttons (min 44px tap targets)
- Camera capture works on mobile browsers
- Responsive forms and image grids
- No horizontal page overflow

## UI Language

Plain, non-technical labels for the shop owner:
- "Publish" / "Hide from website" (not "set is_active")
- "Add Product" (not "Create record")
- "Take Photo" / "Upload Images"
