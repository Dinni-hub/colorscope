import React from 'react';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { SKIN_TONE_META } from '../data/colorScopeCsvDatabase';
import { SEASON_PROFILES } from '../data/seasons';
import { FaceAnalysisResult, SeasonName, SkinToneId } from '../types';

interface ResultPageProps {
  photoUrl: string;
  season: SeasonName;
  skinToneId: SkinToneId;
  skinHex?: string;
  confidenceScore: number;
  qualityScore?: number;
  faceAnalysis?: FaceAnalysisResult | null;
  onBack: () => void;
  onGoHome: () => void;
  onNext: () => void;
}

export function ResultPage({
  photoUrl,
  season,
  skinToneId,
  skinHex = '#D2A184',
  confidenceScore,
  qualityScore = 90,
  faceAnalysis = null,
  onBack,
  onGoHome,
  onNext,
}: ResultPageProps) {
  const profile = SEASON_PROFILES[season];
  const [showTooltip, setShowTooltip] = React.useState(false);

  return (
    <div className="max-w-lg md:max-w-2xl lg:max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 flex flex-col min-h-dvh">
      {/* Top nav */}
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={onBack}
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
          onClick={onGoHome}
          aria-label="Kembali ke awal"
          title="Kembali ke halaman awal"
          className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Main simple result card */}
      <div className="relative bg-[#FFFBF9] border border-[#E8D9FB] rounded-3xl p-5 sm:p-7 lg:p-8 shadow-sm overflow-visible mb-4">
        {/* Mascot analysis in corner of the card */}
        <img
          src="/assets/aistudio/card_color_analysis_5f4767ca.png"
          alt="Maskot analisis warna"
          className="w-20 h-20 sm:w-24 sm:h-24 object-contain absolute -top-4 -right-2 sm:-right-3 pointer-events-none select-none drop-shadow-xs"
        />

        <div className="flex flex-col items-center text-center pt-1">
          {/* Circular user photo */}
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 bg-gradient-to-br from-[#C9A2FF] to-[#FFC9B9] shadow-sm mb-3.5">
            <img
              src={photoUrl}
              alt="Foto wajahmu"
              className="w-full h-full rounded-full object-cover bg-white"
            />
          </div>

          {/* Season name large */}
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#2D1645] tracking-tight mb-2.5">
            {profile.name}
          </h1>

          {/* Chips: undertone, skin depth with sampled swatch, detected face shape + contrast */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#F3E8FF] text-[#4A2574] border border-[#E8D9FB]">
              Undertone: {profile.undertone}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FFF0EA] text-[#6B3124] border border-[#FFD6C8]">
              <span
                className="w-3 h-3 rounded-full border border-white ring-1 ring-[#D7A99A] shrink-0"
                style={{ backgroundColor: skinHex }}
                aria-hidden="true"
              />
              <span>Tone kulit: {SKIN_TONE_META[skinToneId].label}</span>
            </span>
            {faceAnalysis && (
              <>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#F3E8FF] text-[#4A2574] border border-[#E8D9FB]">
                  Terdeteksi: Wajah {faceAnalysis.bentuk_wajah.hasil} ({faceAnalysis.bentuk_wajah.keyakinan}%)
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-white text-[#5E4878] border border-[#E8D9FB] capitalize">
                  Kontras: {faceAnalysis.kontras.hasil}
                </span>
              </>
            )}
          </div>

          {/* One short line */}
          <p className="text-sm sm:text-base text-[#5E4878] max-w-md leading-relaxed mb-5">
            {profile.shortLine}
          </p>

          {/* "Warna terbaikmu" with 6 swatches */}
          <div className="w-full mb-5">
            <p className="text-xs font-semibold text-[#4A2574] mb-2.5">
              Warna terbaikmu
            </p>
            <div className="grid grid-cols-6 gap-2 sm:gap-3 max-w-xs sm:max-w-sm mx-auto">
              {profile.swatches.map((hex) => (
                <div
                  key={hex}
                  className="aspect-square rounded-xl border border-white shadow-xs ring-1 ring-[#E8D9FB]"
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
              ))}
            </div>
          </div>

          {/* Honest Confidence chip (capped < 100%) with (i) tooltip */}
          <div className="relative inline-flex items-center">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E8D9FB] text-xs font-semibold text-[#4A2574] tabular-nums">
              <span>
                Tingkat keyakinan hasil {confidenceScore}% · Kualitas foto {qualityScore}%
              </span>
              <button
                type="button"
                onClick={() => setShowTooltip((v) => !v)}
                onMouseEnter={() => setShowTooltip(true)}
                onMouseLeave={() => setShowTooltip(false)}
                aria-label="Penjelasan skor analisis"
                className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[#9B30F0] hover:bg-[#F5EDFF] cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            </div>

            {showTooltip && (
              <div
                role="tooltip"
                className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 px-3 py-2.5 rounded-xl bg-[#2D1645] text-white text-[11px] leading-snug shadow-lg z-20"
              >
                Analisis berbasis foto dipengaruhi pencahayaan ruangan &amp; kamera sehingga estimasi tidak pernah mutlak 100%.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tiny footnote */}
      <p className="text-[11px] text-center text-[#7B6596] mb-5">
        Sampel warna kulit dianalisis otomatis dari area dahi &amp; pipi
      </p>

      {/* Primary CTA */}
      <div className="mt-auto w-full max-w-md mx-auto">
        <button
          type="button"
          onClick={onNext}
          className="w-full min-h-[48px] py-3.5 px-6 rounded-2xl bg-[#9B30F0] hover:bg-[#8622D6] active:scale-[0.99] text-white font-semibold text-base shadow-md shadow-[#9B30F0]/25 transition-all cursor-pointer"
        >
          Lihat rekomendasi
        </button>
      </div>
    </div>
  );
}
