import React from 'react';
import { ChevronLeft, Sun } from 'lucide-react';
import {
  GradientIconBubble,
  SmilingFaceScanIcon,
  SparklesSlashIcon,
} from './Icons';

interface TipsPageProps {
  onBack: () => void;
  onNext: () => void;
}

export function TipsPage({ onBack, onNext }: TipsPageProps) {
  const [requesting, setRequesting] = React.useState(false);

  const handleOpenCamera = async () => {
    if (requesting) return;
    setRequesting(true);
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
        });
        stream.getTracks().forEach((track) => track.stop());
      }
    } catch {
      // Denied or failed: still go on to the next page, with no alert
    } finally {
      setRequesting(false);
      onNext();
    }
  };

  const tips = [
    {
      title: 'Cahaya alami',
      desc: 'Foto di dekat jendela atau cahaya siang agar warna asli kulitmu terlihat jelas.',
      icon: <Sun className="w-5 h-5" strokeWidth={1.85} />,
    },
    {
      title: 'Tanpa filter',
      desc: 'Matikan filter kamera dan hindari makeup tebal supaya analisis undertone akurat.',
      icon: <SparklesSlashIcon className="w-5 h-5" />,
    },
    {
      title: 'Wajah menghadap depan',
      desc: 'Posisikan wajah lurus di tengah bingkai, tidak tertutup rambut atau aksesori.',
      icon: <SmilingFaceScanIcon className="w-5 h-5" />,
    },
  ];

  return (
    <div className="max-w-lg md:max-w-2xl lg:max-w-4xl mx-auto px-4 sm:px-6 py-3 sm:py-5 flex flex-col min-h-dvh">
      {/* Top nav */}
      <div className="flex items-center justify-between mb-2 sm:mb-3 shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali"
          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <img
          src="/assets/aistudio/logo_symbol_asli_8556e3c5.png"
          alt="ColorScope"
          className="w-7 h-7 sm:w-8 sm:h-8 object-contain"
        />
        <div className="w-[40px]" aria-hidden="true" />
      </div>

      {/* Centered compact single-screen body (no large empty gaps) */}
      <div className="flex-1 flex flex-col justify-center">
        <div className="w-full flex flex-col gap-3.5 sm:gap-5 lg:grid lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-10">
          {/* Mascot magnifier + Header */}
          <div className="flex flex-col items-center text-center">
            <div className="relative w-20 h-20 sm:w-28 sm:h-28 lg:w-44 lg:h-44 flex items-center justify-center mb-2 sm:mb-3">
              <div className="w-20 h-20 sm:w-28 sm:h-28 lg:w-44 lg:h-44 rounded-full bg-gradient-to-br from-[#EFE3FF] via-[#F7EAFF] to-[#FFE1D6] border border-[#E8D9FB] shadow-sm flex items-center justify-center overflow-hidden">
                <img
                  src="/assets/aistudio/mascot_magnifier_9afb26f0.png"
                  alt="Maskot memeriksa detail"
                  className="w-20 h-20 sm:w-28 sm:h-28 lg:w-44 lg:h-44 object-contain"
                />
              </div>
              <img
                src="/assets/aistudio/sparkle_gold_4a5904c5.png"
                alt=""
                className="w-4 h-4 sm:w-5 sm:h-5 object-contain absolute top-0.5 right-0.5 sm:top-1 sm:right-1"
                aria-hidden="true"
              />
              <img
                src="/assets/aistudio/sparkle_violet_fce4837f.png"
                alt=""
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 object-contain absolute bottom-1 left-0"
                aria-hidden="true"
              />
              <img
                src="/assets/aistudio/sparkle_small_de0853a7.png"
                alt=""
                className="w-3 h-3 sm:w-3.5 sm:h-3.5 object-contain absolute top-3 left-0.5"
                aria-hidden="true"
              />
            </div>

            <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-[#2D1645] leading-tight">
              Siap-siap dulu, yuk
            </h1>
            <p className="text-xs sm:text-sm text-[#4B3466] mt-1 max-w-xs sm:max-w-sm leading-snug">
              Ikuti tiga langkah singkat ini agar hasil analisismu maksimal.
            </p>
          </div>

          {/* 3 compact tip cards + Buka kamera CTA */}
          <div className="flex flex-col gap-3 sm:gap-4">
            <div className="space-y-2 sm:space-y-2.5">
              {tips.map((tip) => (
                <div
                  key={tip.title}
                  className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-2xl p-2.5 sm:p-3.5 flex items-center gap-3 shadow-2xs"
                >
                  <span className="sm:hidden shrink-0">
                    <GradientIconBubble size="sm">{tip.icon}</GradientIconBubble>
                  </span>
                  <span className="hidden sm:inline-flex shrink-0">
                    <GradientIconBubble size="md">{tip.icon}</GradientIconBubble>
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-semibold text-sm sm:text-[15px] text-[#2D1645] leading-snug">
                      {tip.title}
                    </h2>
                    <p className="text-[11px] sm:text-xs text-[#5E4878] leading-snug mt-0.5">
                      {tip.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleOpenCamera}
              disabled={requesting}
              className="w-full min-h-[46px] py-3 px-6 rounded-2xl bg-[#9B30F0] hover:bg-[#8622D6] active:scale-[0.99] text-white font-semibold text-sm sm:text-base shadow-md shadow-[#9B30F0]/25 transition-all cursor-pointer disabled:opacity-70"
            >
              Buka kamera
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
