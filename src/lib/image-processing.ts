import type { CSSProperties } from 'react';
import { ACCEPTED_IMAGE_TYPES, MAX_INPUT_FILE_SIZE, WEBP_QUALITY } from './config';
import type { ImageConfig } from '@/types/database';

export interface CropTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export function parseAspectRatio(ratio: string): number {
  const [w, h] = ratio.split(':').map(Number);
  if (!w || !h) return 3 / 4;
  return w / h;
}

export function getAspectRatioCss(ratio: string): string {
  const [w, h] = ratio.split(':').map(Number);
  if (!w || !h) return '3 / 4';
  return `${w} / ${h}`;
}

export function isPortraitAspect(ratio: string): boolean {
  const [w, h] = ratio.split(':').map(Number);
  if (!w || !h) return true;
  return w < h;
}

export function dimensionsFromAspectRatio(
  aspectRatio: string,
  baseWidth = 1200
): { width: number; height: number } {
  const [w, h] = aspectRatio.split(':').map(Number);
  if (!w || !h) return { width: baseWidth, height: Math.round(baseWidth * (4 / 3)) };
  return { width: baseWidth, height: Math.round(baseWidth * (h / w)) };
}

export function getFrameOverlayStyle(aspectRatio: string): CSSProperties {
  const cssRatio = getAspectRatioCss(aspectRatio);
  if (isPortraitAspect(aspectRatio)) {
    return {
      aspectRatio: cssRatio,
      height: '72vh',
      width: 'auto',
      maxWidth: 'min(88vw, 340px)',
      minHeight: '280px',
    };
  }
  return {
    aspectRatio: cssRatio,
    width: '88vw',
    maxWidth: '480px',
    maxHeight: '55vh',
  };
}

let webpSupportCache: boolean | null = null;

export function supportsWebpEncoding(): boolean {
  if (webpSupportCache !== null) return webpSupportCache;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const dataUrl = canvas.toDataURL('image/webp');
    webpSupportCache = dataUrl.startsWith('data:image/webp');
  } catch {
    webpSupportCache = false;
  }
  return webpSupportCache;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function canvasToWebpBlob(
  canvas: HTMLCanvasElement,
  quality = WEBP_QUALITY
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!supportsWebpEncoding()) {
      reject(new Error('WEBP is not supported in this browser. Try Chrome or Safari.'));
      return;
    }
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to compress image. Please try again.'));
          return;
        }
        resolve(blob);
      },
      'image/webp',
      quality
    );
  });
}

export function validateImageFile(file: File): string | null {
  const isImage =
    ACCEPTED_IMAGE_TYPES.includes(file.type) ||
    file.type.startsWith('image/') ||
    /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name);

  if (!isImage) {
    return 'Please upload a JPG, PNG, or WEBP image.';
  }
  if (file.size > MAX_INPUT_FILE_SIZE) {
    return 'Image is too large. Please use a smaller photo.';
  }
  return null;
}

export function loadImage(source: File | Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(source);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(
        new Error(
          'Could not open this image. If it is HEIC from an iPhone, try Take Photo or save as JPG first.'
        )
      );
    };
    img.src = url;
  });
}

function getCropDimensions(
  srcWidth: number,
  srcHeight: number,
  targetRatio: number,
  cropPosition: string
): { sx: number; sy: number; sw: number; sh: number } {
  const srcRatio = srcWidth / srcHeight;
  let sw: number, sh: number;

  if (srcRatio > targetRatio) {
    sh = srcHeight;
    sw = srcHeight * targetRatio;
  } else {
    sw = srcWidth;
    sh = srcWidth / targetRatio;
  }

  let sx = (srcWidth - sw) / 2;
  let sy = (srcHeight - sh) / 2;

  if (cropPosition === 'top') sy = 0;
  else if (cropPosition === 'bottom') sy = srcHeight - sh;

  return { sx, sy, sw, sh };
}

