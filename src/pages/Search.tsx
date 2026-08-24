import { useState, useEffect } from 'react';
import { useLocation, useSearch } from 'wouter';
import { Search } from 'lucide-react';
import { useSearchProducts } from '@/hooks/useProducts';
import { CatalogueHeader } from '@/components/catalogue/CatalogueHeader';
import { ProductCard } from '@/components/catalogue/ProductCard';
import { Input } from '@/components/ui/input';
import { isSupabaseConfigured } from '@/lib/config';

export default function SearchPage() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const initialQuery = params.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [, setLocation] = useLocation();

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const { data: results = [], isLoading } = useSearchProducts(query);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 2) {
      setLocation(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <main className="min-h-screen pt-24 sm:pt-28 pb-16 sm:pb-20 px-4 sm:px-6 md:px-12 overflow-x-hidden">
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
        ) : isLoading ? (
          <p className="text-center text-muted-foreground py-16 tracking-widest uppercase text-sm">
            Searching...
          </p>
        ) : results.length === 0 ? (
          <div className="text-center py-16">
            <p className="font-serif text-xl mb-2">No results</p>
            <p className="text-muted-foreground text-sm">
              No products found for &ldquo;{query}&rdquo;.
            </p>
          </div>
        ) : (
          <>
            <p className="text-xs tracking-widest uppercase text-muted-foreground mb-6">
              {results.length} {results.length === 1 ? 'result' : 'results'} for &ldquo;{query}&rdquo;
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
              {results.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
