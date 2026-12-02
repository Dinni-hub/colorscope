import React from 'react';
import { ArrowRight, Download, Eye, Maximize2, Share2, Shirt, Smile, Sparkles } from 'lucide-react';
import { formatRupiah } from '../data/seasons';
import {
  MatchedMakeupProduct,
  OutfitItem,
  OutfitSet,
  SeasonName,
  Undertone,
} from '../types';
import {
  CompactIcon,
  LipstickIcon,
  OutfitCategoryIcon,
} from './Icons';

interface LookMuCardProps {
  photoUrl: string;
  occasionLabel: string;
  season: SeasonName;
  undertone: Undertone;
  budgetLabel: string;
  makeupMatches: MatchedMakeupProduct[];
  activeOutfit: OutfitSet | null;
  onSaveImage: () => void;
  onShare: () => void;
  onOpenPreview: () => void;
  exportBusy?: boolean;
  shareFeedback: string | null;
}

// Simple flat SVG shapes for the flat-lay inside AFTER panel
function FlatLayShape({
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
      <svg viewBox="0 0 40 46" className="w-10 h-11 drop-shadow-2xs" aria-label={label}>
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
      <svg viewBox="0 0 44 36" className="w-10 h-8 drop-shadow-2xs" aria-label={label}>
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
      <svg viewBox="0 0 40 40" className="w-9 h-9 drop-shadow-2xs" aria-label={label}>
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
      <svg viewBox="0 0 40 28" className="w-8 h-6 drop-shadow-2xs" aria-label={label}>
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
    <svg viewBox="0 0 36 36" className="w-7 h-7 drop-shadow-2xs" aria-label={label}>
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

export function LookMuCard({
  photoUrl,
  occasionLabel,
  season,
  undertone,
  budgetLabel,
  makeupMatches,
  activeOutfit,
  onSaveImage,
  onShare,
  onOpenPreview,
  exportBusy = false,
  shareFeedback,
}: LookMuCardProps) {
  // Pick one representative item per slot: Wajah, Mata, Pipi, Bibir
  const wajahItem = makeupMatches.find((m) => m.sectionKey === 'wajah') ?? null;
  const mataItem = makeupMatches.find((m) => m.sectionKey === 'mata') ?? null;
  const pipiItem = makeupMatches.find((m) => m.sectionKey === 'pipi') ?? null;
  const bibirItem = makeupMatches.find((m) => m.sectionKey === 'bibir') ?? null;

  const rawMakeupRows: Array<{
    key: string;
    label: string;
    icon: React.ReactNode;
    match: MatchedMakeupProduct | null;
  }> = [
    {
      key: 'wajah',
      label: 'Wajah',
      icon: <CompactIcon className="w-4 h-4" />,
      match: wajahItem,
    },
    {
      key: 'mata',
      label: 'Mata',
      icon: <Eye className="w-4 h-4" strokeWidth={1.85} />,
      match: mataItem,
    },
    {
      key: 'pipi',
      label: 'Pipi',
      icon: <Smile className="w-4 h-4" strokeWidth={1.85} />,
      match: pipiItem,
    },
    {
      key: 'bibir',
      label: 'Bibir',
      icon: <LipstickIcon className="w-4 h-4" />,
      match: bibirItem,
    },
  ];
  const makeupRows = rawMakeupRows.filter(
    (r): r is { key: string; label: string; icon: React.ReactNode; match: MatchedMakeupProduct } =>
      r.match !== null
  );

  // Outfit rows: Atasan, Bawahan (or Dress), Sepatu, Tas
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

  // Total makeup + outfit from the selected products & active outfit set
  const makeupTotal = makeupRows.reduce((sum, r) => sum + (r.match.product.price || 0), 0);
  const outfitTotal = outfitItems.reduce((sum, it) => sum + (it.price || 0), 0);
  const grandTotal = makeupTotal + outfitTotal;

  const lipHex = bibirItem?.product.shade_hex ?? '#FEABBC';
  const blushHex = pipiItem?.product.shade_hex ?? '#FED798';

  return (
    <section
      className="flex flex-col items-center mb-6"
      style={{ fontFamily: "'Nunito', 'Plus Jakarta Sans', sans-serif" }}
    >
      {/* 358px card, radius 28, thin lilac-to-pink gradient border, Pearl Cream #FFFBF9, soft shadow */}
      <div className="w-full max-w-[358px] rounded-[28px] p-[1.5px] bg-gradient-to-br from-[#D6B0F8] via-[#E9C3F7] to-[#FEABBC] shadow-[0_14px_38px_-12px_rgba(79,29,101,0.18)]">
        <div className="w-full rounded-[26.5px] bg-[#FFFBF9] overflow-hidden">
          <div className="p-5 pb-4">
            {/* 1. HEADER */}
            <div className="relative pr-14 mb-4">
              <img
                src="/assets/aistudio/mascot_heart_b0f48cc4.png"
                alt="Maskot Look-mu"
                className="w-12 h-12 object-contain absolute -top-1 -right-1 pointer-events-none select-none"
              />
              <h2
                className="text-[20px] font-semibold text-[#4F1D65] leading-snug tracking-tight"
                style={{ fontFamily: "'Fredoka', 'Outfit', sans-serif" }}
              >
                Look-mu untuk {occasionLabel}
              </h2>

              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F1E8FF] text-[#4F1D65]">
                  {season}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFEAF0] text-[#4F1D65]">
                  {undertone}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF3D9] text-[#4F1D65] tabular-nums">
                  {budgetLabel}
                </span>
              </div>
            </div>

            {/* 2. BEFORE / AFTER ROW */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 mb-5">
              {/* BEFORE ("Kamu") */}
              <div className="rounded-2xl bg-white border border-[#D6B0F8]/50 p-2.5 flex flex-col items-center justify-between h-[156px]">
                <span className="text-[11px] font-bold text-[#8860BB]">
                  Kamu
                </span>
                <div className="w-20 h-24 rounded-[50%] overflow-hidden ring-2 ring-[#D6B0F8] bg-[#F1E8FF] my-auto">
                  <img
                    src={photoUrl}
                    alt="Foto kamu"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="h-2" aria-hidden="true" />
              </div>

              {/* Soft arrow between */}
              <div
                className="w-7 h-7 rounded-full bg-[#F1E8FF] text-[#8860BB] flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.2} />
              </div>

              {/* AFTER ("Look-mu") */}
              <div className="rounded-2xl bg-gradient-to-br from-[#D6B0F8]/35 via-[#F7ECFF] to-[#FEABBC]/40 border border-[#D6B0F8]/60 p-2.5 flex flex-col items-center justify-between h-[156px]">
                <span className="text-[11px] font-bold text-[#4F1D65]">
                  Look-mu
                </span>

                {/* Top: two circles showing lip and blush shade colors with a tiny sparkle */}
                <div className="flex items-center justify-center gap-1.5 relative mt-0.5">
                  <span
                    className="w-6 h-6 rounded-full border-2 border-white shadow-2xs"
                    style={{ backgroundColor: lipHex }}
                    title={bibirItem ? `Lip: ${bibirItem.product.shade_name}` : 'Lip'}
                  />
                  <span
                    className="w-6 h-6 rounded-full border-2 border-white shadow-2xs"
                    style={{ backgroundColor: blushHex }}
                    title={pipiItem ? `Blush: ${pipiItem.product.shade_name}` : 'Blush'}
                  />
                  <Sparkles
                    className="w-3.5 h-3.5 text-[#8860BB] -ml-0.5 -mt-3"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </div>

                {/* Below: neat flat-lay of simple flat SVG shapes */}
                <div className="w-full flex flex-col items-center justify-center gap-0.5 my-auto pt-1">
                  {dressItem ? (
                    <div className="flex items-end justify-center gap-1.5">
                      <FlatLayShape
                        category="dress"
                        colorHex={dressItem.color_hex}
                        label={dressItem.name}
                      />
                      <div className="flex flex-col items-center gap-1">
                        {bagItem && (
                          <FlatLayShape
                            category="tas"
                            colorHex={bagItem.color_hex}
                            label={bagItem.name}
                          />
                        )}
                        {shoeItem && (
                          <FlatLayShape
                            category="sepatu_sandal"
                            colorHex={shoeItem.color_hex}
                            label={shoeItem.name}
                          />
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-1.5">
                      <div className="flex flex-col items-center -space-y-1">
                        {topItem && (
                          <FlatLayShape
                            category="atasan"
                            colorHex={topItem.color_hex}
                            label={topItem.name}
                          />
                        )}
                        {bottomItem && (
                          <FlatLayShape
                            category="bawahan"
                            colorHex={bottomItem.color_hex}
                            label={bottomItem.name}
                          />
                        )}
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        {bagItem && (
                          <FlatLayShape
                            category="tas"
                            colorHex={bagItem.color_hex}
                            label={bagItem.name}
                          />
                        )}
                        {shoeItem && (
                          <FlatLayShape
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

            {/* 3. MAKEUP BLOCK */}
            {makeupRows.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="text-[#8860BB]">
                    <LipstickIcon className="w-4 h-4" />
                  </span>
                  <h3
                    className="text-sm font-semibold text-[#4F1D65]"
                    style={{ fontFamily: "'Fredoka', 'Outfit', sans-serif" }}
                  >
                    Makeup
                  </h3>
                </div>

                <div className="space-y-2">
                  {makeupRows.map(({ key, label, icon, match }) => (
                    <div
                      key={key}
                      className="flex items-center gap-2.5 bg-white/80 border border-[#D6B0F8]/35 rounded-2xl px-3 py-2"
                    >
                      <span className="text-[#8860BB] shrink-0" title={label}>
                        {icon}
                      </span>
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white ring-1 ring-[#D6B0F8] shrink-0"
                        style={{ backgroundColor: match.product.shade_hex }}
                      />
                      <span className="text-xs font-bold text-[#4F1D65] truncate flex-1">
                        {match.product.shade_name}
                      </span>
                      <span className="text-[11px] text-neutral-500 shrink-0">
                        {match.product.brand}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. OUTFIT BLOCK */}
            {outfitRows.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-2.5">
                  <span className="text-[#8860BB]">
                    <Shirt className="w-4 h-4" strokeWidth={1.9} />
                  </span>
                  <h3
                    className="text-sm font-semibold text-[#4F1D65]"
                    style={{ fontFamily: "'Fredoka', 'Outfit', sans-serif" }}
                  >
                    Outfit
                  </h3>
                </div>

                <div className="space-y-2">
                  {outfitRows.map(({ label, item }) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2.5 bg-white/80 border border-[#D6B0F8]/35 rounded-2xl px-3 py-2"
                    >
                      <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#D6B0F8]/55 to-[#FEABBC]/45 text-[#8860BB] inline-flex items-center justify-center shrink-0">
                        <OutfitCategoryIcon
                          category={item.category}
                          className="w-3.5 h-3.5"
                        />
                      </span>
                      <span
                        className="w-4 h-4 rounded-md border border-white ring-1 ring-[#D6B0F8] shrink-0"
                        style={{ backgroundColor: item.color_hex }}
                        title={label}
                      />
                      <span className="text-xs font-bold text-[#4F1D65] truncate flex-1">
                        {item.name}
                      </span>
                      <span className="text-[11px] font-semibold text-[#8860BB] shrink-0">
                        {item.color_name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 5. FOOTER STRIP #F1E8FF */}
          <div className="bg-[#F1E8FF] px-5 py-3 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#4F1D65] tabular-nums">
              Total makeup + outfit ≈ {formatRupiah(grandTotal)}
            </span>
            <span className="text-[10px] font-semibold text-[#8860BB] whitespace-nowrap">
              Simulasi warna (ilustrasi)
            </span>
          </div>
        </div>
      </div>

      {/* Export & Share actions right below card */}
      <div className="mt-3.5 flex flex-col items-center gap-2">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            disabled={exportBusy}
            onClick={onSaveImage}
            className="min-h-[42px] px-4 py-2 rounded-full bg-white border border-[#D6B0F8] hover:bg-[#F7F1FF] text-[#4F1D65] text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-[#8860BB]" />
            <span>Simpan gambar</span>
          </button>

          <button
            type="button"
            disabled={exportBusy}
            onClick={onShare}
            className="min-h-[42px] px-5 py-2 rounded-full bg-[#4F1D65] hover:bg-[#3F1652] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Bagikan</span>
          </button>

          <button
            type="button"
            onClick={onOpenPreview}
            aria-label="Pratinjau landscape 1200x800"
            className="min-h-[42px] px-3.5 py-2 rounded-full bg-[#F1E8FF] hover:bg-[#E7D8FF] text-[#4F1D65] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#8860BB]" />
            <span>1200×800</span>
          </button>
        </div>

        {shareFeedback && (
          <span className="px-3.5 py-1.5 rounded-full bg-[#4F1D65] text-white text-xs font-semibold shadow-sm">
            {shareFeedback}
          </span>
        )}
      </div>
    </section>
  );
}