/** Compute cover scale + clamped offsets for crop editor viewport */
export function getCropLayout(
  imgWidth: number,
  imgHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  transform: CropTransform
) {
  const coverScale = Math.max(viewportWidth / imgWidth, viewportHeight / imgHeight) * transform.scale;
  const drawW = imgWidth * coverScale;
  const drawH = imgHeight * coverScale;

  const minX = viewportWidth - drawW;
  const minY = viewportHeight - drawH;

  const x = Math.min(0, Math.max(minX, (viewportWidth - drawW) / 2 + transform.offsetX));
  const y = Math.min(0, Math.max(minY, (viewportHeight - drawH) / 2 + transform.offsetY));

  return { coverScale, drawW, drawH, x, y, minX, minY };
}

export function clampCropTransform(
  imgWidth: number,
  imgHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  transform: CropTransform
): CropTransform {
  const layout = getCropLayout(imgWidth, imgHeight, viewportWidth, viewportHeight, transform);
  return {
    scale: transform.scale,
    offsetX: layout.x - (viewportWidth - layout.drawW) / 2,
    offsetY: layout.y - (viewportHeight - layout.drawH) / 2,
  };
}

export async function exportCroppedImage(
  img: HTMLImageElement,
  imageConfig: ImageConfig,
  viewportWidth: number,
  viewportHeight: number,
  transform: CropTransform
): Promise<Blob> {
  const clamped = clampCropTransform(
    img.naturalWidth,
    img.naturalHeight,
    viewportWidth,
    viewportHeight,
    transform
  );
  const layout = getCropLayout(
    img.naturalWidth,
    img.naturalHeight,
    viewportWidth,
    viewportHeight,
    clamped
  );

  const canvas = document.createElement('canvas');
  canvas.width = imageConfig.width;
  canvas.height = imageConfig.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  const s = imageConfig.width / viewportWidth;
  ctx.drawImage(
    img,
    0,
    0,
    img.naturalWidth,
    img.naturalHeight,
    layout.x * s,
    layout.y * s,
    layout.drawW * s,
    layout.drawH * s
  );

  return canvasToWebpBlob(canvas);
}

export async function processImage(
  source: File | Blob,
  imageConfig: ImageConfig
): Promise<Blob> {
  const img = await loadImage(source);
  const targetRatio = parseAspectRatio(imageConfig.aspectRatio);
  const { sx, sy, sw, sh } = getCropDimensions(
    img.naturalWidth,
    img.naturalHeight,
    targetRatio,
    imageConfig.cropPosition
  );

  const canvas = document.createElement('canvas');
  canvas.width = imageConfig.width;
  canvas.height = imageConfig.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, imageConfig.width, imageConfig.height);
  return canvasToWebpBlob(canvas);
}

export async function processImageFile(
  file: File,
  imageConfig: ImageConfig
): Promise<Blob> {
  const error = validateImageFile(file);
  if (error) throw new Error(error);
  return processImage(file, imageConfig);
}

export function categoryToImageConfig(category: {
  image_aspect_ratio: string;
  image_width: number;
  image_height: number;
  crop_position: string;
}): ImageConfig {
  return {
    aspectRatio: category.image_aspect_ratio,
    width: category.image_width,
    height: category.image_height,
    cropPosition: category.crop_position,
  };
}

export function generateStorageKey(
  categorySlug: string,
  productId: string,
  imageId: string
): string {
  return `products/${categorySlug}/${productId}/${imageId}.webp`;
}

export function buildPublicUrl(storageKey: string, r2PublicUrl: string): string {
  const base = r2PublicUrl.replace(/\/$/, '');
  return `${base}/${storageKey}`;
}

export function isCameraSupported(): boolean {
  return Boolean(
    typeof navigator !== 'undefined' &&
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === 'function' &&
    typeof window !== 'undefined' &&
    window.isSecureContext
  );
}

export function getCameraUnavailableMessage(): string {
  if (typeof window === 'undefined') return 'Camera is not available.';
  if (!window.isSecureContext) {
    return 'Camera needs HTTPS or localhost. Upload Images still works.';
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return 'Live camera not supported here — Take Photo will open your device camera app.';
  }
  return 'Camera is not available on this device.';
}
