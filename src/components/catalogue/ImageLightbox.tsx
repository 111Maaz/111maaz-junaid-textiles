import { useCallback, useEffect, useRef, useState } from 'react';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSwipeCarousel } from '@/hooks/useSwipeCarousel';

interface LightboxImage {
  id: string;
  url: string;
}

interface ImageLightboxProps {
  images: LightboxImage[];
  initialIndex?: number;
  alt: string;
  open: boolean;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

export function ImageLightbox({
  images,
  initialIndex = 0,
  alt,
  open,
  onClose,
}: ImageLightboxProps) {
  const { activeIndex, goTo, goNext, goPrev, swipeHandlers } = useSwipeCarousel(images.length);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const pinchStart = useRef<{ distance: number; scale: number } | null>(null);
  const panStart = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    if (open) {
      goTo(initialIndex);
      resetZoom();
    }
  }, [open, initialIndex, goTo, resetZoom]);

  useEffect(() => {
    resetZoom();
  }, [activeIndex, resetZoom]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && scale === 1) goPrev();
      if (e.key === 'ArrowRight' && scale === 1) goNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, goPrev, goNext, scale]);

  const handleIndexChange = (next: number) => {
    goTo(next);
    resetZoom();
  };

  const zoomBy = (delta: number) => {
    setScale((s) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s + delta)));
    if (scale + delta <= 1) setOffset({ x: 0, y: 0 });
  };

  const getTouchDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchStart.current = { distance: getTouchDistance(e.touches), scale };
      return;
    }
    if (scale > 1 && e.touches.length === 1) {
      panStart.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        ox: offset.x,
        oy: offset.y,
      };
      return;
    }
    swipeHandlers.onTouchStart?.(e);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStart.current) {
      const distance = getTouchDistance(e.touches);
      const next = (distance / pinchStart.current.distance) * pinchStart.current.scale;
      setScale(Math.min(MAX_SCALE, Math.max(MIN_SCALE, next)));
      return;
    }
    if (panStart.current && e.touches.length === 1 && scale > 1) {
      setOffset({
        x: panStart.current.ox + (e.touches[0].clientX - panStart.current.x),
        y: panStart.current.oy + (e.touches[0].clientY - panStart.current.y),
      });
      return;
    }
    if (scale === 1) swipeHandlers.onTouchMove?.(e);
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    pinchStart.current = null;
    panStart.current = null;
    if (scale === 1) {
      swipeHandlers.onTouchEnd?.(e);
      return;
    }
    if (scale <= 1.05) resetZoom();
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 0.2 : -0.2);
  };

  if (!open || !images.length) return null;

  const current = images[activeIndex];
  const hasMultiple = images.length > 1;

  return (
    <div
      className="fixed inset-0 z-[300] bg-black/95 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={`${alt} image viewer`}
    >
      <div className="flex items-center justify-between p-4 text-white shrink-0">
        <p className="text-xs tracking-widest uppercase truncate pr-4">
          {alt}
          {hasMultiple && ` · ${activeIndex + 1} / ${images.length}`}
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => zoomBy(-0.25)}
            className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-white/10 rounded-sm"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => zoomBy(0.25)}
            className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-white/10 rounded-sm"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-white/10 rounded-sm"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="flex-1 relative flex items-center justify-center overflow-hidden touch-none select-none min-h-0"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onWheel={onWheel}
      >
        <img
          src={current.url}
          alt={alt}
          draggable={false}
          className="max-w-full max-h-full object-contain transition-transform duration-75 will-change-transform"
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          }}
        />

        {hasMultiple && scale === 1 && (
          <>
            <button
              type="button"
              onClick={() => {
                goPrev();
                resetZoom();
              }}
              disabled={activeIndex === 0}
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center bg-black/50 text-white disabled:opacity-30"
              aria-label="Previous image"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={() => {
                goNext();
                resetZoom();
              }}
              disabled={activeIndex === images.length - 1}
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center bg-black/50 text-white disabled:opacity-30"
              aria-label="Next image"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>

      {hasMultiple && scale === 1 && (
        <div className="flex justify-center gap-2 p-4 shrink-0">
          {images.map((img, idx) => (
            <button
              key={img.id}
              type="button"
              onClick={() => handleIndexChange(idx)}
              className={cn(
                'w-3 h-3 rounded-full transition-colors p-1 -m-1',
                idx === activeIndex ? 'bg-white' : 'bg-white/40'
              )}
              aria-label={`Image ${idx + 1}`}
            />
          ))}
        </div>
      )}

      <p className="text-center text-white/50 text-[10px] tracking-widest uppercase pb-4 shrink-0">
        Pinch or scroll to zoom · swipe for more images
      </p>
    </div>
  );
}
