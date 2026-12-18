import React from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Focus,
  Image as ImageIcon,
  ScanFace,
  SwitchCamera,
  X,
} from 'lucide-react';
import { GradientIconBubble, SparklesSlashIcon } from './Icons';

interface PhotoPageProps {
  onBack: () => void;
  onGoHome: () => void;
  onPhotoReady: (dataUrl: string) => void;
}

export function PhotoPage({ onBack, onGoHome, onPhotoReady }: PhotoPageProps) {
  const [consented, setConsented] = React.useState(false);

  // Live camera modal state
  const [cameraOpen, setCameraOpen] = React.useState(false);
  const [facingMode, setFacingMode] = React.useState<'user' | 'environment'>('user');
  const [cameraReady, setCameraReady] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);

  // Hidden inputs
  const nativeCameraInputRef = React.useRef<HTMLInputElement | null>(null);
  const galleryInputRef = React.useRef<HTMLInputElement | null>(null);

  // Gallery bottom sheet state
  const [galleryPreviewUrl, setGalleryPreviewUrl] = React.useState<string | null>(null);

  const stopCameraStream = React.useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  }, []);

  React.useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const startLiveCamera = React.useCallback(
    async (mode: 'user' | 'environment') => {
      stopCameraStream();
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('getUserMedia unavailable');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 1280 } },
          audio: false,
        });
        streamRef.current = stream;
        setCameraOpen(true);
        // Attach stream once video element mounts
        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.onloadedmetadata = () => {
              videoRef.current?.play().catch(() => {});
              setCameraReady(true);
            };
          }
        });
      } catch {
        // Only if getUserMedia really fails: silently open the native camera via hidden input
        setCameraOpen(false);
        stopCameraStream();
        nativeCameraInputRef.current?.click();
      }
    },
    [stopCameraStream]
  );

  const handleFlipCamera = () => {
    const next = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(next);
    startLiveCamera(next);
  };

  const downscaleDataUrl = (rawUrl: string, maxSide = 1080): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const iw = img.naturalWidth || img.width || 1;
        const ih = img.naturalHeight || img.height || 1;
        if (Math.max(iw, ih) <= maxSide) {
          resolve(rawUrl);
          return;
        }
        const scale = maxSide / Math.max(iw, ih);
        const cw = Math.max(1, Math.round(iw * scale));
        const ch = Math.max(1, Math.round(ih * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = () => resolve(rawUrl);
      img.src = rawUrl;
    });
  };

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video) return;
    const vw = video.videoWidth || 720;
    const vh = video.videoHeight || 960;
    const scale = Math.min(1, 1080 / Math.max(vw, vh));
    const w = Math.max(1, Math.round(vw * scale));
    const h = Math.max(1, Math.round(vh * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    stopCameraStream();
    setCameraOpen(false);
    onPhotoReady(dataUrl);
  };

  const handleFileRead = (file: File, fromGallery: boolean) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      const optimized = await downscaleDataUrl(result, 1080);
      if (fromGallery) {
        setGalleryPreviewUrl(optimized);
      } else {
        onPhotoReady(optimized);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="max-w-lg md:max-w-2xl lg:max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col min-h-dvh">
      {/* Top nav */}
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <button
          type="button"
          onClick={() => {
            stopCameraStream();
            onBack();
          }}
          aria-label="Kembali"
          className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <img
          src="/assets/aistudio/logo_symbol_asli_8556e3c5.png"
          alt="ColorScope"
          className="w-8 h-8 object-contain"
        />
        <button
          type="button"
          onClick={() => {
            stopCameraStream();
            onGoHome();
          }}
          aria-label="Kembali ke awal"
          title="Kembali ke halaman awal"
          className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-10">
        {/* Mascot cheer at the top / left on laptop */}
        <div className="flex flex-col items-center text-center mb-6 lg:mb-0">
          <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center mb-3">
            <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full bg-gradient-to-br from-[#F3E8FF] to-[#FFE2D9] border border-[#E8D9FB] flex items-center justify-center">
              <img
                src="/assets/aistudio/mascot_cheer_1c0c85a0.png"
                alt="Maskot menyemangati"
                className="w-32 h-32 sm:w-40 sm:h-40 object-contain"
              />
            </div>
            <img
              src="/assets/aistudio/sparkle_gold_4a5904c5.png"
              alt=""
              className="w-5 h-5 object-contain absolute top-1 right-2"
              aria-hidden="true"
            />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2D1645]">
            Ambil fotomu
          </h1>
          <p className="text-sm text-[#5E4878] mt-1 max-w-sm">
            Foto diproses langsung di perangkatmu untuk menganalisis warna kulit.
          </p>
        </div>

        <div className="flex flex-col flex-1 lg:justify-center">
          {/* Consent card with checkbox */}
          <label
            className={`rounded-2xl p-4 sm:p-5 border transition-all flex items-start gap-3.5 cursor-pointer mb-6 ${
              consented
                ? 'bg-[#F7E5EC] border-[#9B30F0] shadow-[0_0_0_3px_rgba(155,48,240,0.12)]'
                : 'bg-[#F2D8E2] border-[#DFBDCB]'
            }`}
          >
            <input
              type="checkbox"
              checked={consented}
              onChange={(e) => setConsented(e.target.checked)}
              className="sr-only"
            />
            <span
              className={`w-6 h-6 mt-0.5 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
                consented
                  ? 'bg-[#9B30F0] border-[#9B30F0] text-white'
                  : 'bg-white border-[#C9A2FF]'
              }`}
              aria-hidden="true"
            >
              {consented && <Check className="w-4 h-4" strokeWidth={2.5} />}
            </span>
            <span className="text-xs sm:text-sm text-[#2D1645] leading-relaxed">
              Saya setuju foto saya diproses secara lokal di perangkat ini untuk analisis warna personal. Foto tidak disimpan atau dikirim ke server mana pun.
            </span>
          </label>

          {/* Action buttons: both stay disabled until checkbox is ticked */}
          <div className="space-y-3 mt-auto lg:mt-0">
            <button
              type="button"
              disabled={!consented}
              onClick={() => startLiveCamera(facingMode)}
              className="w-full min-h-[48px] py-3.5 px-6 rounded-2xl bg-[#9B30F0] hover:bg-[#8622D6] disabled:bg-[#D8C6F2] disabled:text-white/80 disabled:cursor-not-allowed active:scale-[0.99] text-white font-semibold text-base shadow-md shadow-[#9B30F0]/20 disabled:shadow-none transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <Camera className="w-5 h-5" />
              <span>Ambil fotomu sekarang</span>
            </button>

            <button
              type="button"
              disabled={!consented}
              onClick={() => galleryInputRef.current?.click()}
              className="w-full min-h-[48px] py-3.5 px-6 rounded-2xl bg-[#FFFBF9] hover:bg-[#F5EDFF] border border-[#E8D9FB] disabled:opacity-50 disabled:cursor-not-allowed text-[#4A2574] font-semibold text-base transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <ImageIcon className="w-5 h-5 text-[#9B30F0]" />
              <span>Pilih dari galeri</span>
            </button>
          </div>
        </div>
      </div>

      {/* Silent fallback native camera input */}
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileRead(file, false);
          e.target.value = '';
        }}
      />

      {/* Gallery input */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileRead(file, true);
          e.target.value = '';
        }}
      />

      {/* Live Front Camera Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 bg-[#1A0D29] flex flex-col">
          {/* Top bar */}
          <div className="flex items-center justify-between px-4 py-3 text-white z-10">
            <button
              type="button"
              onClick={() => {
                stopCameraStream();
                setCameraOpen(false);
              }}
              aria-label="Tutup kamera"
              className="min-w-[44px] min-h-[44px] rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-white/90">
              Posisikan wajah di dalam oval
            </span>
            <button
              type="button"
              onClick={handleFlipCamera}
              aria-label="Balik kamera"
              className="min-w-[44px] min-h-[44px] rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            >
              <SwitchCamera className="w-5 h-5" />
            </button>
          </div>

          {/* Video + Oval Guide */}
          <div className="relative flex-1 overflow-hidden flex items-center justify-center md:px-6">
            <div className="relative w-full h-full md:max-w-2xl md:max-h-[75vh] md:rounded-3xl overflow-hidden flex items-center justify-center bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${
                  facingMode === 'user' ? 'scale-x-[-1]' : ''
                }`}
              />
              {/* Translucent oval guide overlay */}
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                aria-hidden="true"
              >
                <div className="w-60 h-80 sm:w-72 sm:h-96 rounded-[50%] border-2 border-dashed border-white/85 shadow-[0_0_0_9999px_rgba(26,13,41,0.45)]" />
              </div>
            </div>
          </div>

          {/* Round shutter bottom bar */}
          <div className="py-6 px-4 flex items-center justify-center bg-[#1A0D29]">
            <button
              type="button"
              onClick={handleCapture}
              disabled={!cameraReady}
              aria-label="Ambil foto"
              className="w-18 h-18 rounded-full bg-white p-1.5 shadow-lg active:scale-95 transition-transform disabled:opacity-50 cursor-pointer"
            >
              <span className="w-full h-full rounded-full border-2 border-[#9B30F0] bg-white block" />
            </button>
          </div>
        </div>
      )}

      {/* Gallery Confirmation Bottom Sheet */}
      {galleryPreviewUrl && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center">
          <div className="w-full max-w-md bg-[#F2D8E2] rounded-t-3xl sm:rounded-3xl p-5 border border-[#DFBDCB] shadow-xl">
            <div className="w-10 h-1.5 bg-[#DFBDCB] rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-center gap-4 mb-4">
              <img
                src={galleryPreviewUrl}
                alt="Pratinjau foto galeri"
                className="w-20 h-20 rounded-2xl object-cover border border-[#DFBDCB] shrink-0"
              />
              <p className="text-sm font-medium text-[#2D1645] leading-snug">
                Pastikan fotomu tanpa makeup, wajah terlihat jelas, dan tidak blur
              </p>
            </div>

            {/* 3 small icons */}
            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="flex flex-col items-center text-center gap-1.5 bg-[#F8E9EF] border border-[#E5C7D4] rounded-xl py-2.5 px-2">
                <GradientIconBubble size="sm">
                  <SparklesSlashIcon className="w-4 h-4" />
                </GradientIconBubble>
                <span className="text-[11px] font-medium text-[#4A2574]">Tanpa makeup</span>
              </div>
              <div className="flex flex-col items-center text-center gap-1.5 bg-[#F8E9EF] border border-[#E5C7D4] rounded-xl py-2.5 px-2">
                <GradientIconBubble size="sm">
                  <ScanFace className="w-4 h-4" />
                </GradientIconBubble>
                <span className="text-[11px] font-medium text-[#4A2574]">Wajah jelas</span>
              </div>
              <div className="flex flex-col items-center text-center gap-1.5 bg-[#F8E9EF] border border-[#E5C7D4] rounded-xl py-2.5 px-2">
                <GradientIconBubble size="sm">
                  <Focus className="w-4 h-4" />
                </GradientIconBubble>
                <span className="text-[11px] font-medium text-[#4A2574]">Tidak blur</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setGalleryPreviewUrl(null);
                  galleryInputRef.current?.click();
                }}
                className="min-h-[46px] py-3 px-4 rounded-xl bg-white border border-[#E8D9FB] text-[#4A2574] font-semibold text-sm hover:bg-[#FAF5FF] transition-colors cursor-pointer"
              >
                Pilih ulang
              </button>
              <button
                type="button"
                onClick={() => {
                  const chosen = galleryPreviewUrl;
                  setGalleryPreviewUrl(null);
                  onPhotoReady(chosen);
                }}
                className="min-h-[46px] py-3 px-4 rounded-xl bg-[#9B30F0] hover:bg-[#8622D6] text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer"
              >
                Lanjut
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
