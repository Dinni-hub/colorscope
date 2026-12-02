import React from 'react';
import {
  Download,
  Loader2,
} from 'lucide-react';
import {
  getRecommendedHairDetails,
  SEASON_EXTENDED_DATA,
} from '../data/colorScopeProfiles';
import { getOutfitSets, OutfitDataSource } from '../data/outfitDatabase';
import {
  BudgetTierId,
  FaceAnalysisResult,
  FaceShape,
  MakeupProduct,
  MatchedMakeupProduct,
  OccasionId,
  OutfitItem,
  OutfitSet,
  SeasonName,
  Undertone,
} from '../types';
import { renderColorScopeVerticalPng } from '../utils/exportColorScopeVerticalPng';
import { triggerPngDownload } from '../utils/exportLookBoard';

interface ColorScopeVerticalCardProps {
  photoUrl: string;
  season: SeasonName;
  undertone: Undertone;
  skinToneLabel: string;
  occasion: OccasionId;
  occasionLabel: string;
  budget: BudgetTierId;
  faceAnalysis: FaceAnalysisResult | null;
  allMakeupProducts: MakeupProduct[];
  makeupMatches: MatchedMakeupProduct[];
  outfitSource: OutfitDataSource;
  activeOutfit: OutfitSet | null;
  afterPhotoUrl: string | null;
  afterError: string | null;
  onEditOccasionBudget?: () => void;
}

