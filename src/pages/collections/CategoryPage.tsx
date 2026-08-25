import { useRoute } from 'wouter';
import { useCategory, useCategories } from '@/hooks/useCategories';
import { useInfiniteProducts } from '@/hooks/useProducts';
import { CatalogueHeader } from '@/components/catalogue/CatalogueHeader';
import { CategorySwitcher } from '@/components/catalogue/CategorySwitcher';
import { InfiniteProductGrid } from '@/components/catalogue/InfiniteProductGrid';
import { SearchLink } from '@/components/catalogue/SearchBar';
import { isSupabaseConfigured } from '@/lib/config';

export default function CategoryPage() {
  const [, params] = useRoute('/collections/:slug');
  const slug = params?.slug || '';

  const { data: category, isLoading: catLoading } = useCategory(slug);
  const { data: allCategories = [] } = useCategories(true);
  const {
    data,
    isLoading: prodLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteProducts(category?.id);

  const products = data?.pages.flatMap((page) => page.products) ?? [];
  const totalCount = data?.pages[0]?.totalCount ?? 0;

  if (!isSupabaseConfigured()) {
    return (
      <main className="min-h-screen pt-24 sm:pt-28 pb-16 sm:pb-20 px-4 sm:px-6 md:px-12">
        <div className="max-w-7xl mx-auto w-full text-center py-16 sm:py-20">
          <h1 className="font-serif text-3xl mb-4">Catalogue Coming Soon</h1>
          <p className="text-muted-foreground">
            The product catalogue is being set up. Please check back soon.
          </p>
        </div>
      </main>
    );
  }

  if (catLoading) {
    return (
      <main className="min-h-screen pt-24 sm:pt-28 pb-16 sm:pb-20 px-4 sm:px-6 md:px-12">
        <div className="max-w-7xl mx-auto w-full text-center py-16 sm:py-20">
          <p className="text-muted-foreground tracking-widest uppercase text-sm">Loading...</p>
        </div>
      </main>
    );
  }

  if (!category) {
    return (
      <main className="min-h-screen pt-24 sm:pt-28 pb-16 sm:pb-20 px-4 sm:px-6 md:px-12">
        <div className="max-w-7xl mx-auto w-full text-center py-16 sm:py-20">
          <h1 className="font-serif text-3xl mb-4">Category Not Found</h1>
          <p className="text-muted-foreground">This collection does not exist.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen pt-24 sm:pt-28 pb-16 sm:pb-20 px-4 sm:px-6 md:px-12 overflow-x-hidden">
      <div className="max-w-7xl mx-auto w-full">
        <div className="flex justify-end mb-4 sm:mb-6">
          <SearchLink />
        </div>

        <CatalogueHeader
          title={category.name}
          description={category.description}
          count={totalCount}
        />

        <CategorySwitcher
          categories={allCategories}
          activeSlug={slug}
          className="mb-10"
        />

        <InfiniteProductGrid
          products={products}
          isLoading={prodLoading}
          isFetchingNextPage={isFetchingNextPage}
          hasNextPage={hasNextPage ?? false}
          onLoadMore={() => fetchNextPage()}
          emptyState={
            <div className="text-center py-16 border border-border/50">
              <p className="font-serif text-xl mb-2">No products yet</p>
              <p className="text-muted-foreground text-sm">
                New items will appear here soon. Contact us on WhatsApp for enquiries.
              </p>
            </div>
          }
        />
      </div>
    </main>
  );
}
