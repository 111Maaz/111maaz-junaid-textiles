export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string | null;
  code_prefix: string;
  image_aspect_ratio: string;
  image_width: number;
  image_height: number;
  crop_position: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  category_id: string;
  product_code: string;
  name: string | null;
  description: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
  category?: Category;
  images?: ProductImage[];
}

export interface ProductImage {
  id: string;
  product_id: string;
  storage_key: string;
  public_url: string;
  alt_text: string;
  display_order: number;
  created_at: string;
}

export interface AdminUser {
  id: string;
  email: string;
  created_at: string;
}

export interface ImageConfig {
  aspectRatio: string;
  width: number;
  height: number;
  cropPosition: string;
}

export interface PendingImage {
  id: string;
  file?: File;
  blob?: Blob;
  previewUrl: string;
  displayOrder: number;
  isExisting?: boolean;
  storageKey?: string;
  publicUrl?: string;
}

export type CategoryDeletionAction =
  | 'move'
  | 'archive'
  | 'delete'
  | 'cancel';
