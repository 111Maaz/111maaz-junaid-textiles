-- Fix category creation failing after insert due to RLS on category_code_sequences.
-- The on_category_created trigger inserts a sequence row; without SECURITY DEFINER
-- or an insert policy, authenticated admins get "Failed to save category."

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
