import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSupabaseOrNull } from '@/lib/supabase';
import { isSupabaseConfigured } from '@/lib/config';
import type { Product, ProductImage } from '@/types/database';

export type ProductWithRelations = Product & {
  category?: { id: string; name: string; slug: string };
  images?: ProductImage[];
};

export function useProducts(categoryId?: string, activeOnly = true) {
  return useQuery({
    queryKey: ['products', categoryId, activeOnly],
    queryFn: async (): Promise<ProductWithRelations[]> => {
      const supabase = getSupabaseOrNull();
      if (!supabase) return [];

      let query = supabase
        .from('products')
        .select(`
          *,
          category:categories(id, name, slug),
          images:product_images(*)
        `)
        .order('display_order', { ascending: true });

      if (categoryId) {
        query = query.eq('category_id', categoryId);
      }
      if (activeOnly) {
        query = query.eq('is_active', true);
      }

      const { data, error } = await query;
      if (error) throw error;

      return (data || []).map((p) => ({
        ...p,
        images: (p.images || []).sort(
          (a: ProductImage, b: ProductImage) => a.display_order - b.display_order
        ),
      }));
    },
    enabled: isSupabaseConfigured(),
  });
}

export function useProductByCode(code: string) {
  return useQuery({
    queryKey: ['product', code],
    queryFn: async (): Promise<ProductWithRelations | null> => {
      const supabase = getSupabaseOrNull();
      if (!supabase) return null;

      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          category:categories(id, name, slug),
          images:product_images(*)
        `)
        .eq('product_code', code)
        .single();

      if (error) return null;

      return {
        ...data,
        images: (data.images || []).sort(
          (a: ProductImage, b: ProductImage) => a.display_order - b.display_order
        ),
      };
    },
    enabled: isSupabaseConfigured() && Boolean(code),
  });
}

export function useSearchProducts(query: string) {
  return useQuery({
    queryKey: ['search', query],
    queryFn: async (): Promise<ProductWithRelations[]> => {
      const supabase = getSupabaseOrNull();
      if (!supabase || !query.trim()) return [];

      const { data, error } = await supabase.rpc('search_products', {
        p_query: query.trim(),
      });

      if (error) {
        const { data: fallback, error: fbError } = await supabase
          .from('products')
          .select(`
            *,
            category:categories(id, name, slug),
            images:product_images(*)
          `)
          .eq('is_active', true)
          .or(`product_code.ilike.%${query}%,name.ilike.%${query}%`);

        if (fbError) throw fbError;
        return (fallback || []).map((p) => ({
          ...p,
          images: (p.images || []).sort(
            (a: ProductImage, b: ProductImage) => a.display_order - b.display_order
          ),
        }));
      }

      const ids = (data || []).map((p: Product) => p.id);
      if (!ids.length) return [];

      const { data: full, error: fullError } = await supabase
        .from('products')
        .select(`
          *,
          category:categories(id, name, slug),
          images:product_images(*)
        `)
        .in('id', ids);

      if (fullError) throw fullError;

      return (full || []).map((p) => ({
        ...p,
        images: (p.images || []).sort(
          (a: ProductImage, b: ProductImage) => a.display_order - b.display_order
        ),
      }));
    },
    enabled: isSupabaseConfigured() && query.trim().length >= 2,
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      category_id: string;
      name?: string;
      description?: string;
      is_active?: boolean;
    }) => {
      const supabase = getSupabaseOrNull();
      if (!supabase) throw new Error('Supabase not configured');

      const { data: code, error: codeError } = await supabase.rpc(
        'generate_product_code',
        { p_category_id: input.category_id }
      );
      if (codeError) throw codeError;

      const { data, error } = await supabase
        .from('products')
        .insert({
          category_id: input.category_id,
          product_code: code,
          name: input.name || null,
          description: input.description || '',
          is_active: input.is_active ?? false,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Product> & { id: string }) => {
      const supabase = getSupabaseOrNull();
      if (!supabase) throw new Error('Supabase not configured');

      const { data, error } = await supabase
        .from('products')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = getSupabaseOrNull();
      if (!supabase) throw new Error('Supabase not configured');

      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
}

export function useSaveProductImages() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (
      images: Array<{
        product_id: string;
        storage_key: string;
        public_url: string;
        alt_text?: string;
        display_order: number;
      }>
    ) => {
      const supabase = getSupabaseOrNull();
      if (!supabase) throw new Error('Supabase not configured');

      const { data, error } = await supabase
        .from('product_images')
        .insert(images)
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
    },
  });
}

export function useUpdateProductImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<ProductImage> & { id: string }) => {
      const supabase = getSupabaseOrNull();
      if (!supabase) throw new Error('Supabase not configured');

      const { data, error } = await supabase
        .from('product_images')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
    },
  });
}

export function useDeleteProductImage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = getSupabaseOrNull();
      if (!supabase) throw new Error('Supabase not configured');

      const { error } = await supabase
        .from('product_images')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
    },
  });
}
