-- ============================================================
-- JUNAID TEXTILES — FIX CATEGORY CREATION
-- Paste this entire file into:
-- Supabase Dashboard → SQL Editor → New query → Run
-- ============================================================

CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users WHERE id = auth.uid()
  );
END;
$$;

CREATE OR REPLACE FUNCTION create_category_sequence()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO category_code_sequences (category_id, last_sequence)
  VALUES (NEW.id, 0)
  ON CONFLICT (category_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP POLICY IF EXISTS "Admins can insert sequences" ON category_code_sequences;
DROP POLICY IF EXISTS "Admins can update sequences" ON category_code_sequences;

CREATE POLICY "Admins can insert sequences"
  ON category_code_sequences FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "Admins can update sequences"
  ON category_code_sequences FOR UPDATE
  TO authenticated
  USING (is_admin())
  WITH CHECK (is_admin());

CREATE OR REPLACE FUNCTION admin_create_category(
  p_name TEXT,
  p_slug TEXT,
  p_code_prefix TEXT,
  p_description TEXT DEFAULT '',
  p_image_aspect_ratio TEXT DEFAULT '3:4',
  p_image_width INTEGER DEFAULT 1200,
  p_image_height INTEGER DEFAULT 1600,
  p_crop_position TEXT DEFAULT 'center',
  p_display_order INTEGER DEFAULT 0,
  p_is_active BOOLEAN DEFAULT true
)
RETURNS categories
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_category categories;
BEGIN
  IF NOT is_admin() THEN
    RAISE EXCEPTION 'Admin access required'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO categories (
    name,
    slug,
    description,
    code_prefix,
    image_aspect_ratio,
    image_width,
    image_height,
    crop_position,
    display_order,
    is_active
  )
  VALUES (
    p_name,
    p_slug,
    COALESCE(p_description, ''),
    p_code_prefix,
    COALESCE(p_image_aspect_ratio, '3:4'),
    COALESCE(p_image_width, 1200),
    COALESCE(p_image_height, 1600),
    COALESCE(p_crop_position, 'center'),
    COALESCE(p_display_order, 0),
    COALESCE(p_is_active, true)
  )
  RETURNING * INTO v_category;

  INSERT INTO category_code_sequences (category_id, last_sequence)
  VALUES (v_category.id, 0)
  ON CONFLICT (category_id) DO NOTHING;

  RETURN v_category;
END;
$$;

GRANT EXECUTE ON FUNCTION admin_create_category(
  TEXT, TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, TEXT, INTEGER, BOOLEAN
) TO authenticated;
