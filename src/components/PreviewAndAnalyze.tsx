import React from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, Focus, RotateCcw, ScanFace, Sun } from 'lucide-react';
import { QualityReport } from '../types';
import { GradientIconBubble } from './Icons';

export function PhotoPreviewPage({
  photoUrl,
  onRetake,
  onGoHome,
  onConfirm,
}: {
  photoUrl: string;
  onRetake: () => void;
  onGoHome: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="max-w-lg md:max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col min-h-dvh">
      <div className="flex items-center justify-between mb-5">
        <button
          type="button"
          onClick={onRetake}
          aria-label="Kembali"
          className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#2D1645]">
          Pratinjau foto
        </h1>
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Kembali ke awal"
          title="Kembali ke halaman awal"
          className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="bg-[#F2D8E2] border border-[#DFBDCB] rounded-3xl p-4 sm:p-6 shadow-sm mb-6 flex-1 flex flex-col items-center justify-center">
        <div className="w-full max-w-xs sm:max-w-sm aspect-[3/4] rounded-2xl overflow-hidden border border-[#DFBDCB] bg-[#F8E9EF]">
          <img
            src={photoUrl}
            alt="Foto pilihanmu"
            className="w-full h-full object-cover"
          />
        </div>
        <p className="text-xs sm:text-sm text-[#5E4878] text-center mt-4">
          Sudah puas dengan pencahayaan dan posisi wajahmu?
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 w-full max-w-md mx-auto">
        <button
          type="button"
          onClick={onRetake}
          className="min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#FFFBF9] hover:bg-[#F5EDFF] border border-[#E8D9FB] text-[#4A2574] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 text-[#9B30F0]" />
          <span>Foto ulang</span>
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="min-h-[48px] py-3.5 px-4 rounded-2xl bg-[#9B30F0] hover:bg-[#8622D6] text-white font-semibold text-sm shadow-md shadow-[#9B30F0]/25 transition-all cursor-pointer"
        >
          Analisis warnaku
        </button>
      </div>
    </div>
  );
}

export function AnalyzingPage() {
  return (
    <div className="min-h-[calc(100dvh-2rem)] flex flex-col items-center justify-center px-6 text-center">
      <div className="relative w-32 h-32 flex items-center justify-center mb-6">
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#EFE3FF] to-[#FFE1D6] opacity-70 blur-md" />
        <img
          src="/assets/aistudio/logo_symbol_asli_8556e3c5.png"
          alt="Menganalisis"
          className="relative z-10 w-24 h-24 object-contain animate-spin-logo"
        />
      </div>
      <h1 className="font-display text-xl sm:text-2xl font-bold text-[#2D1645] mb-2">
        Sedang menganalisis warnamu...
      </h1>
      <p className="text-sm text-[#5E4878] max-w-xs">
        Memeriksa kualitas pencahayaan, ketajaman foto, dan mencocokkan palet 12-season.
      </p>
    </div>
  );
}

export function QualityAlertPage({
  quality,
  photoUrl,
  repeatRequired = false,
  repeatReason = '',
  onRetake,
  onContinueAnyway,
}: {
  quality: QualityReport;
  photoUrl: string;
  repeatRequired?: boolean;
  repeatReason?: string;
  onRetake: () => void;
  onContinueAnyway: () => void;
}) {
  const getReasonIcon = (reason: string) => {
    const r = reason.toLowerCase();
    if (r.includes('cahaya')) return <Sun className="w-4 h-4" strokeWidth={1.85} />;
    if (r.includes('blur')) return <Focus className="w-4 h-4" strokeWidth={1.85} />;
    if (r.includes('wajah')) return <ScanFace className="w-4 h-4" strokeWidth={1.85} />;
    return <AlertCircle className="w-4 h-4" strokeWidth={1.85} />;
  };

  const displayReasons =
    repeatRequired && repeatReason
      ? [repeatReason, ...quality.reasons.filter((r) => r !== repeatReason)]
      : quality.reasons;

  return (
    <div className="max-w-lg md:max-w-xl mx-auto px-4 sm:px-6 py-8 flex flex-col justify-center min-h-[calc(100dvh-2rem)]">
      <div className="bg-[#F2D8E2] border border-[#DFBDCB] rounded-3xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center gap-4 mb-4">
          <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-[#F3E8FF] to-[#FFE1D6] border border-[#DFBDCB] flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src="/assets/aistudio/mascot_surprised_8a658678.png"
              alt="Maskot memberi tahu kualitas foto"
              className="w-20 h-20 object-contain"
            />
          </div>
          <div>
            <span className="text-xs font-semibold text-[#9B30F0]">
              {repeatRequired ? 'Foto perlu diambil ulang' : `Kualitas foto ${quality.score}%`}
            </span>
            <h1 className="font-display text-xl font-bold text-[#2D1645] leading-snug">
              Yuk, perbaiki foto dulu biar lebih akurat
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F8E9EF] border border-[#E5C7D4] mb-4">
          <img
            src={photoUrl}
            alt="Foto kamu"
            className="w-14 h-14 rounded-xl object-cover border border-[#E5C7D4] shrink-0"
          />
          <p className="text-xs text-[#4A2574] leading-relaxed">
            {repeatRequired
              ? 'Saran perbaikan: hadap depan, cahaya alami, tanpa filter, rambut dari wajah.'
              : 'Beberapa hal ini memengaruhi pembacaan undertone kulit pada fotomu:'}
          </p>
        </div>

        <div className="space-y-2.5 mb-6">
          {displayReasons.map((reason) => (
            <div
              key={reason}
              className="flex items-center gap-3 bg-[#F8E9EF] border border-[#E5C7D4] rounded-2xl px-3.5 py-2.5"
            >
              <GradientIconBubble size="sm">
                {getReasonIcon(reason)}
              </GradientIconBubble>
              <span className="text-sm font-medium text-[#2D1645]">{reason}</span>
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onRetake}
            className="w-full min-h-[48px] py-3.5 px-6 rounded-2xl bg-[#9B30F0] hover:bg-[#8622D6] text-white font-semibold text-base shadow-md shadow-[#9B30F0]/25 transition-all cursor-pointer"
          >
            Foto ulang
          </button>
          {!repeatRequired && (
            <button
              type="button"
              onClick={onContinueAnyway}
              className="w-full min-h-[46px] py-3 px-6 rounded-2xl bg-white hover:bg-[#FAF5FF] border border-[#E8D9FB] text-[#4A2574] font-semibold text-sm transition-colors cursor-pointer"
            >
              Lanjut aja
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
