import { useCallback } from 'react';
import { ProductCard } from './ProductCard';
import { useInfiniteScroll } from '@/hooks/useInfiniteScroll';
import type { ProductWithRelations } from '@/hooks/useProducts';

interface InfiniteProductGridProps {
  products: ProductWithRelations[];
  isLoading: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  onLoadMore: () => void;
  emptyState: React.ReactNode;
  loadingLabel?: string;
}

export function InfiniteProductGrid({
  products,
  isLoading,
  isFetchingNextPage,
  hasNextPage,
  onLoadMore,
  emptyState,
  loadingLabel = 'Loading products...',
}: InfiniteProductGridProps) {
  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      onLoadMore();
    }
  }, [hasNextPage, isFetchingNextPage, onLoadMore]);

  const sentinelRef = useInfiniteScroll(handleLoadMore, {
    enabled: hasNextPage && !isFetchingNextPage,
  });

  if (isLoading) {
    return (
      <p className="text-center text-muted-foreground py-16 tracking-widest uppercase text-sm">
        {loadingLabel}
      </p>
    );
  }

  if (!products.length) {
    return <>{emptyState}</>;
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      <div ref={sentinelRef} className="h-1" aria-hidden="true" />

      {isFetchingNextPage && (
        <p className="text-center text-muted-foreground py-8 tracking-widest uppercase text-xs">
          Loading more...
        </p>
      )}
    </>
  );
}
