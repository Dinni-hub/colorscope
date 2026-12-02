import React from 'react';
import { ArrowRight, Download, Share2, Sparkles, X } from 'lucide-react';
import { MatchedMakeupProduct, OutfitItem, OutfitSet, SeasonName, Undertone } from '../types';

interface LandscapeExportModalProps {
  open: boolean;
  onClose: () => void;
  photoUrl: string;
  occasionLabel: string;
  season: SeasonName;
  undertone: Undertone;
  budgetLabel: string;
  makeupMatches: MatchedMakeupProduct[];
  activeOutfit: OutfitSet | null;
  onSaveImage: () => void;
  onShareImage: () => void;
  exportBusy: boolean;
  toastMessage: string | null;
}

function FlatShape({
  category,
  colorHex,
  label,
}: {
  category: OutfitItem['category'];
  colorHex: string;
  label: string;
}) {
  if (category === 'dress') {
    return (
      <svg viewBox="0 0 40 46" className="w-16 h-20 drop-shadow-xs" aria-label={label}>
        <path
          d="M14 5 L20 8 L26 5 L29 14 L25 19 L32 41 L8 41 L15 19 L11 14 Z"
          fill={colorHex}
          stroke="#4F1D65"
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (category === 'atasan') {
    return (
      <svg viewBox="0 0 44 36" className="w-16 h-14 drop-shadow-xs" aria-label={label}>
        <path
          d="M14 5 L22 8 L30 5 L39 12 L35 19 L31 17 L31 32 L13 32 L13 17 L9 19 L5 12 Z"
          fill={colorHex}
          stroke="#4F1D65"
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (category === 'bawahan') {
    return (
      <svg viewBox="0 0 40 40" className="w-14 h-16 drop-shadow-xs" aria-label={label}>
        <path
          d="M11 5 H29 L32 36 H23 L20 18 L17 36 H8 Z"
          fill={colorHex}
          stroke="#4F1D65"
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (category === 'sepatu_sandal') {
    return (
      <svg viewBox="0 0 40 28" className="w-12 h-9 drop-shadow-xs" aria-label={label}>
        <path
          d="M6 19 V9 L14 8 L19 14 H30 C33 14 35 16 35 19 V22 H6 Z"
          fill={colorHex}
          stroke="#4F1D65"
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className="w-11 h-11 drop-shadow-xs" aria-label={label}>
      <path
        d="M12 13 V10 C12 7 24 7 24 10 V13"
        fill="none"
        stroke="#4F1D65"
        strokeOpacity="0.45"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <rect
        x="7"
        y="13"
        width="22"
        height="17"
        rx="4"
        fill={colorHex}
        stroke="#4F1D65"
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function LandscapeExportModal({
  open,
  onClose,
  photoUrl,
  occasionLabel,
  season,
  undertone,
  budgetLabel,
  makeupMatches,
  activeOutfit,
  onSaveImage,
  onShareImage,
  exportBusy,
  toastMessage,
}: LandscapeExportModalProps) {
  if (!open) return null;

  const wajahItem = makeupMatches.find((m) => m.sectionKey === 'wajah') ?? null;
  const mataItem = makeupMatches.find((m) => m.sectionKey === 'mata') ?? null;
  const pipiItem = makeupMatches.find((m) => m.sectionKey === 'pipi') ?? null;
  const bibirItem = makeupMatches.find((m) => m.sectionKey === 'bibir') ?? null;

  const makeupRows = [
    { label: 'Wajah', match: wajahItem },
    { label: 'Mata', match: mataItem },
    { label: 'Pipi', match: pipiItem },
    { label: 'Bibir', match: bibirItem },
  ].filter((r): r is { label: string; match: MatchedMakeupProduct } => r.match !== null);

  const outfitItems = activeOutfit?.items ?? [];
  const dressItem = outfitItems.find((i) => i.category === 'dress');
  const topItem = outfitItems.find((i) => i.category === 'atasan');
  const bottomItem = outfitItems.find((i) => i.category === 'bawahan');
  const shoeItem = outfitItems.find((i) => i.category === 'sepatu_sandal');
  const bagItem = outfitItems.find((i) => i.category === 'tas');

  const outfitRows: Array<{ label: string; item: OutfitItem }> = [];
  if (dressItem) {
    outfitRows.push({ label: 'Dress', item: dressItem });
  } else {
    if (topItem) outfitRows.push({ label: 'Atasan', item: topItem });
    if (bottomItem) outfitRows.push({ label: 'Bawahan', item: bottomItem });
  }
  if (shoeItem) outfitRows.push({ label: 'Sepatu', item: shoeItem });
  if (bagItem) outfitRows.push({ label: 'Tas', item: bagItem });

  const lipHex = bibirItem?.product.shade_hex ?? '#FEABBC';
  const blushHex = pipiItem?.product.shade_hex ?? '#FED798';

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-4xl bg-[#FFFBF9] border border-[#D6B0F8] rounded-3xl p-4 sm:p-5 shadow-2xl my-auto">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h3
              className="text-base sm:text-lg font-bold text-[#4F1D65]"
              style={{ fontFamily: "'Fredoka', 'Outfit', sans-serif" }}
            >
              Pratinjau Kartu Landscape (1200×800)
            </h3>
            <p className="text-xs text-[#8860BB]">
              Siap disimpan atau dibagikan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau"
            className="w-10 h-10 rounded-full bg-white border border-[#D6B0F8] text-[#4F1D65] flex items-center justify-center cursor-pointer hover:bg-[#F7F1FF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {toastMessage && (
          <div className="mb-3 px-4 py-2 rounded-xl bg-[#4F1D65] text-white text-xs font-semibold text-center">
            {toastMessage}
          </div>
        )}

        {/* Landscape 3:2 card preview (#F7F1FF to #FFE3EA) */}
        <div
          className="w-full rounded-3xl p-4 sm:p-6 border border-[#D6B0F8]/70 bg-gradient-to-br from-[#F7F1FF] to-[#FFE3EA] overflow-hidden"
          style={{ fontFamily: "'Nunito', 'Plus Jakarta Sans', sans-serif" }}
        >
          {/* Top-left logo_wordmark_asli + chips */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <img
              src="/assets/aistudio/logo_wordmark_asli_7e9b94f4.png"
              alt="ColorScope"
              className="h-7 sm:h-8 w-auto object-contain"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F1E8FF] text-[#4F1D65] border border-[#D6B0F8]">
                {occasionLabel}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFFBF9] text-[#4F1D65] border border-[#D6B0F8]">
                {season}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFFBF9] text-[#4F1D65] border border-[#D6B0F8]">
                {undertone}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF3D9] text-[#4F1D65] border border-[#D6B0F8]">
                {budgetLabel}
              </span>
            </div>
          </div>

          {/* Three columns with soft arrows */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1.45fr_auto_1fr] gap-3 items-stretch mb-4">
            {/* LEFT: BEFORE ("Kamu") */}
            <div className="bg-[#FFFBF9] border border-[#D6B0F8] rounded-3xl p-3.5 flex flex-col">
              <span className="text-[10px] font-bold text-[#8860BB] tracking-wide">
                BEFORE
              </span>
              <h4
                className="text-lg font-semibold text-[#4F1D65] mb-2"
                style={{ fontFamily: "'Fredoka', 'Outfit', sans-serif" }}
              >
                Kamu
              </h4>
              <div className="flex-1 min-h-[180px] rounded-2xl overflow-hidden border border-[#D6B0F8] bg-[#F1E8FF]">
                <img
                  src={photoUrl}
                  alt="Foto kamu"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="hidden md:flex items-center justify-center">
              <span className="w-8 h-8 rounded-full bg-[#F1E8FF] text-[#8860BB] flex items-center justify-center">
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>

            {/* CENTER: White rounded panel titled "Rekomendasi Colorscope" */}
            <div className="bg-white border border-[#D6B0F8] rounded-3xl p-4 flex flex-col justify-between">
              <div>
                <h4
                  className="text-base sm:text-lg font-semibold text-[#4F1D65] pb-2 mb-2.5 border-b border-[#F1E8FF]"
                  style={{ fontFamily: "'Fredoka', 'Outfit', sans-serif" }}
                >
                  Rekomendasi Colorscope
                </h4>

                {makeupRows.length > 0 && (
                  <div className="mb-3">
                    <span className="text-[10px] font-bold text-[#8860BB] tracking-wider block mb-1.5">
                      MAKEUP
                    </span>
                    <div className="space-y-1.5">
                      {makeupRows.map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center gap-2 bg-[#FFFBF9] border border-[#D6B0F8]/50 rounded-xl px-2.5 py-1.5"
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white ring-1 ring-[#D6B0F8] shrink-0"
                            style={{ backgroundColor: row.match.product.shade_hex }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[#4F1D65] truncate">
                              {row.label}: {row.match.product.shade_name}
                            </div>
                            <div className="text-[10px] text-neutral-500 truncate">
                              {row.match.product.brand} {row.match.product.product_name}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {outfitRows.length > 0 && (
                  <div>
                    <span className="text-[10px] font-bold text-[#8860BB] tracking-wider block mb-1.5">
                      OUTFIT
                    </span>
                    <div className="space-y-1.5">
                      {outfitRows.map((row) => (
                        <div
                          key={row.item.id}
                          className="flex items-center gap-2 bg-[#FFFBF9] border border-[#D6B0F8]/50 rounded-xl px-2.5 py-1.5"
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-md border border-white ring-1 ring-[#D6B0F8] shrink-0"
                            style={{ backgroundColor: row.item.color_hex }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[#4F1D65] truncate">
                              {row.label}: {row.item.name}
                            </div>
                            <div className="text-[10px] text-[#8860BB] truncate">
                              {row.item.color_name}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="hidden md:flex items-center justify-center">
              <span className="w-8 h-8 rounded-full bg-[#F1E8FF] text-[#8860BB] flex items-center justify-center">
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>

            {/* RIGHT: AFTER ("Look-mu") */}
            <div className="rounded-3xl p-3.5 border border-[#D6B0F8] bg-gradient-to-br from-[#EFE0FF] via-[#F8EAFF] to-[#FFE2EA] flex flex-col items-center justify-between">
              <div className="w-full">
                <span className="text-[10px] font-bold text-[#8860BB] tracking-wide">
                  AFTER
                </span>
                <h4
                  className="text-lg font-semibold text-[#4F1D65]"
                  style={{ fontFamily: "'Fredoka', 'Outfit', sans-serif" }}
                >
                  Look-mu
                </h4>
              </div>

              <div className="flex items-center justify-center gap-2 my-3">
                <span
                  className="w-8 h-8 rounded-full border-2 border-white shadow-xs"
                  style={{ backgroundColor: lipHex }}
                />
                <span
                  className="w-8 h-8 rounded-full border-2 border-white shadow-xs"
                  style={{ backgroundColor: blushHex }}
                />
                <Sparkles className="w-4 h-4 text-[#8860BB] -ml-1 -mt-4" />
              </div>

              <div className="flex items-center justify-center gap-2 my-auto py-2">
                {dressItem ? (
                  <div className="flex items-end gap-2">
                    <FlatShape
                      category="dress"
                      colorHex={dressItem.color_hex}
                      label={dressItem.name}
                    />
                    <div className="flex flex-col items-center gap-1.5">
                      {bagItem && (
                        <FlatShape
                          category="tas"
                          colorHex={bagItem.color_hex}
                          label={bagItem.name}
                        />
                      )}
                      {shoeItem && (
                        <FlatShape
                          category="sepatu_sandal"
                          colorHex={shoeItem.color_hex}
                          label={shoeItem.name}
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="flex flex-col items-center -space-y-1">
                      {topItem && (
                        <FlatShape
                          category="atasan"
                          colorHex={topItem.color_hex}
                          label={topItem.name}
                        />
                      )}
                      {bottomItem && (
                        <FlatShape
                          category="bawahan"
                          colorHex={bottomItem.color_hex}
                          label={bottomItem.name}
                        />
                      )}
                    </div>
                    <div className="flex flex-col items-center gap-1.5">
                      {bagItem && (
                        <FlatShape
                          category="tas"
                          colorHex={bagItem.color_hex}
                          label={bagItem.name}
                        />
                      )}
                      {shoeItem && (
                        <FlatShape
                          category="sepatu_sandal"
                          colorHex={shoeItem.color_hex}
                          label={shoeItem.name}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom strip */}
          <div className="bg-[#F1E8FF] rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#4F1D65]">
              Simulasi warna, hasil di kulit bisa berbeda
            </span>
            <img
              src="/assets/aistudio/mascot_heart_b0f48cc4.png"
              alt="ColorScope Mascot"
              className="w-8 h-8 object-contain shrink-0"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 mt-4">
          <button
            type="button"
            disabled={exportBusy}
            onClick={onSaveImage}
            className="min-h-[44px] px-5 py-2 rounded-full bg-white border border-[#D6B0F8] hover:bg-[#F7F1FF] text-[#4F1D65] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-[#8860BB]" />
            <span>Simpan gambar</span>
          </button>
          <button
            type="button"
            disabled={exportBusy}
            onClick={onShareImage}
            className="min-h-[44px] px-5 py-2 rounded-full bg-[#4F1D65] hover:bg-[#3F1652] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Bagikan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
