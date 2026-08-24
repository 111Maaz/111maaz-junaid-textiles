export const config = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string,
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
  r2PublicUrl: import.meta.env.VITE_R2_PUBLIC_URL as string,
  uploadApiUrl: import.meta.env.VITE_UPLOAD_API_URL as string,
  whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER as string || '918978678653',
  siteUrl: import.meta.env.VITE_SITE_URL as string || 'http://localhost:5173',
};

export function isSupabaseConfigured(): boolean {
  return Boolean(
    config.supabaseUrl &&
    config.supabaseAnonKey &&
    !config.supabaseUrl.includes('your-project')
  );
}

export function isUploadConfigured(): boolean {
  return Boolean(
    config.uploadApiUrl &&
    !config.uploadApiUrl.includes('your-subdomain')
  );
}

export const MAX_IMAGES_PER_PRODUCT = 4;
export const MAX_INPUT_FILE_SIZE = 15 * 1024 * 1024; // 15MB
export const WEBP_QUALITY = 0.85;
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
