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
    <div className="max-w-lg md:max-w-2xl lg:max-w-4xl mx-auto px-4 sm:px-6 pt-3 pb-4 sm:py-8 flex flex-col min-h-dvh">
      {/* Top nav */}
      <div className="flex items-center justify-between mb-2 sm:mb-6">
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali"
          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <img
          src="/assets/aistudio/logo_symbol_asli_8556e3c5.png"
          alt="ColorScope"
          className="w-7 h-7 sm:w-8 sm:h-8 object-contain"
        />
        <div className="w-[44px]" aria-hidden="true" />
      </div>

      <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-10">
        {/* Mascot magnifier (compact on mobile so CTA fits without scrolling) */}
        <div className="flex flex-col items-center text-center mb-3 sm:mb-6 lg:mb-0">
          <div className="relative w-24 h-24 sm:w-44 sm:h-44 lg:w-52 lg:h-52 flex items-center justify-center mb-2 sm:mb-4">
            <div
              className="w-22 h-22 sm:w-40 sm:h-40 lg:w-48 lg:h-48 rounded-full bg-gradient-to-br from-[#EFE3FF] via-[#F7EAFF] to-[#FFE1D6] border border-[#E8D9FB] shadow-sm flex items-center justify-center overflow-hidden"
            >
              <img
                src="/assets/aistudio/mascot_magnifier_9afb26f0.png"
                alt="Maskot memeriksa detail"
                className="w-22 h-22 sm:w-40 sm:h-40 lg:w-48 lg:h-48 object-contain"
              />
            </div>
            <img
              src="/assets/aistudio/sparkle_gold_4a5904c5.png"
              alt=""
              className="w-4 h-4 sm:w-6 sm:h-6 object-contain absolute top-1 right-1 sm:top-2 sm:right-2"
              aria-hidden="true"
            />
            <img
              src="/assets/aistudio/sparkle_violet_fce4837f.png"
              alt=""
              className="w-3.5 h-3.5 sm:w-5 sm:h-5 object-contain absolute bottom-2 left-0 sm:bottom-4 sm:left-1"
              aria-hidden="true"
            />
            <img
              src="/assets/aistudio/sparkle_small_de0853a7.png"
              alt=""
              className="w-3 h-3 sm:w-4 sm:h-4 object-contain absolute top-4 left-1 sm:top-8 sm:left-2"
              aria-hidden="true"
            />
          </div>

          <h1 className="font-display text-xl sm:text-3xl font-bold text-[#2D1645] leading-tight">
            Siap-siap dulu, yuk
          </h1>
          <p className="text-xs sm:text-sm text-[#5E4878] mt-0.5 sm:mt-1.5 max-w-xs sm:max-w-sm">
            Ikuti tiga langkah singkat ini agar hasil analisismu maksimal.
          </p>
        </div>

        <div className="flex flex-col flex-1 lg:justify-center">
          {/* Three tips as rounded cards (#FFFBF9, #E8D9FB border) */}
          <div className="space-y-2 sm:space-y-3 mb-3 sm:mb-6 my-auto lg:my-0 lg:mb-6">
            {tips.map((tip) => (
              <div
                key={tip.title}
                className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-2xl p-2.5 sm:p-4 flex items-center sm:items-start gap-3 sm:gap-3.5 shadow-2xs"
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
                  <p className="text-[11px] sm:text-sm text-[#5E4878] leading-snug sm:leading-relaxed mt-0.5">
                    {tip.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom CTA always visible within phone viewport */}
          <div className="mt-auto lg:mt-0 pt-1">
            <button
              type="button"
              onClick={handleOpenCamera}
              disabled={requesting}
              className="w-full min-h-[48px] py-3 sm:py-3.5 px-6 rounded-2xl bg-[#9B30F0] hover:bg-[#8622D6] active:scale-[0.99] text-white font-semibold text-base shadow-md shadow-[#9B30F0]/25 transition-all cursor-pointer disabled:opacity-70"
            >
              Buka kamera
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
