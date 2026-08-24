import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSupabaseOrNull } from '@/lib/supabase';
import { isSupabaseConfigured } from '@/lib/config';
import { getSupabaseMutationError } from '@/lib/supabase-errors';
import type { Category } from '@/types/database';

export function useCategories(activeOnly = true) {
  return useQuery({
    queryKey: ['categories', activeOnly],
    queryFn: async (): Promise<Category[]> => {
      const supabase = getSupabaseOrNull();
      if (!supabase) return [];

      let query = supabase
        .from('categories')
        .select('*')
        .order('display_order', { ascending: true });

      if (activeOnly) {
        query = query.eq('is_active', true);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
    enabled: isSupabaseConfigured(),
  });
}

export function useCategory(slug: string) {
  return useQuery({
    queryKey: ['category', slug],
    queryFn: async (): Promise<Category | null> => {
      const supabase = getSupabaseOrNull();
      if (!supabase) return null;

      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('slug', slug)
        .single();

      if (error) return null;
      return data;
    },
    enabled: isSupabaseConfigured() && Boolean(slug),
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (category: Partial<Category>) => {
      const supabase = getSupabaseOrNull();
      if (!supabase) throw new Error('Supabase not configured');

      const payload = {
        p_name: category.name,
        p_slug: category.slug,
        p_code_prefix: category.code_prefix,
        p_description: category.description ?? '',
        p_image_aspect_ratio: category.image_aspect_ratio ?? '3:4',
        p_image_width: category.image_width ?? 1200,
        p_image_height: category.image_height ?? 1600,
        p_crop_position: category.crop_position ?? 'center',
        p_display_order: category.display_order ?? 0,
        p_is_active: category.is_active ?? true,
      };

      const { data, error } = await supabase.rpc('admin_create_category', payload).single();

      if (!error && data) {
        return data as Category;
      }

      // Fallback for databases that haven't run the RPC migration yet.
      const { data: inserted, error: insertError } = await supabase
        .from('categories')
        .insert({
          name: category.name,
          slug: category.slug,
          description: category.description ?? '',
          image_url: category.image_url ?? null,
          code_prefix: category.code_prefix,
          image_aspect_ratio: category.image_aspect_ratio ?? '3:4',
          image_width: category.image_width ?? 1200,
          image_height: category.image_height ?? 1600,
          crop_position: category.crop_position ?? 'center',
          display_order: category.display_order ?? 0,
          is_active: category.is_active ?? true,
        })
        .select()
        .single();

      if (insertError) {
        throw new Error(
          getSupabaseMutationError(insertError ?? error, 'Failed to save category.')
        );
      }

      return inserted;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Category> & { id: string }) => {
      const supabase = getSupabaseOrNull();
      if (!supabase) throw new Error('Supabase not configured');

      const { data, error } = await supabase
        .from('categories')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw new Error(getSupabaseMutationError(error, 'Failed to update category.'));
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      action,
      targetCategoryId,
    }: {
      id: string;
      action: 'move' | 'archive' | 'delete';
      targetCategoryId?: string;
    }) => {
      const supabase = getSupabaseOrNull();
      if (!supabase) throw new Error('Supabase not configured');

      if (action === 'move' && targetCategoryId) {
        const { error: moveError } = await supabase
          .from('products')
          .update({ category_id: targetCategoryId })
          .eq('category_id', id);
        if (moveError) throw moveError;
      } else if (action === 'archive') {
        const { error: archiveError } = await supabase
          .from('products')
          .update({ is_active: false })
          .eq('category_id', id);
        if (archiveError) throw archiveError;
      } else if (action === 'delete') {
        const { error: deleteProductsError } = await supabase
          .from('products')
          .delete()
          .eq('category_id', id);
        if (deleteProductsError) throw deleteProductsError;
      }

      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}
