import { useState, useEffect } from 'react';
import { useLocation, useSearch } from 'wouter';
import { Search } from 'lucide-react';
import { useInfiniteSearchProducts } from '@/hooks/useProducts';
import { CatalogueHeader } from '@/components/catalogue/CatalogueHeader';
import { InfiniteProductGrid } from '@/components/catalogue/InfiniteProductGrid';
import { Input } from '@/components/ui/input';
import { isSupabaseConfigured } from '@/lib/config';
import { CATALOGUE_PAGE_CLASS } from '@/lib/layout';

export default function SearchPage() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const initialQuery = params.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [, setLocation] = useLocation();

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteSearchProducts(query);

  const results = data?.pages.flatMap((page) => page.products) ?? [];
  const totalCount = data?.pages[0]?.totalCount ?? 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 2) {
      setLocation(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <main className={CATALOGUE_PAGE_CLASS}>
      <div className="max-w-7xl mx-auto w-full">
        <CatalogueHeader title="Search" description="Find products by name, code, or category." />

        <form onSubmit={handleSubmit} className="relative max-w-md mb-10">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search by name or code..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10 tracking-wide"
          />
        </form>

        {!isSupabaseConfigured() ? (
          <p className="text-center text-muted-foreground py-16">Catalogue is being set up.</p>
        ) : query.trim().length < 2 ? (
          <p className="text-center text-muted-foreground py-16 text-sm">
            Enter at least 2 characters to search.
          </p>
        ) : (
          <>
            {!isLoading && results.length > 0 && (
              <p className="text-xs tracking-widest uppercase text-muted-foreground mb-6 truncate">
                {totalCount} {totalCount === 1 ? 'result' : 'results'} for &ldquo;{query}&rdquo;
              </p>
            )}

            <InfiniteProductGrid
              products={results}
              isLoading={isLoading}
              isFetchingNextPage={isFetchingNextPage}
              hasNextPage={hasNextPage ?? false}
              onLoadMore={() => fetchNextPage()}
              loadingLabel="Searching..."
              emptyState={
                <div className="text-center py-16">
                  <p className="font-serif text-xl mb-2">No results</p>
                  <p className="text-muted-foreground text-sm">
                    No products found for &ldquo;{query}&rdquo;.
                  </p>
                </div>
              }
            />
          </>
        )}
      </div>
    </main>
  );
}
