import { useRef, useState, useEffect, useCallback } from 'react';
import { X, Camera, RefreshCw, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  parseAspectRatio,
  getFrameOverlayStyle,
  getCameraUnavailableMessage,
  isCameraSupported,
} from '@/lib/image-processing';
import type { ImageConfig } from '@/types/database';

interface CameraCaptureProps {
  imageConfig: ImageConfig;
  onCapture: (blob: Blob) => void;
  onClose: () => void;
}

type CameraStep = 'permission' | 'live' | 'error';

function getCameraErrorMessage(err: unknown): string {
  if (err instanceof DOMException) {
    switch (err.name) {
      case 'NotAllowedError':
        return 'Camera permission was blocked. Tap "Allow Camera Access" and choose Allow when your browser asks.';
      case 'NotFoundError':
        return 'No camera found on this device. Use Upload Images instead.';
      case 'NotReadableError':
        return 'Camera is in use by another app. Close it and try again.';
      case 'SecurityError':
        return 'Camera blocked by browser security. Use HTTPS or localhost.';
      case 'OverconstrainedError':
        return 'Could not start the rear camera. Trying again may use the available camera.';
      default:
        break;
    }
  }
  return getCameraUnavailableMessage();
}

export function CameraCapture({ imageConfig, onCapture, onClose }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [step, setStep] = useState<CameraStep>('permission');
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [requesting, setRequesting] = useState(false);

  const aspectRatio = parseAspectRatio(imageConfig.aspectRatio);
  const frameStyle = getFrameOverlayStyle(imageConfig.aspectRatio);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    if (!isCameraSupported()) {
      setError(getCameraUnavailableMessage());
      setStep('error');
      return;
    }

    setRequesting(true);
    setError(null);
    stopCamera();

    try {
      const constraints: MediaStreamConstraints[] = [
        {
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 2560 },
          },
          audio: false,
        },
        {
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 1920 },
          },
          audio: false,
        },
        { video: true, audio: false },
      ];

      let stream: MediaStream | null = null;
      let lastError: unknown = null;

      for (const constraint of constraints) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraint);
          break;
        } catch (err) {
          lastError = err;
        }
      }

      if (!stream) {
        throw lastError ?? new Error('Camera unavailable');
      }

      streamRef.current = stream;
      setStep('live');
      setReady(true);
    } catch (err) {
      setError(getCameraErrorMessage(err));
      setStep('error');
    } finally {
      setRequesting(false);
    }
  }, [stopCamera]);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  // Attach stream after video element mounts (step === 'live')
  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (step !== 'live' || !video || !stream) return;

    video.srcObject = stream;
    video.play().catch(() => {
      setError('Could not start camera preview. Try again or use Upload Images.');
      setStep('error');
    });
  }, [step]);

  const handleCapture = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    if (!vw || !vh) return;

    const videoRatio = vw / vh;

    let sx = 0;
    let sy = 0;
    let sw = vw;
    let sh = vh;

    if (videoRatio > aspectRatio) {
      sw = vh * aspectRatio;
      sx = (vw - sw) / 2;
    } else {
      sh = vw / aspectRatio;
      sy = (vh - sh) / 2;
    }

    canvas.width = imageConfig.width;
    canvas.height = imageConfig.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, imageConfig.width, imageConfig.height);

    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Capture failed'))),
          'image/jpeg',
          0.92
        );
      });
      stopCamera();
      onCapture(blob);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save photo.');
      setStep('error');
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-black flex flex-col">
      <div className="flex items-center justify-between p-4 text-white shrink-0">
        <div>
          <p className="text-sm tracking-widest uppercase">Take Photo</p>
          <p className="text-[10px] text-white/50 mt-0.5">
            Frame {imageConfig.aspectRatio} · {imageConfig.width}×{imageConfig.height}
          </p>
        </div>
        <button onClick={onClose} className="p-2" aria-label="Close camera">
          <X className="w-6 h-6" />
        </button>
      </div>

      {step === 'permission' && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-6">
          <div className="w-16 h-16 rounded-full border border-white/30 flex items-center justify-center">
            <Shield className="w-8 h-8 text-white/80" />
          </div>
          <div className="max-w-sm space-y-2">
            <p className="text-white font-medium">Camera permission required</p>
            <p className="text-white/70 text-sm leading-relaxed">
              Your browser will ask to use the camera. Choose <strong className="text-white">Allow</strong> so
              you can photograph products inside the framing guide.
            </p>
            <p className="text-white/50 text-xs">
              Portrait frame for full-length sherwani / suit shots.
            </p>
          </div>
          <Button
            onClick={startCamera}
            disabled={requesting}
            size="lg"
            className="gap-2 min-h-12 px-8"
          >
            <Camera className="w-5 h-5" />
            {requesting ? 'Opening camera...' : 'Allow Camera Access'}
          </Button>
        </div>
      )}

      {step === 'error' && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-6">
          <p className="text-white/80 text-sm leading-relaxed max-w-sm">{error}</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={startCamera} disabled={requesting} className="gap-2">
              <RefreshCw className="w-4 h-4" />
              Try Again
            </Button>
            <Button variant="outline" onClick={onClose} className="border-white/30 text-white hover:bg-white/10">
              Cancel
            </Button>
          </div>
        </div>
      )}

      {step === 'live' && (
        <>
          <div className="flex-1 relative flex items-center justify-center overflow-hidden min-h-0 bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="absolute inset-0 w-full h-full object-cover z-0"
            />

            {/* Frame guide overlay — center is transparent so video shows through */}
            <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
              <div
                className="relative border-2 border-white rounded-sm bg-transparent"
                style={{
                  ...frameStyle,
                  boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)',
                }}
              >
                <div className="absolute -top-10 left-0 right-0 text-center z-10">
                  <span className="text-white text-xs tracking-widest uppercase bg-black/60 px-3 py-1.5 rounded-sm whitespace-nowrap">
                    Keep product inside frame
                  </span>
                </div>
                <div className="absolute inset-3 border border-dashed border-white/40 rounded-sm pointer-events-none" />
                <span className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-gold pointer-events-none" />
                <span className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-gold pointer-events-none" />
                <span className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-gold pointer-events-none" />
                <span className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-gold pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="p-6 flex justify-center shrink-0 pb-8">
            <Button
              onClick={handleCapture}
              disabled={!ready}
              size="lg"
              className="rounded-full w-16 h-16 p-0"
              aria-label="Capture photo"
            >
              <Camera className="w-7 h-7" />
            </Button>
          </div>
        </>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
