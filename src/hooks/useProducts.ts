import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSupabaseOrNull } from '@/lib/supabase';
import { isSupabaseConfigured } from '@/lib/config';
import type { Product, ProductImage } from '@/types/database';

export type ProductWithRelations = Product & {
  category?: { id: string; name: string; slug: string };
  images?: ProductImage[];
};

export type ProductsQueryOptions = {
  /** Fetch only the featured image per product (for catalogue grids). */
  primaryImageOnly?: boolean;
};

export const CATALOGUE_PAGE_SIZE = 24;

export type ProductsPage = {
  products: ProductWithRelations[];
  totalCount: number;
};

type SearchPageParam = {
  page: number;
  productIds?: string[];
  totalCount?: number;
};

function sortProductImages(images?: ProductImage[]) {
  return (images || []).sort((a, b) => a.display_order - b.display_order);
}

type ProductListRow = Omit<ProductWithRelations, 'images'>;

async function attachPrimaryImages(
  supabase: NonNullable<ReturnType<typeof getSupabaseOrNull>>,
  products: ProductListRow[]
): Promise<ProductWithRelations[]> {
  const ids = products.map((p) => p.id);
  if (!ids.length) {
    return products.map((p) => ({ ...p, images: [] }));
  }

  const { data: images, error } = await supabase
    .from('product_images')
    .select('id, product_id, storage_key, public_url, alt_text, display_order, created_at')
    .in('product_id', ids)
    .eq('display_order', 0);

  if (error) throw error;

  const primaryByProduct = new Map(
    (images || []).map((img) => [img.product_id, img as ProductImage])
  );

  return products.map((p) => ({
    ...p,
    images: primaryByProduct.has(p.id) ? [primaryByProduct.get(p.id)!] : [],
  }));
}

async function fetchProductsPage(
  supabase: NonNullable<ReturnType<typeof getSupabaseOrNull>>,
  {
    categoryId,
    activeOnly,
    page,
    pageSize,
    productIds,
    searchOr,
  }: {
    categoryId?: string;
    activeOnly: boolean;
    page: number;
    pageSize: number;
    productIds?: string[];
    searchOr?: string;
  }
): Promise<ProductsPage> {
  const from = page * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('products')
    .select(
      `
        *,
        category:categories(id, name, slug)
      `,
      { count: 'exact' }
    )
    .order('display_order', { ascending: true })
    .range(from, to);

  if (categoryId) query = query.eq('category_id', categoryId);
  if (activeOnly) query = query.eq('is_active', true);
  if (productIds?.length) query = query.in('id', productIds);
  if (searchOr) query = query.or(searchOr);

  const { data, error, count } = await query;
  if (error) throw error;

  const products = await attachPrimaryImages(supabase, data || []);
  return { products, totalCount: count ?? 0 };
}

async function resolveSearchProductIds(
  supabase: NonNullable<ReturnType<typeof getSupabaseOrNull>>,
  query: string
): Promise<string[]> {
  const { data, error } = await supabase.rpc('search_products', {
    p_query: query.trim(),
  });

  if (error) {
    const { data: fallback, error: fbError } = await supabase
      .from('products')
      .select('id')
      .eq('is_active', true)
      .or(`product_code.ilike.%${query}%,name.ilike.%${query}%`)
      .order('display_order', { ascending: true });

    if (fbError) throw fbError;
    return (fallback || []).map((p) => p.id);
  }

  return (data || []).map((p: Product) => p.id);
}

