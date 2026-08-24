import type { PostgrestError } from '@supabase/supabase-js';

export function getSupabaseMutationError(error: unknown, fallback: string): string {
  if (!error || typeof error !== 'object') return fallback;

  const pgError = error as PostgrestError;
  const message = pgError.message || fallback;
  const code = pgError.code ? ` (${pgError.code})` : '';

  if (message.includes('row-level security') || pgError.code === '42501') {
    return `Permission denied${code}. Run supabase/RUN_CATEGORY_FIX.sql in Supabase SQL Editor, then try again.`;
  }

  if (message.includes('admin_create_category') || pgError.code === 'PGRST202') {
    return `Database function missing${code}. Run supabase/RUN_CATEGORY_FIX.sql in Supabase SQL Editor, then try again.`;
  }

  if (pgError.code === '23505' || message.includes('duplicate key')) {
    if (message.includes('slug')) {
      return 'A category with this slug already exists. Choose a different slug.';
    }
    if (message.includes('code_prefix')) {
      return 'This product code prefix is already in use. Choose a different prefix.';
    }
    return 'A category with this slug or code prefix already exists.';
  }

  return `${message}${code}`;
}