export function ColorScopeVerticalCard({
  photoUrl,
  season,
  undertone,
  skinToneLabel,
  occasion,
  occasionLabel,
  budget,
  faceAnalysis,
  makeupMatches,
  outfitSource,
  activeOutfit,
  afterPhotoUrl,
  afterError,
  onEditOccasionBudget,
}: ColorScopeVerticalCardProps) {
  const detectedFaceShape: FaceShape = faceAnalysis?.bentuk_wajah.hasil ?? 'Oval';
  const detectedFaceConfidence: number = faceAnalysis?.bentuk_wajah.keyakinan ?? 85;
  const detectedContrast: string = faceAnalysis?.kontras.hasil ?? 'sedang';

  const [outfitTier] = React.useState<'standar' | 'hemat'>(
    budget === 'under_100k' ? 'hemat' : 'standar'
  );

  const [closeupUrls] = React.useState<{
    mata?: string;
    pipi?: string;
    bibir?: string;
  }>({});
  const [flatlayUrls] = React.useState<Record<string, string>>({});

  const [exporting, setExporting] = React.useState(false);
  const [exportToast, setExportToast] = React.useState<string | null>(null);

  // Compute Standar vs Hemat outfit items directly from database for PNG export
  const lipHex = makeupMatches.find((m) => m.sectionKey === 'bibir')?.product.shade_hex;
  const tierOutfitSets = React.useMemo(() => {
    const tierBudgetId: BudgetTierId = outfitTier === 'hemat' ? 'under_100k' : '100_300k';
    return getOutfitSets(outfitSource, season, occasion, tierBudgetId, lipHex);
  }, [outfitSource, season, occasion, outfitTier, lipHex]);

  const cardOutfitItems: OutfitItem[] = React.useMemo(() => {
    if (tierOutfitSets.length > 0) return tierOutfitSets[0].items;
    return activeOutfit?.items ?? [];
  }, [tierOutfitSets, activeOutfit]);

  const seasonExt = SEASON_EXTENDED_DATA[season];
  const fallbackHair = getRecommendedHairDetails(detectedFaceShape, occasion);

  const dataMakeupSteps = React.useMemo(() => {
    const baseProd = makeupMatches.find(
      (m) =>
        m.categoryLabel.toLowerCase().includes('foundation') ||
        m.categoryLabel.toLowerCase().includes('cushion')
    )?.product;
    const powderProd = makeupMatches.find((m) =>
      m.categoryLabel.toLowerCase().includes('powder')
    )?.product;
    const eyeProd = makeupMatches.find((m) => m.sectionKey === 'mata')?.product;
    const blushProd = makeupMatches.find((m) => m.sectionKey === 'pipi')?.product;
    const lipProd = makeupMatches.find((m) => m.sectionKey === 'bibir')?.product;

    return [
      'Aplikasikan pelembap dan primer tipis agar kulit siap menerima makeup.',
      baseProd
        ? `Ratakan ${baseProd.brand} ${baseProd.product_name} shade ${baseProd.shade_name} ke seluruh wajah.`
        : `Ratakan base makeup tipis yang menyatu dengan undertone ${undertone}.`,
      powderProd
        ? `Kunci area T-zone dengan ${powderProd.brand} ${powderProd.product_name} (${powderProd.shade_name}).`
        : 'Set area T-zone menggunakan bedak tabur tipis agar tahan lama.',
      eyeProd
        ? `Bentuk garis mata rapi memakai ${eyeProd.brand} ${eyeProd.product_name} (${eyeProd.shade_name}) dan rapikan alis.`
        : `Sapukan warna mata bernuansa ${season} dan rapikan alis secara natural.`,
      blushProd
        ? `Sapukan ${blushProd.brand} ${blushProd.product_name} shade ${blushProd.shade_name} pada tulang pipi.`
        : `Berikan blush tipis bernuansa ${season} di tulang pipi.`,
      lipProd
        ? `Pulaskan ${lipProd.brand} ${lipProd.product_name} shade ${lipProd.shade_name} sebagai sentuhan akhir.`
        : `Lengkapi dengan lipstik warna ${season}.`,
    ];
  }, [makeupMatches, undertone, season]);

  const handleExportVerticalPng = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const blob = await renderColorScopeVerticalPng({
        photoUrl,
        afterPhotoUrl,
        afterError,
        occasion,
        occasionLabel,
        season,
        undertone,
        faceShape: detectedFaceShape,
        faceConfidence: detectedFaceConfidence,
        contrastLevel: detectedContrast,
        outfitTier,
        hairName: fallbackHair.name,
        hairReason: fallbackHair.reason,
        makeupSteps: dataMakeupSteps,
        analysisText: `Berdasarkan analisis Color Scope, kamu memiliki undertone ${undertone} dengan season ${season} serta bentuk wajah ${detectedFaceShape}. Perpaduan palet ${season} dan gaya untuk acara ${occasionLabel} membantu menonjolkan kesegaran alami wajahmu.`,
        closeupUrls,
        flatlayUrls,
        makeupMatches,
        outfitItems: cardOutfitItems,
        outfitReasons: {},
      });
      triggerPngDownload(blob, 'color-scope-look.png');
      setExportToast('Card vertikal Color Scope berhasil diekspor sebagai PNG!');
    } catch {
      setExportToast('Screenshot layar ini ya');
    } finally {
      setExporting(false);
      setTimeout(() => setExportToast(null), 3200);
    }
  };

  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <section className="w-full mb-6">
      {/* Action Bar above Color Scope Analisis card */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#4F1D65]">
            Color Scope Analisis
          </h1>
          <p className="text-xs sm:text-sm text-[#6B5488]">
            Ringkasan hasil warna, tone kulit, dan palet terbaikmu
          </p>
        </div>

        <button
          type="button"
          disabled={exporting}
          onClick={handleExportVerticalPng}
          className="min-h-[40px] px-4 py-2 rounded-full bg-[#9B30F0] hover:bg-[#8622D6] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60 shrink-0"
        >
          {exporting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" />
          )}
          <span>Ekspor 1 PNG</span>
        </button>
      </div>

      {exportToast && (
        <div className="mb-3 rounded-xl bg-[#2D1645] text-white text-xs font-semibold px-3.5 py-2 text-center">
          {exportToast}
        </div>
      )}

      {/* COLOR SCOPE ANALISIS CARD:
          1. Kiri: Foto User | Kanan: Undertone, Season, Tone Kulit, Bentuk Wajah, Acara yang Dipilih
          2. Palet Terbaik
          3. Warna yang Harus Dihindari */}
      <article className="bg-[#FFFBF9] border-2 border-[#E8D9FB] rounded-[28px] p-3.5 sm:p-6 shadow-md space-y-4 sm:space-y-5">
        {/* A. FOTO KIRI + DETAIL ANALISIS KANAN */}
        <div className="grid grid-cols-[108px_1fr] sm:grid-cols-[164px_1fr] md:grid-cols-[188px_1fr] gap-3 sm:gap-5 items-stretch sm:items-center">
          {/* Kiri: Foto user */}
          <div className="w-full h-full min-h-[168px] sm:h-auto sm:min-h-0 sm:aspect-[3/4] rounded-2xl overflow-hidden bg-neutral-100 border border-[#E8D9FB] shadow-2xs">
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

            <dl className="rounded-2xl bg-white border border-[#EAE0FA] px-2.5 py-0.5 sm:px-4 sm:py-1.5 divide-y divide-[#F3ECFD]">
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
        <section className="rounded-2xl bg-white border border-[#E8D9FB] p-4 sm:p-5 space-y-4">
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
          <div className="pt-3 border-t border-[#E8D9FB]/70">
            <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#B4462A] mb-2">
              Warna yang Harus Dihindari
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
              {seasonExt.avoidColors4.map((sw) => (
                <div
                  key={sw.hex}
                  className="flex items-center gap-2 rounded-xl bg-[#FFF8F6] border border-[#FFD6C8] p-2 sm:p-2.5"
                >
                  <span
                    className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg shrink-0 border border-black/10"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <div className="min-w-0">
                    <div className="text-[10px] sm:text-[11px] font-bold text-[#2D1645] truncate">
                      {sw.name}
                    </div>
                    <div className="text-[9.5px] text-[#7B6596]">{sw.hex}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#E8D9FB]/70 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#4F1D65]">
              Aksesoris yang Cocok:
            </span>
            <span className="text-xs font-semibold text-[#6B5488]">
              {seasonExt.metals}
            </span>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="pt-2 border-t border-[#E8D9FB] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B5488]">
          <span className="font-bold text-[#4F1D65]">Color Scope</span>
          <span>
            {todayFormatted} · Harga dapat berubah
          </span>
        </footer>
      </article>
    </section>
  );
}