async function fetchProductsByIds(
  supabase: NonNullable<ReturnType<typeof getSupabaseOrNull>>,
  productIds: string[]
): Promise<ProductWithRelations[]> {
  if (!productIds.length) return [];

  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      category:categories(id, name, slug)
    `)
    .in('id', productIds);

  if (error) throw error;

  const byId = new Map((data || []).map((p) => [p.id, p]));
  const ordered = productIds
    .map((id) => byId.get(id))
    .filter((p): p is ProductListRow => Boolean(p));

  return attachPrimaryImages(supabase, ordered);
}

async function fetchProducts(
  supabase: NonNullable<ReturnType<typeof getSupabaseOrNull>>,
  {
    categoryId,
    activeOnly,
    primaryImageOnly,
    productIds,
    searchOr,
  }: {
    categoryId?: string;
    activeOnly: boolean;
    primaryImageOnly: boolean;
    productIds?: string[];
    searchOr?: string;
  }
): Promise<ProductWithRelations[]> {
  if (primaryImageOnly) {
    let query = supabase
      .from('products')
      .select(`
        *,
        category:categories(id, name, slug)
      `)
      .order('display_order', { ascending: true });

    if (categoryId) query = query.eq('category_id', categoryId);
    if (activeOnly) query = query.eq('is_active', true);
    if (productIds?.length) query = query.in('id', productIds);
    if (searchOr) query = query.or(searchOr);

    const { data, error } = await query;
    if (error) throw error;

    return attachPrimaryImages(supabase, data || []);
  }

  let query = supabase
    .from('products')
    .select(`
      *,
      category:categories(id, name, slug),
      images:product_images(*)
    `)
    .order('display_order', { ascending: true });

  if (categoryId) query = query.eq('category_id', categoryId);
  if (activeOnly) query = query.eq('is_active', true);
  if (productIds?.length) query = query.in('id', productIds);
  if (searchOr) query = query.or(searchOr);

  const { data, error } = await query;
  if (error) throw error;

  return (data || []).map((p) => ({
    ...p,
    images: sortProductImages(p.images),
  }));
}

export function useProducts(
  categoryId?: string,
  activeOnly = true,
  options?: ProductsQueryOptions
) {
  const primaryImageOnly = options?.primaryImageOnly ?? false;

  return useQuery({
    queryKey: ['products', categoryId, activeOnly, primaryImageOnly],
    queryFn: async (): Promise<ProductWithRelations[]> => {
      const supabase = getSupabaseOrNull();
      if (!supabase) return [];

      return fetchProducts(supabase, {
        categoryId,
        activeOnly,
        primaryImageOnly,
      });
    },
    enabled: isSupabaseConfigured(),
  });
}

export function useInfiniteProducts(categoryId?: string, pageSize = CATALOGUE_PAGE_SIZE) {
  return useInfiniteQuery({
    queryKey: ['products', 'infinite', categoryId, pageSize],
    queryFn: async ({ pageParam = 0 }): Promise<ProductsPage> => {
      const supabase = getSupabaseOrNull();
      if (!supabase || !categoryId) {
        return { products: [], totalCount: 0 };
      }

      return fetchProductsPage(supabase, {
        categoryId,
        activeOnly: true,
        page: pageParam,
        pageSize,
      });
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, page) => sum + page.products.length, 0);
      if (loaded >= lastPage.totalCount) return undefined;
      return allPages.length;
    },
    enabled: isSupabaseConfigured() && Boolean(categoryId),
  });
}

export function useInfiniteSearchProducts(query: string, pageSize = CATALOGUE_PAGE_SIZE) {
  const trimmed = query.trim();

  return useInfiniteQuery({
    queryKey: ['search', 'infinite', trimmed, pageSize],
    queryFn: async ({ pageParam }): Promise<ProductsPage & { productIds: string[] }> => {
      const supabase = getSupabaseOrNull();
      if (!supabase || !trimmed) {
        return { products: [], totalCount: 0, productIds: [] };
      }

      const { page, productIds, totalCount } = pageParam as SearchPageParam;
      const ids = productIds ?? (await resolveSearchProductIds(supabase, trimmed));
      const total = totalCount ?? ids.length;
      const slice = ids.slice(page * pageSize, (page + 1) * pageSize);
      const products = await fetchProductsByIds(supabase, slice);

      return { products, totalCount: total, productIds: ids };
    },
    initialPageParam: { page: 0 } satisfies SearchPageParam,
    getNextPageParam: (lastPage, allPages) => {
      const currentPage = (allPages.length - 1) as number;
      const loaded = (currentPage + 1) * pageSize;
      if (loaded >= lastPage.totalCount) return undefined;

      return {
        page: currentPage + 1,
        productIds: lastPage.productIds,
        totalCount: lastPage.totalCount,
      } satisfies SearchPageParam;
    },
    enabled: isSupabaseConfigured() && trimmed.length >= 2,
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
        images: sortProductImages(data.images),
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
        return fetchProducts(supabase, {
          activeOnly: true,
          primaryImageOnly: true,
          searchOr: `product_code.ilike.%${query}%,name.ilike.%${query}%`,
        });
      }

      const ids = (data || []).map((p: Product) => p.id);
      if (!ids.length) return [];

      return fetchProducts(supabase, {
        activeOnly: true,
        primaryImageOnly: true,
        productIds: ids,
      });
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
