import { useRef, useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProductImage } from '@/types/database';

const SWIPE_THRESHOLD = 48;

interface ProductImageGalleryProps {
  images: ProductImage[];
  alt: string;
}

export function ProductImageGallery({ images, alt }: ProductImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const isDragging = useRef(false);

  const goTo = useCallback(
    (index: number) => {
      if (!images.length) return;
      setActiveIndex(Math.max(0, Math.min(index, images.length - 1)));
    },
    [images.length]
  );

  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    isDragging.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const dx = Math.abs(e.touches[0].clientX - touchStart.current.x);
    const dy = Math.abs(e.touches[0].clientY - touchStart.current.y);
    if (dx > dy && dx > 10) {
      isDragging.current = true;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current || images.length < 2) {
      touchStart.current = null;
      return;
    }

    const dx = touchStart.current.x - e.changedTouches[0].clientX;
    if (isDragging.current && Math.abs(dx) >= SWIPE_THRESHOLD) {
      if (dx > 0) goNext();
      else goPrev();
    }

    touchStart.current = null;
    isDragging.current = false;
  };

  if (!images.length) {
    return (
      <div className="aspect-[3/4] bg-muted/20 flex items-center justify-center text-muted-foreground text-sm">
        No image available
      </div>
    );
  }

  const hasMultiple = images.length > 1;

  return (
    <div className="w-full">
      <div
        className="relative aspect-[3/4] overflow-hidden bg-muted/20 mb-3 touch-pan-y select-none"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <img
          src={images[activeIndex]?.public_url}
          alt={alt}
          className="w-full h-full object-cover pointer-events-none"
          draggable={false}
        />

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrev}
              disabled={activeIndex === 0}
              className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 items-center justify-center bg-black/40 text-white hover:bg-black/60 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={activeIndex === images.length - 1}
              className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 items-center justify-center bg-black/40 text-white hover:bg-black/60 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              aria-label="Next image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 sm:hidden">
              {images.map((img, idx) => (
                <span
                  key={img.id}
                  className={cn(
                    'w-1.5 h-1.5 rounded-full transition-colors',
                    idx === activeIndex ? 'bg-white' : 'bg-white/40'
                  )}
                />
              ))}
            </div>

            <p className="absolute top-3 right-3 bg-black/40 text-white text-[10px] tracking-widest uppercase px-2 py-1 sm:hidden">
              {activeIndex + 1} / {images.length}
            </p>
          </>
        )}
      </div>

      {hasMultiple && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-1 px-1">
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => goTo(idx)}
              className={cn(
                'w-14 h-[4.25rem] sm:w-16 sm:h-20 shrink-0 overflow-hidden border-2 transition-colors',
                idx === activeIndex ? 'border-gold' : 'border-transparent opacity-60 hover:opacity-90'
              )}
              aria-label={`View image ${idx + 1}`}
            >
              <img src={img.public_url} alt="" className="w-full h-full object-cover" draggable={false} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
