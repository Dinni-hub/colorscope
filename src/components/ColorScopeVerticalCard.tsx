import React from 'react';
import { SEASON_EXTENDED_DATA } from '../data/colorScopeProfiles';
import {
  FaceAnalysisResult,
  FaceShape,
  SeasonName,
  Undertone,
} from '../types';

interface ColorScopeVerticalCardProps {
  photoUrl: string;
  season: SeasonName;
  undertone: Undertone;
  skinToneLabel: string;
  occasionLabel: string;
  faceAnalysis: FaceAnalysisResult | null;
  onEditOccasionBudget?: () => void;
}

export function ColorScopeVerticalCard({
  photoUrl,
  season,
  undertone,
  skinToneLabel,
  occasionLabel,
  faceAnalysis,
  onEditOccasionBudget,
}: ColorScopeVerticalCardProps) {
  const detectedFaceShape: FaceShape = faceAnalysis?.bentuk_wajah.hasil ?? 'Oval';
  const detectedFaceConfidence: number = faceAnalysis?.bentuk_wajah.keyakinan ?? 85;
  const seasonExt = SEASON_EXTENDED_DATA[season];

  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <section className="w-full mb-6">
      {/* Header above Color Scope Analisis card */}
      <div className="mb-3">
        <h1 className="font-display text-lg sm:text-xl font-bold text-[#4F1D65]">
          Color Scope Analisis
        </h1>
        <p className="text-xs sm:text-sm text-[#6B5488]">
          Ringkasan hasil warna, tone kulit, dan palet terbaikmu
        </p>
      </div>

      {/* COLOR SCOPE ANALISIS CARD:
          1. Kiri: Foto User | Kanan: Undertone, Season, Tone Kulit, Bentuk Wajah, Acara yang Dipilih
          2. Palet Terbaik
          3. Warna yang Harus Dihindari */}
      <article className="bg-[#F2D8E2] border-2 border-[#DFBDCB] rounded-[28px] p-3.5 sm:p-6 shadow-md space-y-4 sm:space-y-5">
        {/* A. FOTO KIRI + DETAIL ANALISIS KANAN */}
        <div className="grid grid-cols-[108px_1fr] sm:grid-cols-[164px_1fr] md:grid-cols-[188px_1fr] gap-3 sm:gap-5 items-stretch sm:items-center">
          {/* Kiri: Foto user */}
          <div className="w-full h-full min-h-[168px] sm:h-auto sm:min-h-0 sm:aspect-[3/4] rounded-2xl overflow-hidden bg-neutral-100 border border-[#DFBDCB] shadow-2xs">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt="Foto hasil analisis"
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-2 text-center">
                <span className="text-xs font-semibold text-neutral-500">
                  Foto belum tersedia
                </span>
              </div>
            )}
          </div>

          {/* Kanan: Season + Ubah acara + detail analisis rapi sejajar */}
          <div className="min-w-0 flex flex-col justify-between gap-2 sm:gap-2.5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="inline-flex items-center px-2.5 sm:px-3 py-1 rounded-full bg-[#9B30F0] text-white text-[10.5px] sm:text-xs font-bold whitespace-nowrap leading-none shadow-2xs">
                {season}
              </span>
              {onEditOccasionBudget && (
                <button
                  type="button"
                  onClick={onEditOccasionBudget}
                  className="text-[10.5px] sm:text-xs font-semibold text-[#9B30F0] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ubah acara
                </button>
              )}
            </div>

            <dl className="rounded-2xl bg-[#F8E9EF] border border-[#E5C7D4] px-2.5 py-0.5 sm:px-4 sm:py-1.5 divide-y divide-[#ECD3DE]">
              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-3 py-1.5 sm:py-2">
                <dt className="text-[10px] sm:text-xs font-semibold sm:font-medium text-[#7B6596] shrink-0">
                  Undertone
                </dt>
                <dd className="text-xs sm:text-[13px] font-bold text-[#2D1645] sm:text-right leading-snug">
                  {undertone}
                </dd>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-3 py-1.5 sm:py-2">
                <dt className="text-[10px] sm:text-xs font-semibold sm:font-medium text-[#7B6596] shrink-0">
                  Tone kulit
                </dt>
                <dd className="text-xs sm:text-[13px] font-bold text-[#2D1645] sm:text-right leading-snug break-words">
                  {skinToneLabel}
                </dd>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-3 py-1.5 sm:py-2">
                <dt className="text-[10px] sm:text-xs font-semibold sm:font-medium text-[#7B6596] shrink-0">
                  Bentuk wajah
                </dt>
                <dd className="text-xs sm:text-[13px] font-bold text-[#2D1645] sm:text-right leading-snug">
                  {detectedFaceShape} ({detectedFaceConfidence}%)
                </dd>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-3 py-1.5 sm:py-2">
                <dt className="text-[10px] sm:text-xs font-semibold sm:font-medium text-[#7B6596] shrink-0">
                  Acara dipilih
                </dt>
                <dd className="text-xs sm:text-[13px] font-bold text-[#4F1D65] sm:text-right leading-snug">
                  {occasionLabel}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* B. PALET TERBAIK */}
        <section className="rounded-2xl bg-[#F8E9EF] border border-[#E5C7D4] p-4 sm:p-5 space-y-4">
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#8860BB] mb-2.5">
              Palet Terbaik untuk {season}
            </h2>
            <div className="grid grid-cols-4 lg:grid-cols-8 gap-2 sm:gap-2.5">
              {seasonExt.bestPalette8.map((sw) => (
                <div key={sw.hex} className="space-y-1">
                  <div
                    className="h-10 sm:h-11 rounded-xl border border-black/5 shadow-2xs"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <div className="text-[10px] sm:text-[11px] font-bold text-[#2D1645] leading-tight truncate">
                    {sw.name}
                  </div>
                  <div className="text-[9.5px] font-medium text-[#7B6596]">
                    {sw.hex}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* C. WARNA-WARNA YANG HARUS DIHINDARI */}
          <div className="pt-3 border-t border-[#E5C7D4]/80">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#B4462A] mb-2">
              Warna yang Harus Dihindari
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
              {seasonExt.avoidColors4.map((sw) => (
                <div
                  key={sw.hex}
                  className="flex items-center gap-2 rounded-xl bg-[#F9E4E8] border border-[#E2B9C2] p-2 sm:p-2.5"
                >
                  <span
                    className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg shrink-0 border border-black/10"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <div className="min-w-0">
                    <div className="text-[10px] sm:text-[11px] font-bold text-[#2D1645] truncate">
                      {sw.name}
                    </div>
                    <div className="text-[9.5px] text-[#5E4878]">{sw.hex}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5C7D4]/80 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#4F1D65]">
              Aksesoris yang Cocok:
            </span>
            <span className="text-xs font-semibold text-[#5E4878]">
              {seasonExt.metals}
            </span>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="pt-2 border-t border-[#DFBDCB] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5E4878]">
          <span className="font-bold text-[#4F1D65]">Color Scope</span>
          <span>
            {todayFormatted} · Harga dapat berubah
          </span>
        </footer>
      </article>
    </section>
  );
}
