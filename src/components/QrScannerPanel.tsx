import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, ImageUp, StopCircle } from 'lucide-react';
import type { Translations } from '../i18n/translations.ts';

interface QrScannerPanelProps {
  t: Translations;
  onDetected: (code: string) => void;
}

export function extractJoinCodeFromQr(raw: string): string | null {
  const trimmed = raw.trim();
  // Match clean /join/ABCDEF URL path
  const pathMatch = trimmed.match(/\/join\/([A-Za-z0-9]{6})(?:[/?#]|$)/);
  if (pathMatch?.[1]) {
    return pathMatch[1].toUpperCase();
  }

  // Try parsing as URL containing ?code=XXXXXX
  try {
    const parsed = new URL(trimmed);
    const param = parsed.searchParams.get('code');
    if (param) {
      const normalized = param.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (normalized.length === 6) return normalized;
    }
    const subPathMatch = parsed.pathname.match(/\/join\/([A-Za-z0-9]{6})\/?$/);
    if (subPathMatch?.[1]) {
      return subPathMatch[1].toUpperCase();
    }
  } catch {
    // Not a URL, check raw 6-character code
  }

  const direct = trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (direct.length === 6) return direct;
  return null;
}

export function QrScannerPanel({ t, onDetected }: QrScannerPanelProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const detectedRef = useRef(false);

  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [foundCode, setFoundCode] = useState<string | null>(null);

  const stopScanner = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScanning(false);
  }, []);

  const tick = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || detectedRef.current) return;

    if (video.readyState >= video.HAVE_CURRENT_DATA) {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (vw > 0 && vh > 0) {
        const scale = Math.min(1, 720 / Math.max(vw, vh));
        const w = Math.max(1, Math.round(vw * scale));
        const h = Math.max(1, Math.round(vh * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, w, h);
          const imageData = ctx.getImageData(0, 0, w, h);
          const qr = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'attemptBoth',
          });
          if (qr?.data) {
            const code = extractJoinCodeFromQr(qr.data);
            if (code) {
              detectedRef.current = true;
              setFoundCode(code);
              stopScanner();
              onDetected(code);
              return;
            }
          }
        }
      }
    }

    rafRef.current = requestAnimationFrame(tick);
  }, [onDetected, stopScanner]);

  const startScanner = useCallback(async () => {
    setError(null);
    setFoundCode(null);
    detectedRef.current = false;

    if (!navigator.mediaDevices?.getUserMedia) {
      setError(t.phone.scanNoCamera);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        await video.play();
      }
      setScanning(true);
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setError(t.phone.scanNoCamera);
      stopScanner();
    }
  }, [stopScanner, t.phone.scanNoCamera, tick]);

  const handleImageUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      setError(null);

      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = canvasRef.current || document.createElement('canvas');
          const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const qr = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'attemptBoth',
          });
          if (qr?.data) {
            const code = extractJoinCodeFromQr(qr.data);
            if (code) {
              detectedRef.current = true;
              setFoundCode(code);
              stopScanner();
              onDetected(code);
              return;
            }
          }
          setError(t.phone.scanNotFoundImage);
        };
        img.onerror = () => setError(t.phone.scanNotFoundImage);
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    },
    [onDetected, stopScanner, t.phone.scanNotFoundImage]
  );

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, [stopScanner]);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold text-[#F2F4F8]">
          {t.phone.scanTitle}
        </h3>
        <p className="mt-1 text-sm text-[#94A0B8]">{t.phone.scanHint}</p>
      </div>

      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#262C3A] bg-[#0B0D11]">
        {/* Always mounted video element avoids race conditions on iOS/Android */}
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover transition-opacity ${
            scanning ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        />

        {scanning ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-44 w-44 rounded-xl border-2 border-[#3B82F6]/90 shadow-[0_0_0_9999px_rgba(11,13,17,0.45)]" />
          </div>
        ) : (
          <div className="absolute inset-0 flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
            <Camera className="h-8 w-8 text-[#94A0B8]" aria-hidden="true" />
            <p className="max-w-xs text-sm text-[#94A0B8]">
              {foundCode ? `${t.phone.scanDetected} (${foundCode})` : t.phone.scanHint}
            </p>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {error && (
        <p className="text-sm text-[#F87171]" role="alert">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {scanning ? (
          <button
            type="button"
            onClick={stopScanner}
            className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#262C3A] bg-[#1B1F29] px-4 py-2.5 text-sm font-medium text-[#F2F4F8] transition-colors hover:bg-[#262C3A]"
          >
            <StopCircle className="h-4 w-4" aria-hidden="true" />
            <span>{t.phone.scanStopBtn}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={startScanner}
            className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2563EB]"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>{t.phone.scanStartBtn}</span>
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#262C3A] bg-[#1B1F29] px-4 py-2.5 text-sm font-medium text-[#F2F4F8] transition-colors hover:bg-[#262C3A]"
        >
          <ImageUp className="h-4 w-4" aria-hidden="true" />
          <span>{t.phone.scanUploadBtn}</span>
        </button>
      </div>
    </div>
  );
}
