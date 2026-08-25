import { useCallback, useRef, useState } from 'react';

const SWIPE_THRESHOLD = 48;

export function useSwipeCarousel(length: number) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const isDragging = useRef(false);
  const didSwipe = useRef(false);

  const goTo = useCallback(
    (index: number) => {
      if (length < 1) return;
      setActiveIndex(Math.max(0, Math.min(index, length - 1)));
    },
    [length]
  );

  const goNext = useCallback(() => {
    setActiveIndex((i) => (length < 1 ? 0 : Math.min(i + 1, length - 1)));
  }, [length]);

  const goPrev = useCallback(() => {
    setActiveIndex((i) => Math.max(i - 1, 0));
  }, []);

  const resetIndex = useCallback(() => setActiveIndex(0), []);

  const onTouchStart = (e: React.TouchEvent) => {
    didSwipe.current = false;
    if (length < 2) return;
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    isDragging.current = false;
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!touchStart.current || length < 2) return;
    const dx = Math.abs(e.touches[0].clientX - touchStart.current.x);
    const dy = Math.abs(e.touches[0].clientY - touchStart.current.y);
    if (dx > dy && dx > 10) {
      isDragging.current = true;
    }
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current || length < 2) {
      touchStart.current = null;
      return;
    }

    const dx = touchStart.current.x - e.changedTouches[0].clientX;
    if (isDragging.current && Math.abs(dx) >= SWIPE_THRESHOLD) {
      didSwipe.current = true;
      if (dx > 0) goNext();
      else goPrev();
    }

    touchStart.current = null;
    isDragging.current = false;
  };

  const swipeHandlers =
    length < 2
      ? {}
      : {
          onTouchStart,
          onTouchMove,
          onTouchEnd,
        };

  const consumeSwipe = useCallback(() => {
    const swiped = didSwipe.current;
    didSwipe.current = false;
    return swiped;
  }, []);

  return {
    activeIndex,
    goTo,
    goNext,
    goPrev,
    resetIndex,
    swipeHandlers,
    consumeSwipe,
    wasDragging: () => isDragging.current,
  };
}
