-- Seed initial categories for Junaid Textiles

INSERT INTO categories (
  name, slug, description, code_prefix,
  image_aspect_ratio, image_width, image_height, crop_position,
  display_order, is_active
) VALUES
(
  'Sherwanis & Wedding Wear',
  'sherwanis',
  'Premium sherwanis for dulha, baraati, and wedding celebrations. Includes our Dulha & Baraati collection.',
  'JT-SHW',
  '3:4', 1200, 1600, 'center',
  1, true
),
(
  'Suits, Coat Pants & Jodhpuri',
  'suits',
  'Formal suits, coat pants, and Jodhpuri sets for every occasion.',
  'JT-SUT',
  '3:4', 1200, 1600, 'center',
  2, true
),
(
  'Kurta Pajama & Safari',
  'kurta-safari',
  'Elegant kurta pajama sets and safari suits for traditional and semi-formal wear.',
  'JT-KUR',
  '3:4', 1200, 1600, 'center',
  3, true
)
ON CONFLICT (slug) DO NOTHING;
