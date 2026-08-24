-- Junaid Textiles Catalogue Schema
-- Run in Supabase SQL editor or via supabase db push

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ADMIN USERS
-- ============================================================
CREATE TABLE admin_users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read own record"
  ON admin_users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Service role manages admin_users"
  ON admin_users FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Helper function to check admin status
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users WHERE id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ============================================================
-- CATEGORIES
-- ============================================================
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  image_url TEXT,
  code_prefix TEXT NOT NULL,
  image_aspect_ratio TEXT NOT NULL DEFAULT '3:4',
  image_width INTEGER NOT NULL DEFAULT 1200,
  image_height INTEGER NOT NULL DEFAULT 1600,
  crop_position TEXT NOT NULL DEFAULT 'center',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_categories_slug ON categories(slug);
CREATE INDEX idx_categories_active_order ON categories(is_active, display_order);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read active categories"
  ON categories FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "Admins can read all categories"
  ON categories FOR SELECT
  TO authenticated
  USING (is_admin());

CREATE POLICY "Admins can insert categories"
  ON categories FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "Admins can update categories"
  ON categories FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "Admins can delete categories"
  ON categories FOR DELETE
  TO authenticated
  USING (is_admin());

-- ============================================================
-- CATEGORY CODE SEQUENCES
-- ============================================================
CREATE TABLE category_code_sequences (
  category_id UUID PRIMARY KEY REFERENCES categories(id) ON DELETE CASCADE,
  last_sequence INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE category_code_sequences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read sequences"
  ON category_code_sequences FOR SELECT
  TO authenticated
  USING (is_admin());

-- ============================================================
-- PRODUCTS
-- ============================================================
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  product_code TEXT UNIQUE NOT NULL,
  name TEXT,
  description TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_code ON products(product_code);
CREATE INDEX idx_products_active ON products(is_active);
CREATE INDEX idx_products_search ON products USING gin(
  to_tsvector('english', coalesce(name, '') || ' ' || product_code)
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read active products"
  ON products FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY "Admins can read all products"
  ON products FOR SELECT
  TO authenticated
  USING (is_admin());

CREATE POLICY "Admins can insert products"
  ON products FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "Admins can update products"
  ON products FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "Admins can delete products"
  ON products FOR DELETE
  TO authenticated
  USING (is_admin());

-- ============================================================
-- PRODUCT IMAGES
-- ============================================================
CREATE TABLE product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  storage_key TEXT NOT NULL,
  public_url TEXT NOT NULL,
  alt_text TEXT DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_product_images_product ON product_images(product_id, display_order);

ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read images of active products"
  ON product_images FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM products p
      WHERE p.id = product_images.product_id AND p.is_active = true
    )
  );

CREATE POLICY "Admins can read all product images"
  ON product_images FOR SELECT
  TO authenticated
  USING (is_admin());

CREATE POLICY "Admins can insert product images"
  ON product_images FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "Admins can update product images"
  ON product_images FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE POLICY "Admins can delete product images"
  ON product_images FOR DELETE
  TO authenticated
  USING (is_admin());

-- ============================================================
-- MAX 4 IMAGES PER PRODUCT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION check_max_product_images()
RETURNS TRIGGER AS $$
DECLARE
  img_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO img_count
  FROM product_images
  WHERE product_id = NEW.product_id;

  IF img_count >= 4 THEN
    RAISE EXCEPTION 'Maximum 4 images per product allowed';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_max_product_images
  BEFORE INSERT ON product_images
  FOR EACH ROW
  EXECUTE FUNCTION check_max_product_images();

-- ============================================================
-- PRODUCT CODE GENERATION
-- ============================================================
CREATE OR REPLACE FUNCTION generate_product_code(p_category_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_prefix TEXT;
  v_sequence INTEGER;
BEGIN
  SELECT code_prefix INTO v_prefix
  FROM categories
  WHERE id = p_category_id;

  IF v_prefix IS NULL THEN
    RAISE EXCEPTION 'Category not found';
  END IF;

  INSERT INTO category_code_sequences (category_id, last_sequence)
  VALUES (p_category_id, 0)
  ON CONFLICT (category_id) DO NOTHING;

  UPDATE category_code_sequences
  SET last_sequence = last_sequence + 1
  WHERE category_id = p_category_id
  RETURNING last_sequence INTO v_sequence;

  RETURN v_prefix || '-' || LPAD(v_sequence::TEXT, 3, '0');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- AUTO-CREATE SEQUENCE ON NEW CATEGORY
-- ============================================================
CREATE OR REPLACE FUNCTION create_category_sequence()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO category_code_sequences (category_id, last_sequence)
  VALUES (NEW.id, 0)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_category_created
  AFTER INSERT ON categories
  FOR EACH ROW
  EXECUTE FUNCTION create_category_sequence();

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER categories_updated_at
  BEFORE UPDATE ON categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- DISPLAY NAME HELPER
-- ============================================================
CREATE OR REPLACE FUNCTION product_display_name(p_name TEXT, p_code TEXT, p_category_name TEXT)
RETURNS TEXT AS $$
BEGIN
  IF p_name IS NOT NULL AND TRIM(p_name) != '' THEN
    RETURN TRIM(p_name);
  END IF;
  RETURN p_category_name || ' ' || p_code;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ============================================================
-- SEARCH FUNCTION
-- ============================================================
CREATE OR REPLACE FUNCTION search_products(p_query TEXT)
RETURNS SETOF products AS $$
BEGIN
  RETURN QUERY
  SELECT p.*
  FROM products p
  JOIN categories c ON c.id = p.category_id
  WHERE p.is_active = true
    AND c.is_active = true
    AND (
      p.product_code ILIKE '%' || p_query || '%'
      OR p.name ILIKE '%' || p_query || '%'
      OR c.name ILIKE '%' || p_query || '%'
    )
  ORDER BY p.display_order, p.created_at DESC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION search_products(TEXT) TO anon, authenticated;
