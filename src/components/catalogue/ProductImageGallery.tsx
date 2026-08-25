import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSwipeCarousel } from '@/hooks/useSwipeCarousel';
import { ImageLightbox } from './ImageLightbox';
import type { ProductImage } from '@/types/database';

interface ProductImageGalleryProps {
  images: ProductImage[];
  alt: string;
}

export function ProductImageGallery({ images, alt }: ProductImageGalleryProps) {
  const { activeIndex, goTo, goNext, goPrev, swipeHandlers, consumeSwipe } = useSwipeCarousel(images.length);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  if (!images.length) {
    return (
      <div className="aspect-[3/4] bg-muted/20 flex items-center justify-center text-muted-foreground text-sm">
        No image available
      </div>
    );
  }

  const hasMultiple = images.length > 1;
  const lightboxImages = images.map((img) => ({ id: img.id, url: img.public_url }));

  const openLightbox = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const handleMainImageTap = () => {
    if (consumeSwipe()) return;
    openLightbox(activeIndex);
  };

  return (
    <div className="w-full">
      <div
        className="relative aspect-[3/4] w-full overflow-hidden bg-muted/20 mb-3 touch-pan-y select-none cursor-zoom-in group"
        {...swipeHandlers}
      >
        <button
          type="button"
          onClick={handleMainImageTap}
          className="absolute inset-0 z-[1] w-full h-full"
          aria-label="Open image fullscreen"
        >
          <img
            src={images[activeIndex]?.public_url}
            alt={alt}
            className="w-full h-full object-cover pointer-events-none"
            draggable={false}
          />
        </button>

        <span className="absolute bottom-3 left-3 z-[2] bg-black/40 text-white text-[10px] tracking-widest uppercase px-2 py-1 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity pointer-events-none">
          Tap to enlarge
        </span>

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              disabled={activeIndex === 0}
              className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-[2] w-10 h-10 items-center justify-center bg-black/40 text-white hover:bg-black/60 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              disabled={activeIndex === images.length - 1}
              className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-[2] w-10 h-10 items-center justify-center bg-black/40 text-white hover:bg-black/60 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              aria-label="Next image"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[2] flex gap-1.5 pointer-events-none">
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

            <p className="absolute top-3 right-3 z-[2] bg-black/40 text-white text-[10px] tracking-widest uppercase px-2 py-1 pointer-events-none">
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
              onClick={() => {
                goTo(idx);
                openLightbox(idx);
              }}
              className={cn(
                'w-14 h-[4.25rem] sm:w-16 sm:h-20 shrink-0 overflow-hidden border-2 transition-colors cursor-zoom-in',
                idx === activeIndex ? 'border-gold' : 'border-transparent opacity-60 hover:opacity-90'
              )}
              aria-label={`Enlarge image ${idx + 1}`}
            >
              <img src={img.public_url} alt="" className="w-full h-full object-cover pointer-events-none" draggable={false} />
            </button>
          ))}
        </div>
      )}

      <ImageLightbox
        images={lightboxImages}
        initialIndex={lightboxIndex}
        alt={alt}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
}
