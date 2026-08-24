import { config } from './config';
import type { Product, Category } from '@/types/database';

export function getWhatsAppUrl(message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${config.whatsappNumber}?text=${encoded}`;
}

export function getProductEnquiryMessage(
  product: Pick<Product, 'name' | 'product_code'>,
  category?: Pick<Category, 'name'>
): string {
  const displayName = product.name?.trim();
  if (displayName) {
    return `Hi Junaid Textiles, I'm interested in ${displayName} (${product.product_code}). Please share the details and price.`;
  }
  const categoryLabel = category?.name?.split(' ')[0] || 'product';
  return `Hi Junaid Textiles, I'm interested in ${categoryLabel} ${product.product_code}. Please share the details and price.`;
}

export function getProductWhatsAppUrl(
  product: Pick<Product, 'name' | 'product_code'>,
  category?: Pick<Category, 'name'>
): string {
  return getWhatsAppUrl(getProductEnquiryMessage(product, category));
}

export function getCustomOrderMessage(): string {
  return "Hi Junaid Textiles, I'd like to enquire about a custom order. Please share the details.";
}

export function getGeneralEnquiryMessage(): string {
  return "Hi Junaid Textiles, I'd like to know more about your sherwani and suit collection.";
}
