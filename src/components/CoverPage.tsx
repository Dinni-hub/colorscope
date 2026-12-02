import React from 'react';

interface CoverPageProps {
  onStart: () => void;
}

export function CoverPage({ onStart }: CoverPageProps) {
  return (
    <div className="min-h-[calc(100dvh-2rem)] flex flex-col items-center justify-center px-5 sm:px-8 py-8">
      <div className="w-full max-w-md md:max-w-3xl lg:max-w-5xl mx-auto flex flex-col md:grid md:grid-cols-2 md:items-center md:gap-10 lg:gap-14 items-center text-center md:text-left">
        {/* Mascot palette illustration on soft pastel backdrop (right on tablet/laptop, top on mobile) */}
        <div className="order-1 md:order-2 relative w-60 h-60 sm:w-72 sm:h-72 lg:w-88 lg:h-88 flex items-center justify-center mb-6 md:mb-0 mx-auto">
          <div
            className="absolute inset-4 rounded-full bg-gradient-to-br from-[#F3E8FF] via-[#FFF4EE] to-[#FFE4D9] border border-[#E8D9FB] shadow-sm"
            aria-hidden="true"
          />
          <img
            src="/assets/aistudio/sparkle_gold_4a5904c5.png"
            alt=""
            className="w-7 h-7 lg:w-8 lg:h-8 object-contain absolute top-4 left-6 animate-float-gentle"
            aria-hidden="true"
          />
          <img
            src="/assets/aistudio/sparkle_violet_fce4837f.png"
            alt=""
            className="w-6 h-6 lg:w-7 lg:h-7 object-contain absolute top-8 right-5 animate-float-gentle"
            style={{ animationDelay: '0.7s' }}
            aria-hidden="true"
          />
          <img
            src="/assets/aistudio/daisy_db352c26.png"
            alt=""
            className="w-8 h-8 lg:w-9 lg:h-9 object-contain absolute bottom-7 left-5"
            aria-hidden="true"
          />
          <img
            src="/assets/aistudio/heart_pink_e527da4a.png"
            alt=""
            className="w-7 h-7 lg:w-8 lg:h-8 object-contain absolute bottom-8 right-6"
            aria-hidden="true"
          />
          <img
            src="/assets/aistudio/mascot_palette_4cecfdbb.png"
            alt="Maskot ColorScope dengan palet warna"
            className="relative z-10 w-52 h-52 sm:w-64 sm:h-64 lg:w-80 lg:h-80 object-contain drop-shadow-sm"
          />
        </div>

        {/* Brand logo, tagline, and CTA */}
        <div className="order-2 md:order-1 flex flex-col items-center md:items-start">
          <img
            src="/assets/aistudio/logo_wordmark_asli_7e9b94f4.png"
            alt="ColorScope"
            className="h-11 sm:h-14 lg:h-16 w-auto object-contain mb-5 md:mb-6"
          />

          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#2D1645] text-balance mb-3">
            Find Your Colors. Define Your Style
          </h1>
          <p className="text-sm sm:text-base lg:text-lg text-[#5E4878] max-w-sm md:max-w-md leading-relaxed mb-7 md:mb-8">
            Temukan undertone kulitmu dan padukan warna makeup serta outfit yang paling memancarkan pesonamu.
          </p>

          <button
            type="button"
            onClick={onStart}
            className="w-full max-w-xs min-h-[48px] px-8 py-3.5 rounded-2xl bg-[#9B30F0] hover:bg-[#8622D6] active:scale-[0.99] text-white font-semibold text-base shadow-md shadow-[#9B30F0]/25 transition-all cursor-pointer"
          >
            Mulai
          </button>
        </div>
      </div>
    </div>
  );
}
