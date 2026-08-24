import { useEffect, useRef, useState, useCallback } from 'react';
import { X, ZoomIn, ZoomOut, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  loadImage,
  exportCroppedImage,
  getCropLayout,
  clampCropTransform,
  getAspectRatioCss,
  type CropTransform,
} from '@/lib/image-processing';
import type { ImageConfig } from '@/types/database';

interface ImageCropEditorProps {
  source: File | Blob;
  imageConfig: ImageConfig;
  onConfirm: (blob: Blob) => void;
  onCancel: () => void;
}

export function ImageCropEditor({ source, imageConfig, onConfirm, onCancel }: ImageCropEditorProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [transform, setTransform] = useState<CropTransform>({ scale: 1, offsetX: 0, offsetY: 0 });
  const [viewportSize, setViewportSize] = useState({ w: 300, h: 400 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; baseX: number; baseY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
  });

  useEffect(() => {
    const url = URL.createObjectURL(source);
    setPreviewUrl(url);

    loadImage(source)
      .then(setImg)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load image.'));

    return () => URL.revokeObjectURL(url);
  }, [source]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ w: rect.width, h: rect.height });
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [img]);

  const updateTransform = useCallback(
    (next: CropTransform) => {
      if (!img) return;
      setTransform(
        clampCropTransform(
          img.naturalWidth,
          img.naturalHeight,
          viewportSize.w,
          viewportSize.h,
          next
        )
      );
    },
    [img, viewportSize]
  );

  const handlePointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseX: transform.offsetX,
      baseY: transform.offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    updateTransform({
      scale: transform.scale,
      offsetX: dragRef.current.baseX + (e.clientX - dragRef.current.startX),
      offsetY: dragRef.current.baseY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const zoom = (delta: number) => {
    updateTransform({
      ...transform,
      scale: Math.min(3, Math.max(1, transform.scale + delta)),
    });
  };

  const handleConfirm = async () => {
    if (!img || !viewportRef.current) return;
    setProcessing(true);
    try {
      const blob = await exportCroppedImage(
        img,
        imageConfig,
        viewportSize.w,
        viewportSize.h,
        transform
      );
      onConfirm(blob);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to crop image.');
    } finally {
      setProcessing(false);
    }
  };

  const layout = img
    ? getCropLayout(img.naturalWidth, img.naturalHeight, viewportSize.w, viewportSize.h, transform)
    : null;

  return (
    <div className="fixed inset-0 z-[200] bg-black flex flex-col">
      <div className="flex items-center justify-between p-4 text-white shrink-0">
        <div>
          <p className="text-sm tracking-widest uppercase">Adjust Image</p>
          <p className="text-[10px] text-white/50">Drag to reposition · {imageConfig.aspectRatio} frame</p>
        </div>
        <button onClick={onCancel} className="p-2" aria-label="Cancel">
          <X className="w-6 h-6" />
        </button>
      </div>

      {error ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <p className="text-white/80 text-center text-sm">{error}</p>
        </div>
      ) : !img || !previewUrl ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-white/60 text-sm">Loading image...</p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center px-4 min-h-0">
          <div
            ref={viewportRef}
            className="relative w-full max-w-sm overflow-hidden bg-neutral-900 touch-none select-none"
            style={{
              aspectRatio: getAspectRatioCss(imageConfig.aspectRatio),
              maxHeight: '60vh',
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            {layout && (
              <img
                src={previewUrl}
                alt=""
                draggable={false}
                className="absolute max-w-none pointer-events-none"
                style={{
                  width: layout.drawW,
                  height: layout.drawH,
                  left: layout.x,
                  top: layout.y,
                }}
              />
            )}
            <div className="absolute inset-0 border-2 border-white/80 pointer-events-none">
              <div className="absolute inset-2 border border-dashed border-white/30" />
            </div>
          </div>

          <p className="text-white/50 text-xs mt-3 text-center">
            Move the image so the product fits inside the frame
          </p>

          <div className="flex gap-3 mt-4">
            <Button type="button" variant="outline" size="sm" onClick={() => zoom(-0.15)} className="border-white/30 text-white">
              <ZoomOut className="w-4 h-4" />
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => zoom(0.15)} className="border-white/30 text-white">
              <ZoomIn className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="p-4 flex gap-3 shrink-0 pb-8">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1 border-white/30 text-white hover:bg-white/10">
          Cancel
        </Button>
        <Button
          type="button"
          onClick={handleConfirm}
          disabled={!img || processing}
          className="flex-1 gap-2"
        >
          <Check className="w-4 h-4" />
          {processing ? 'Saving...' : 'Use Image'}
        </Button>
      </div>
    </div>
  );
}
