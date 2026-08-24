import type { Category, Product, ProductImage } from '@/types/database';

export function getProductDisplayName(
  product: Pick<Product, 'name' | 'product_code'>,
  category?: Pick<Category, 'name'>
): string {
  if (product.name?.trim()) return product.name.trim();
  const catName = category?.name?.split(' ')[0] || 'Product';
  return `${catName} ${product.product_code}`;
}

export function getPrimaryImage(images?: ProductImage[]): ProductImage | undefined {
  if (!images?.length) return undefined;
  return [...images].sort((a, b) => a.display_order - b.display_order)[0];
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function formatProductCode(prefix: string, sequence: number): string {
  return `${prefix}-${String(sequence).padStart(3, '0')}`;
}
