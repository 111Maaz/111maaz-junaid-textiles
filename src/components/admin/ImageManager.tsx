import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Upload, Camera, X, Star, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CameraCapture } from './CameraCapture';
import { ImageCropEditor } from './ImageCropEditor';
import {
  categoryToImageConfig,
  formatFileSize,
  validateImageFile,
} from '@/lib/image-processing';
import { getUploadStatusMessage } from '@/lib/upload';
import { MAX_IMAGES_PER_PRODUCT } from '@/lib/config';
import type { Dispatch, SetStateAction } from 'react';
import type { Category, PendingImage } from '@/types/database';

interface ImageManagerProps {
  images: PendingImage[];
  onChange: Dispatch<SetStateAction<PendingImage[]>>;
  category: Category | null;
  disabled?: boolean;
}

export function ImageManager({ images, onChange, category, disabled }: ImageManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraFileRef = useRef<HTMLInputElement>(null);
  const pendingOriginalSize = useRef<number | undefined>(undefined);
  const [showCamera, setShowCamera] = useState(false);
  const [cropSource, setCropSource] = useState<File | Blob | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastProcessedInfo, setLastProcessedInfo] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const atMax = images.length >= MAX_IMAGES_PER_PRODUCT;

  const addProcessedBlob = (blob: Blob, originalSize?: number) => {
    if (blob.type !== 'image/webp') {
      setError('Image must be saved as WEBP. Please try again.');
      return;
    }

    const previewUrl = URL.createObjectURL(blob);
    onChange((prev) => {
      const newImage: PendingImage = {
        id: crypto.randomUUID(),
        blob,
        previewUrl,
        displayOrder: prev.length,
      };
      return [...prev, newImage];
    });

    const after = blob.size;
    const savings = originalSize ? Math.max(0, Math.round((1 - after / originalSize) * 100)) : null;
    setLastProcessedInfo(
      savings !== null
        ? `Saved as WEBP · ${formatFileSize(after)} (${savings}% smaller)`
        : `Saved as WEBP · ${formatFileSize(after)}`
    );
  };

  const openCropEditor = (source: File | Blob, originalSize?: number) => {
    if (!category) {
      setError('Please select a category first.');
      return;
    }
    if (atMax) {
      setError('Maximum 4 images per product.');
      return;
    }
    setError(null);
    setCropSource(source);
    pendingOriginalSize.current = originalSize ?? (source instanceof File ? source.size : undefined);
  };

  const handleCropConfirm = async (blob: Blob) => {
    const originalSize = pendingOriginalSize.current;
    pendingOriginalSize.current = undefined;
    setCropSource(null);
    setProcessing(true);
    try {
      addProcessedBlob(blob, originalSize);
    } finally {
      setProcessing(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const files = e.target.files;
    if (!files?.length) return;

    const file = files[0];
    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      e.target.value = '';
      return;
    }

    openCropEditor(file, file.size);
    e.target.value = '';
  };

  const handleCameraFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const file = e.target.files?.[0];
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      e.target.value = '';
      return;
    }
    openCropEditor(file, file.size);
    e.target.value = '';
  };

  const handleTakePhoto = () => {
    if (!category) {
      setError('Please select a category first.');
      return;
    }
    setShowCamera(true);
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleCameraFallbackClick = () => {
    cameraFileRef.current?.click();
  };

  const removeImage = (id: string) => {
    onChange((prev) => {
      const img = prev.find((i) => i.id === id);
      if (img && !img.isExisting) URL.revokeObjectURL(img.previewUrl);
      return prev
        .filter((i) => i.id !== id)
        .map((item, idx) => ({ ...item, displayOrder: idx }));
    });
  };

  const setPrimary = (id: string) => {
    onChange((prev) => {
      const reordered = [...prev];
      const idx = reordered.findIndex((i) => i.id === id);
      if (idx <= 0) return prev;
      const [item] = reordered.splice(idx, 1);
      reordered.unshift(item);
      return reordered.map((img, i) => ({ ...img, displayOrder: i }));
    });
  };

  const handleDragStart = (index: number) => setDragIndex(index);

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) return;
    onChange((prev) => {
      const reordered = [...prev];
      const [item] = reordered.splice(dragIndex, 1);
      reordered.splice(index, 0, item);
      return reordered.map((img, i) => ({ ...img, displayOrder: i }));
    });
    setDragIndex(index);
  };

  const fileInputs = (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.jpg,.jpeg,.png,.webp,.heic,.heif"
        className="hidden"
        onChange={handleFileSelect}
      />
      <input
        ref={cameraFileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleCameraFile}
      />
    </>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Images: <span className="font-medium text-foreground">{images.length} / {MAX_IMAGES_PER_PRODUCT}</span>
        </p>
        {category && (
          <p className="text-[10px] tracking-widest uppercase text-muted-foreground shrink-0">
            {category.image_aspect_ratio}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={handleUploadClick}
          disabled={disabled || atMax || processing || !category}
          className="gap-2"
        >
          <Upload className="w-4 h-4" />
          Upload Images
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={handleTakePhoto}
          disabled={disabled || atMax || processing || !category}
          className="gap-2"
        >
          <Camera className="w-4 h-4" />
          Take Photo
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Add up to 4 images, then tap <strong className="text-foreground">Save Product</strong> once.
      </p>

      {typeof document !== 'undefined' && createPortal(fileInputs, document.body)}

      <button
        type="button"
        onClick={handleCameraFallbackClick}
        className="text-xs text-muted-foreground underline hover:text-foreground"
        disabled={disabled || !category}
      >
        Or open device camera app
      </button>

      {processing && <p className="text-sm text-muted-foreground">Processing image...</p>}

      {lastProcessedInfo && !processing && (
        <p className="text-xs text-green-700 dark:text-green-400">{lastProcessedInfo}</p>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      <p className="text-[10px] text-muted-foreground">{getUploadStatusMessage()}</p>

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {images.map((img, index) => (
            <div
              key={img.id}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={() => setDragIndex(null)}
              className="relative aspect-[3/4] border border-border bg-muted/20 group"
            >
              <img src={img.previewUrl} alt="" className="w-full h-full object-cover" />
              {index === 0 && (
                <span className="absolute top-2 left-2 bg-gold text-white text-[10px] px-2 py-0.5 uppercase tracking-wider flex items-center gap-1">
                  <Star className="w-3 h-3" /> Primary
                </span>
              )}
              <div className="absolute top-2 right-2 flex gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                {index !== 0 && (
                  <button
                    type="button"
                    onClick={() => setPrimary(img.id)}
                    className="bg-black/60 text-white p-1.5 rounded-sm"
                    title="Set as primary"
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeImage(img.id)}
                  className="bg-black/60 text-white p-1.5 rounded-sm"
                  title="Remove"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="absolute bottom-2 left-2 bg-black/40 text-white p-1 rounded-sm cursor-grab hidden sm:block">
                <GripVertical className="w-3.5 h-3.5" />
              </div>
            </div>
          ))}
        </div>
      )}

      {showCamera && category && (
        <CameraCapture
          imageConfig={categoryToImageConfig(category)}
          onCapture={(blob) => {
            setShowCamera(false);
            openCropEditor(blob, blob.size);
          }}
          onClose={() => setShowCamera(false)}
        />
      )}

      {cropSource && category && (
        <ImageCropEditor
          source={cropSource}
          imageConfig={categoryToImageConfig(category)}
          onConfirm={handleCropConfirm}
          onCancel={() => setCropSource(null)}
        />
      )}
    </div>
  );
}
