import React from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  Palette,
  Scissors,
  Shirt,
} from 'lucide-react';
import {
  ColorScopeCsvDatabase,
  CsvOutfitOccasion,
  EMPTY_CSV_DATABASE,
  getBestMakeupLookRecommendation,
  getOutfitInspirations,
  getRecommendedClothingColors,
  mapAppOccasionToCsvOccasion,
  SKIN_TONE_META,
} from '../data/colorScopeCsvDatabase';
import { getRecommendedHairDetails } from '../data/colorScopeProfiles';
import { BUDGET_TIERS, formatRupiah, OCCASIONS, SEASON_PROFILES } from '../data/seasons';
import {
  getOutfitSets,
  OutfitDataSource,
  resolveDirectOutfitShopeeUrl,
  resolveOutfitImageUrl,
  toShopeeUniversalLink,
} from '../data/outfitDatabase';
import {
  BudgetTierId,
  FaceAnalysisResult,
  MakeupProduct,
  MatchedMakeupProduct,
  OccasionId,
  OutfitItem,
  OutfitSet,
  ProBillingCycle,
  SeasonName,
  SkinDepth,
  SkinToneId,
} from '../types';
import {
  GradientIconBubble,
  MakeupThumbnail,
  OutfitCategoryIcon,
  OutfitThumbnail,
} from './Icons';
import { ColorScopeVerticalCard } from './ColorScopeVerticalCard';
import { ColorExpertChat, COLORSCOPE_KONSUL_ICON } from './ColorExpertChat';
import { renderVirtualMakeupLook } from '../utils/virtualMakeupRenderer';
import { renderColorScopeVerticalPng } from '../utils/exportColorScopeVerticalPng';
import { triggerPngDownload } from '../utils/exportLookBoard';

interface RecommendationPageProps {
  photoUrl: string;
  hasAnalyzed?: boolean;
  season: SeasonName;
  skinDepth: SkinDepth;
  skinToneId: SkinToneId;
  occasion: OccasionId;
  budget: BudgetTierId;
  faceAnalysis?: FaceAnalysisResult | null;
  csvDb?: ColorScopeCsvDatabase;
  allMakeupProducts?: MakeupProduct[];
  makeupMatches: MatchedMakeupProduct[];
  makeupGridMatches?: MatchedMakeupProduct[];
  outfitSource?: OutfitDataSource;
  outfitSets: OutfitSet[];
  isSubscribed?: boolean;
  onSetSubscribed?: (next: boolean) => void;
  isOwner?: boolean;
  onSetOwner?: (next: boolean) => void;
  proPlan?: ProBillingCycle;
  onChangeProPlan?: (plan: ProBillingCycle) => void;
  hasCustomMakeupCsv: boolean;
  hasCustomOutfitCsv: boolean;
  onLoadMakeupCsv: (csvText: string) => { count: number };
  onLoadOutfitCsv: (csvText: string) => { count: number };
  onResetDatabases: () => void;
  onEditOccasionBudget: () => void;
  onRestart: () => void;
}

export function RecommendationPage({
  photoUrl,
  hasAnalyzed = true,
  season,
  skinDepth,
  skinToneId,
  occasion,
  budget,
  faceAnalysis = null,
  csvDb = EMPTY_CSV_DATABASE,
  makeupMatches,
  makeupGridMatches,
  outfitSource = { mode: 'custom', presetRows: [], customItems: [] },
  outfitSets,
  isSubscribed = false,
  onSetSubscribed,
  isOwner = false,
  onSetOwner,
  proPlan = 'monthly',
  onChangeProPlan,
  onEditOccasionBudget,
  onRestart,
}: RecommendationPageProps) {
  const hasProAccess = isSubscribed || isOwner;
  const [activeTab, setActiveTab] = React.useState<'makeup' | 'outfit'>('makeup');
  const [activeOutfitIdx, setActiveOutfitIdx] = React.useState(0);
  const [selectedMakeupIds, setSelectedMakeupIds] = React.useState<string[]>([]);
  const [selectedOutfitIds, setSelectedOutfitIds] = React.useState<string[]>([]);
  const [chatOpen, setChatOpen] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);
  const [exportToast, setExportToast] = React.useState<string | null>(null);
  const tabPagerRef = React.useRef<HTMLDivElement | null>(null);
  const logoTapCountRef = React.useRef(0);
  const logoTapTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    setSelectedMakeupIds([]);
    setSelectedOutfitIds([]);
  }, [season, occasion, budget]);

  const toggleSelectMakeup = React.useCallback((productId: string) => {
    setSelectedMakeupIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }, []);

  const toggleSelectOutfit = React.useCallback((itemId: string) => {
    setSelectedOutfitIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  }, []);

  const selectTab = React.useCallback((tab: 'makeup' | 'outfit') => {
    setActiveTab(tab);
    const pager = tabPagerRef.current;
    if (pager) {
      const targetLeft = tab === 'makeup' ? 0 : pager.clientWidth;
      pager.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
  }, []);

  const handleTabPagerScroll = React.useCallback(() => {
    const pager = tabPagerRef.current;
    if (!pager) return;
    const width = pager.clientWidth || 1;
    const idx = Math.round(pager.scrollLeft / width);
    const nextTab: 'makeup' | 'outfit' = idx >= 1 ? 'outfit' : 'makeup';
    setActiveTab((prev) => (prev === nextTab ? prev : nextTab));
  }, []);

  // Virtual makeup Before/After simulation (computed once for Gaya Makeup & PNG export)
  const [afterPhotoUrl, setAfterPhotoUrl] = React.useState<string | null>(null);
  const [afterError, setAfterError] = React.useState<string | null>(null);
  const [afterLoading, setAfterLoading] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    if (!photoUrl) {
      setAfterPhotoUrl(null);
      return;
    }
    setAfterLoading(true);
    setAfterError(null);
    renderVirtualMakeupLook({
      photoUrl,
      makeupMatches,
      season,
      landmarks: faceAnalysis?.landmarks,
    })
      .then((rendered) => {
        if (cancelled) return;
        setAfterPhotoUrl(rendered);
        if (!rendered) {
          setAfterError('Simulasi makeup belum dapat dimuat pada foto ini.');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAfterError('Simulasi makeup belum dapat dimuat pada foto ini.');
        }
      })
      .finally(() => {
        if (!cancelled) setAfterLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [photoUrl, makeupMatches, season, faceAnalysis]);

  const handleSecretLogoTap = () => {
    if (!onSetOwner) return;
    logoTapCountRef.current += 1;
    if (logoTapTimerRef.current) {
      window.clearTimeout(logoTapTimerRef.current);
    }
    if (logoTapCountRef.current >= 5) {
      logoTapCountRef.current = 0;
      onSetOwner(!isOwner);
      return;
    }
    logoTapTimerRef.current = window.setTimeout(() => {
      logoTapCountRef.current = 0;
    }, 1500);
  };

  // CSV 9-database UI states
  const [showAllClothingColors, setShowAllClothingColors] = React.useState(false);
  const mappedOccasion = React.useMemo(
    () => mapAppOccasionToCsvOccasion(occasion),
    [occasion]
  );
  const [selectedInspoOccasion, setSelectedInspoOccasion] = React.useState<CsvOutfitOccasion>(
    mappedOccasion.csvOccasion
  );
  const [includeTraditionalLooks, setIncludeTraditionalLooks] = React.useState(false);
  const [showAllOutfitInspo, setShowAllOutfitInspo] = React.useState(false);

  React.useEffect(() => {
    setSelectedInspoOccasion(mappedOccasion.csvOccasion);
    setShowAllOutfitInspo(false);
  }, [mappedOccasion.csvOccasion]);

  const profile = SEASON_PROFILES[season];
  const occasionMeta = OCCASIONS.find((o) => o.id === occasion) ?? OCCASIONS[0];
  const budgetMeta = BUDGET_TIERS.find((b) => b.id === budget) ?? BUDGET_TIERS[0];
  const skinToneMeta = SKIN_TONE_META[skinToneId];

  const recommendedLook = React.useMemo(
    () =>
      getBestMakeupLookRecommendation(
        csvDb,
        skinToneId,
        profile.undertone,
        occasion,
        season
      ),
    [csvDb, skinToneId, profile.undertone, occasion, season]
  );

  const clothingColors = React.useMemo(
    () => getRecommendedClothingColors(csvDb, skinToneId, profile.undertone, season),
    [csvDb, skinToneId, profile.undertone, season]
  );

  const outfitInspirations = React.useMemo(
    () =>
      getOutfitInspirations(
        csvDb,
        selectedInspoOccasion,
        profile.undertone,
        clothingColors.all,
        includeTraditionalLooks,
        season
      ),
    [csvDb, selectedInspoOccasion, profile.undertone, clothingColors.all, includeTraditionalLooks, season]
  );

  // Strictly hide any out-of-stock or broken makeup products
  const displayMakeupProducts = React.useMemo(() => {
    const raw =
      makeupGridMatches && makeupGridMatches.length > 0 ? makeupGridMatches : makeupMatches;
    return raw.filter((m) => m.product.stockStatus === 'tersedia');
  }, [makeupGridMatches, makeupMatches]);

  React.useEffect(() => {
    setActiveOutfitIdx(0);
  }, [occasion, budget, season, outfitSets.length]);

  const scrollToOutfit = (idx: number) => {
    const clamped = Math.max(0, Math.min(outfitSets.length - 1, idx));
    setActiveOutfitIdx(clamped);
  };

  const selectedMakeupItems = React.useMemo(
    () =>
      displayMakeupProducts.filter((m) =>
        selectedMakeupIds.includes(m.product.id)
      ),
    [displayMakeupProducts, selectedMakeupIds]
  );

  const selectedMakeupTotal = React.useMemo(
    () => selectedMakeupItems.reduce((sum, m) => sum + (m.product.price || 0), 0),
    [selectedMakeupItems]
  );

  const activeOutfit = outfitSets[activeOutfitIdx] ?? outfitSets[0] ?? null;
  const activeOutfitItems = React.useMemo(
    () => (activeOutfit?.items ?? []).filter((it) => it.stockStatus === 'tersedia'),
    [activeOutfit]
  );

  const selectedOutfitItems = React.useMemo(() => {
    const byId = new Map<string, OutfitItem>();
    for (const set of outfitSets) {
      for (const it of set.items) {
        if (it.stockStatus === 'tersedia' && selectedOutfitIds.includes(it.id)) {
          byId.set(it.id, it);
        }
      }
    }
    return Array.from(byId.values());
  }, [outfitSets, selectedOutfitIds]);

  const selectedOutfitTotal = React.useMemo(
    () => selectedOutfitItems.reduce((sum, it) => sum + (it.price || 0), 0),
    [selectedOutfitItems]
  );
  const detectedFaceShape = faceAnalysis?.bentuk_wajah.hasil ?? 'Oval';
  const detectedFaceConfidence = faceAnalysis?.bentuk_wajah.keyakinan ?? 85;
  const detectedContrast = faceAnalysis?.kontras.hasil ?? 'sedang';
  const proHairGuide = getRecommendedHairDetails(detectedFaceShape, occasion);

  const handleExportVerticalPng = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const outfitTier: 'standar' | 'hemat' = budget === 'under_100k' ? 'hemat' : 'standar';
      const lipHex = makeupMatches.find((m) => m.sectionKey === 'bibir')?.product.shade_hex;
      const tierOutfitSets = getOutfitSets(
        outfitSource,
        season,
        occasion,
        budget,
        lipHex
      );
      const cardOutfitItems: OutfitItem[] =
        tierOutfitSets.length > 0 ? tierOutfitSets[0].items : activeOutfitItems;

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

      const dataMakeupSteps = [
        'Aplikasikan pelembap dan primer tipis agar kulit siap menerima makeup.',
        baseProd
          ? `Ratakan ${baseProd.brand} ${baseProd.product_name} shade ${baseProd.shade_name} ke seluruh wajah.`
          : `Ratakan base makeup tipis yang menyatu dengan undertone ${profile.undertone}.`,
        powderProd
          ? `Kunci area T-zone dengan ${powderProd.brand} ${powderProd.product_name} (${powderProd.shade_name}).`
          : 'Set area T-zone menggunakan bedak tabur tipis agar tahan lama.',
        eyeProd
          ? `Bentuk garis mata rapi memakai ${eyeProd.brand} ${eyeProd.product_name} (${eyeProd.shade_name}) dan rapikan alis.`
          : `Sapukan warna mata bernuansa ${profile.name} dan rapikan alis secara natural.`,
        blushProd
          ? `Sapukan ${blushProd.brand} ${blushProd.product_name} shade ${blushProd.shade_name} pada tulang pipi.`
          : `Berikan blush tipis bernuansa ${profile.name} di tulang pipi.`,
        lipProd
          ? `Pulaskan ${lipProd.brand} ${lipProd.product_name} shade ${lipProd.shade_name} sebagai sentuhan akhir.`
          : `Lengkapi dengan lipstik warna ${profile.name}.`,
      ];

      const blob = await renderColorScopeVerticalPng({
        photoUrl,
        afterPhotoUrl,
        afterError,
        occasion,
        occasionLabel: occasionMeta.label,
        season: profile.name,
        undertone: profile.undertone,
        faceShape: detectedFaceShape,
        faceConfidence: detectedFaceConfidence,
        contrastLevel: detectedContrast,
        outfitTier,
        hairName: proHairGuide.name,
        hairReason: proHairGuide.reason,
        makeupSteps: dataMakeupSteps,
        analysisText: `Berdasarkan analisis Color Scope, kamu memiliki undertone ${profile.undertone} dengan season ${profile.name} serta bentuk wajah ${detectedFaceShape}. Perpaduan palet ${profile.name} dan gaya untuk acara ${occasionMeta.label} membantu menonjolkan kesegaran alami wajahmu.`,
        closeupUrls: {},
        flatlayUrls: {},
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

  const getOutfitCategoryLabel = (cat: OutfitItem['category']) => {
    switch (cat) {
      case 'atasan':
        return 'Atasan';
      case 'bawahan':
        return 'Bawahan';
      case 'dress':
        return 'Dress';
      case 'sepatu_sandal':
        return 'Sepatu/Sandal';
      case 'tas':
        return 'Tas';
    }
  };

  return (
    <div className="max-w-xl md:max-w-4xl lg:max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-8">
      {/* Top Bar: < on left, logo center, Mulai Konsul + > on right */}
      <div className="flex items-center justify-between gap-2 sm:gap-4 mb-5">
        <button
          type="button"
          onClick={onEditOccasionBudget}
          aria-label="Kembali"
          className="min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <img
          src="/assets/aistudio/logo_wordmark_asli_7e9b94f4.png"
          alt="ColorScope"
          onClick={handleSecretLogoTap}
          className="h-6 sm:h-8 w-auto object-contain select-none min-w-0"
        />

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            aria-label="Mulai Konsul bersama ahli analisis warna"
            className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#FFFBF9] hover:bg-[#FAF5FF] border-2 border-[#B455F7] shadow-xs pl-1 pr-2.5 sm:pr-3.5 py-1 transition-transform active:scale-95 cursor-pointer shrink-0"
          >
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-[#F3E8FF] to-[#FFE2D9] border border-[#E8D9FB] flex items-center justify-center overflow-hidden shrink-0">
              <img
                src={COLORSCOPE_KONSUL_ICON}
                alt="ColorScope"
                className="w-full h-full object-contain"
              />
            </span>
            <span className="text-[11px] sm:text-xs font-bold text-[#351856] whitespace-nowrap">
              Mulai Konsul
            </span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            aria-label="Kembali ke awal"
            title="Kembali ke halaman awal"
            className="min-w-[38px] min-h-[38px] sm:min-w-[44px] sm:min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* COLOR SCOPE ANALISIS (Foto Kiri + Hasil Kanan + Palet Terbaik + Warna Dihindari) */}
      <ColorScopeVerticalCard
        photoUrl={photoUrl}
        season={profile.name}
        undertone={profile.undertone}
        skinToneLabel={skinToneMeta.label}
        occasionLabel={occasionMeta.label}
        faceAnalysis={faceAnalysis}
        onEditOccasionBudget={onEditOccasionBudget}
      />

      {/* PLAN STATUS STRIP (Free vs Berlangganan — Owner tidak digabung di sini) */}
      <div className="mb-4 rounded-2xl bg-[#FFFBF9] border border-[#E8D9FB] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#2D1645]">
          {hasProAccess ? (
            <>
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#9B30F0] to-[#EC4899] text-white inline-flex items-center justify-center shrink-0">
                <Crown className="w-3.5 h-3.5" />
              </span>
              <span>
                {isOwner
                  ? 'Mode Owner Aktif · Akses Penuh'
                  : `Langganan Aktif (${proPlan === 'yearly' ? 'Rp240.000/tahun' : 'Rp20.000/bulan'}) · Semua Fitur Pro Terbuka`}
              </span>
            </>
          ) : (
            <>
              <span className="w-6 h-6 rounded-full bg-[#F3E8FF] text-[#9B30F0] inline-flex items-center justify-center shrink-0">
                <Lock className="w-3.5 h-3.5" />
              </span>
              <span>Paket Gratis · Tone Kulit &amp; Rekomendasi Makeup</span>
            </>
          )}
        </div>

        {!isOwner && onSetSubscribed && (
          isSubscribed ? (
            <button
              type="button"
              onClick={() => onSetSubscribed(false)}
              className="text-[11px] font-semibold text-[#7B6596] hover:text-[#4A2574] underline cursor-pointer"
            >
              Ubah ke Gratis
            </button>
          ) : (
              <button
                type="button"
                onClick={() => {
                  onSetSubscribed(true);
                  selectTab('outfit');
                }}
                className="min-h-[32px] px-3.5 py-1 rounded-full bg-[#9B30F0] hover:bg-[#8622D6] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Crown className="w-3 h-3" />
                <span>Berlangganan</span>
              </button>
          )
        )}
      </div>

      {/* TABS WITH MASCOT ICONS: Rekomendasi Makeup (kiri) & Outfit & Gaya Rambut Pro (kanan) */}
      <div
        role="tablist"
        aria-label="Kategori rekomendasi"
        className="grid grid-cols-2 gap-3 mb-2.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'makeup'}
          onClick={() => selectTab('makeup')}
          className={`rounded-3xl p-3 sm:p-4 text-left flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3 border transition-all cursor-pointer ${
            activeTab === 'makeup'
              ? 'bg-gradient-to-r from-[#F7EEFF] to-[#FFF2EC] border-[#9B30F0] ring-2 ring-[#9B30F0]/20 shadow-sm'
              : 'bg-[#FFFBF9] border-[#E8D9FB] opacity-80 hover:opacity-100 hover:bg-[#FAF5FF]'
          }`}
        >
          <img
            src="/assets/aistudio/card_makeup_ca8160da.png"
            alt="Ikon rekomendasi makeup"
            className="w-14 h-14 sm:w-16 sm:h-16 object-contain shrink-0"
          />
          <div className="min-w-0 text-center sm:text-left">
            <span className="block font-display text-sm sm:text-base font-bold text-[#2D1645] leading-snug">
              Rekomendasi Makeup
            </span>
            <span className="block text-[11px] sm:text-xs text-[#5E4878] mt-0.5 leading-snug">
              Gratis · {profile.name}
            </span>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'outfit'}
          onClick={() => selectTab('outfit')}
          className={`relative rounded-3xl p-3 sm:p-4 text-left flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3 border transition-all cursor-pointer ${
            activeTab === 'outfit'
              ? 'bg-gradient-to-r from-[#FFF1EB] to-[#F7EEFF] border-[#9B30F0] ring-2 ring-[#9B30F0]/20 shadow-sm'
              : 'bg-[#FFFBF9] border-[#E8D9FB] opacity-85 hover:opacity-100 hover:bg-[#FAF5FF]'
          }`}
        >
          {!hasProAccess && (
            <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-[#4F1D65] text-white text-[10px] font-bold inline-flex items-center gap-1 shadow-2xs">
              <Lock className="w-2.5 h-2.5" />
              <span>Pro</span>
            </span>
          )}
          <img
            src="/assets/aistudio/card_outfit_d0d26f7a.png"
            alt="Ikon rekomendasi outfit"
            className={`w-14 h-14 sm:w-16 sm:h-16 object-contain shrink-0 ${
              !hasProAccess ? 'grayscale-[25%]' : ''
            }`}
          />
          <div className="min-w-0 text-center sm:text-left">
            <span className="block font-display text-sm sm:text-base font-bold text-[#2D1645] leading-snug">
              Outfit & Gaya Rambut
            </span>
            <span className="block text-[11px] sm:text-xs text-[#5E4878] mt-0.5 leading-snug">
              {hasProAccess
                ? `${profile.name} · ${occasionMeta.label}`
                : 'Khusus Berlangganan'}
            </span>
          </div>
        </button>
      </div>

      {/* Minimal icon-only < and > tab switcher */}
      <div className="flex items-center justify-center gap-2.5 mb-4">
        <button
          type="button"
          onClick={() => (activeTab === 'outfit' ? selectTab('makeup') : onEditOccasionBudget())}
          aria-label="Sebelumnya"
          className="w-8 h-8 rounded-full bg-white/85 hover:bg-white border border-[#D4B8F8] text-[#4A2574] inline-flex items-center justify-center shadow-2xs transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => selectTab('outfit')}
          disabled={activeTab === 'outfit'}
          aria-label="Berikutnya"
          className="w-8 h-8 rounded-full bg-white/85 hover:bg-white border border-[#D4B8F8] text-[#4A2574] disabled:opacity-35 inline-flex items-center justify-center shadow-2xs transition cursor-pointer disabled:cursor-default"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* HORIZONTAL SWIPEABLE TAB PAGER */}
      <div
        ref={tabPagerRef}
        onScroll={handleTabPagerScroll}
        data-horizontal-scroll="true"
        className="flex items-start overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar -mx-1 px-1"
      >
      {/* SLIDE 1: MAKEUP TAB */}
      <section
        className={`w-full shrink-0 snap-start pr-1 space-y-7 ${
          activeTab === 'makeup' ? 'mb-2' : 'max-h-[420px] overflow-hidden'
        }`}
      >
          {/* 1. GAYA MAKEUP PILIHAN UNTUKMU + FOTO BEFORE/AFTER */}
          <div className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-3xl p-4 sm:p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9B30F0]">
                Gaya Makeup Pilihan Untukmu
              </span>
              {recommendedLook && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#F3E8FF] text-[#4F1D65] text-[10px] font-bold">
                  {recommendedLook.style} Look
                </span>
              )}
            </div>

            <div className="lg:grid lg:grid-cols-[1fr_1fr] lg:gap-6 lg:items-start">
              {/* Foto Before & After Makeup */}
              <div className="grid grid-cols-2 gap-3 my-3 lg:my-0">
                <div>
                  <p className="text-xs font-bold text-[#4F1D65] mb-1.5">Sebelum</p>
                  <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-neutral-100 border border-[#E8D9FB]">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt="Foto sebelum makeup"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-3 text-center">
                        <span className="text-xs font-semibold text-neutral-500">
                          Foto belum tersedia
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <p className="text-xs font-bold text-[#4F1D65]">Sesudah</p>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F3E8FF] text-[#7D21C9]">
                      Simulasi Makeup
                    </span>
                  </div>
                  {afterLoading ? (
                    <div className="aspect-[3/4] rounded-2xl bg-[#FAF5FF] border border-[#E8D9FB] p-3 flex flex-col items-center justify-center text-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin text-[#9B30F0]" />
                      <span className="text-[11px] font-medium text-[#5E4878]">
                        Menerapkan warna makeup...
                      </span>
                    </div>
                  ) : afterPhotoUrl ? (
                    <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-neutral-100 border-2 border-[#9B30F0]">
                      <img
                        src={afterPhotoUrl}
                        alt="Foto sesudah simulasi makeup Color Scope"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-[3/4] rounded-2xl bg-neutral-100 border border-neutral-300 p-3 flex flex-col items-center justify-center text-center gap-2">
                      <p className="text-[11px] font-semibold text-neutral-600 leading-snug">
                        {afterError || 'Foto wajah belum tersedia.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Detail Analisis Look dari Color Scope */}
              <div className="min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#2D1645] mb-1">
                  {recommendedLook
                    ? `${recommendedLook.style} Look · ${recommendedLook.namaLook}`
                    : `Simulasi Makeup ${profile.name}`}
                </h2>
                <p className="text-xs sm:text-sm text-[#5E4878] mb-3.5 leading-relaxed">
                  {recommendedLook
                    ? `Dipilih oleh Color Scope sesuai tone ${skinToneMeta.guidanceLabel.toLowerCase()}, undertone ${profile.undertone}, serta acara ${occasionMeta.label.toLowerCase()}.`
                    : `Simulasi penerapan warna makeup ${profile.name} pada fotomu.`}
                </p>

                {recommendedLook && (
                  <>
                    <p className="text-xs text-[#5E4878] mb-3 leading-relaxed">
                      <strong className="text-[#2D1645]">Vibe:</strong> {recommendedLook.vibe} ·{' '}
                      <strong className="text-[#2D1645]">Cocok untuk:</strong> {recommendedLook.cocokUntuk}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2 text-xs text-[#4A2574] bg-white border border-[#E8D9FB]/80 rounded-2xl p-3.5">
                      <div>
                        <span className="font-bold text-[#2D1645]">Base:</span> {recommendedLook.base}
                      </div>
                      <div>
                        <span className="font-bold text-[#2D1645]">Mata:</span> {recommendedLook.mata}
                      </div>
                      <div>
                        <span className="font-bold text-[#2D1645]">Alis &amp; Bulu Mata:</span>{' '}
                        {recommendedLook.alisBuluMata}
                      </div>
                      <div>
                        <span className="font-bold text-[#2D1645]">Pipi:</span> {recommendedLook.pipi}
                      </div>
                      <div>
                        <span className="font-bold text-[#2D1645]">Bibir:</span> {recommendedLook.bibir}
                      </div>
                    </div>

                    {recommendedLook.needsTanAdaptation && recommendedLook.adaptasiSawoMatang && (
                      <div className="rounded-xl bg-[#FFF4EB] border border-[#F6CFAF] p-3 mt-3 text-xs text-[#6B3A1E]">
                        <p className="font-bold mb-0.5">
                          Penyesuaian untuk Kulit {skinToneMeta.guidanceLabel}:
                        </p>
                        <p className="leading-relaxed">{recommendedLook.adaptasiSawoMatang}</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Ekspor 1 PNG at bottom of Gaya Makeup Pilihan Untukmu card */}
            <div className="mt-4 pt-4 border-t border-[#E8D9FB]/80 flex flex-col items-center gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={handleExportVerticalPng}
                className="min-h-[42px] px-5 py-2.5 rounded-full bg-[#9B30F0] hover:bg-[#8622D6] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60 transition-colors"
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>Ekspor 1 PNG</span>
              </button>
              {exportToast && (
                <div className="w-full rounded-xl bg-[#2D1645] text-white text-xs font-semibold px-3.5 py-2 text-center">
                  {exportToast}
                </div>
              )}
            </div>
          </div>

          {/* 2. REKOMENDASI PRODUK MAKEUP (2 mobile, 4 tablet, 6 laptop) */}
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#2D1645]">
                Rekomendasi Produk Makeup
              </h2>
              <span className="text-[11px] font-medium text-[#543778]">
                Pilih produk untuk hitung estimasi belanja
              </span>
            </div>

            {displayMakeupProducts.length === 0 ? (
              <div className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-2xl p-6 text-center text-sm text-[#5E4878]">
                Belum ada produk makeup yang cocok di database saat ini.
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
                {displayMakeupProducts.map(({ product, categoryLabel, overBudget }) => {
                  const directHref = product.productUrl || '';
                  const targetHref = directHref || product.searchFallbackUrl || product.shopee_url;
                  const isSelected = selectedMakeupIds.includes(product.id);
                  return (
                    <article
                      key={product.id}
                      className={`bg-[#FFFBF9] rounded-2xl p-2.5 sm:p-3 flex flex-col shadow-2xs transition-all border ${
                        isSelected
                          ? 'border-[#9B30F0] ring-2 ring-[#9B30F0]/20'
                          : 'border-[#E8D9FB] hover:border-[#C9A2FF]'
                      }`}
                    >
                      <div className="relative mb-2">
                        <MakeupThumbnail
                          variant="card"
                          imageUrl={product.image_url}
                          category={product.category}
                          shadeHex={product.shade_hex}
                          alt={`${product.brand} ${product.product_name} ${product.shade_name}`}
                        />
                        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-white/95 border border-[#E8D9FB] text-[10px] font-bold text-[#7D21C9] shadow-2xs">
                          {categoryLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleSelectMakeup(product.id)}
                          aria-pressed={isSelected}
                          aria-label={isSelected ? `Batalkan pilih ${product.product_name}` : `Pilih ${product.product_name}`}
                          className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full border flex items-center justify-center transition cursor-pointer shadow-2xs ${
                            isSelected
                              ? 'bg-[#9B30F0] border-[#9B30F0] text-white'
                              : 'bg-white/95 border-[#D6B8FA] text-transparent hover:border-[#9B30F0]'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        {overBudget && (
                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-[#FFF0EA]/95 text-[#B4462A] border border-[#FFD6C8] text-[9px] font-semibold">
                            Di atas budget
                          </span>
                        )}
                      </div>

                      <div className="flex-1 flex flex-col min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#9B30F0] truncate">
                          {product.brand}
                        </span>
                        <h4 className="font-semibold text-xs sm:text-[13px] text-[#2D1645] leading-snug mt-0.5 line-clamp-2 min-h-[2rem]">
                          {product.product_name}
                        </h4>

                        <div className="flex items-center gap-1.5 mt-1.5">
                          <span
                            className="w-3 h-3 rounded-full border border-white ring-1 ring-[#D9C7F5] shrink-0"
                            style={{ backgroundColor: product.shade_hex }}
                          />
                          <span className="text-[11px] font-medium text-[#4A2574] truncate">
                            {product.shade_name}
                          </span>
                        </div>

                        {product.feature && (
                          <p className="text-[10px] sm:text-[11px] text-[#6B5486] leading-snug mt-1.5 line-clamp-2">
                            {product.feature}
                          </p>
                        )}

                        <div className="mt-auto pt-2.5 border-t border-[#E8D9FB]/60 space-y-2">
                          <div className="flex items-center justify-between gap-1">
                            <div>
                              <span className="block font-bold text-xs sm:text-sm text-[#2D1645] tabular-nums">
                                {formatRupiah(product.price)}
                              </span>
                              {product.lastChecked && (
                                <span className="block text-[9px] text-[#8E77A8]">
                                  Harga per {product.lastChecked}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleSelectMakeup(product.id)}
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border transition cursor-pointer shrink-0 ${
                                isSelected
                                  ? 'bg-[#F3E8FF] border-[#9B30F0] text-[#7D21C9]'
                                  : 'bg-white border-[#E4D2FA] text-[#6B5486] hover:border-[#9B30F0]'
                              }`}
                            >
                              {isSelected ? 'Dipilih' : '+ Pilih'}
                            </button>
                          </div>

                          <a
                            href={toShopeeUniversalLink(targetHref)}
                            target="colorscope_shopee"
                            className="w-full min-h-[34px] px-2.5 py-1.5 rounded-xl bg-[#9B30F0] hover:bg-[#8622D6] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                          >
                            <span>Beli di Shopee</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Estimated total ONLY appears when user selects makeup products to buy */}
            {selectedMakeupItems.length > 0 && (
              <div className="mt-5 bg-[#FFFBF9] border-2 border-[#9B30F0]/50 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                <div>
                  <span className="block text-sm font-semibold text-[#2D1645]">
                    Estimasi total makeup pilihan ({selectedMakeupItems.length} produk)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedMakeupIds([])}
                    className="text-[11px] font-semibold text-[#7D21C9] hover:underline mt-0.5 cursor-pointer"
                  >
                    Hapus pilihan
                  </button>
                </div>
                <span className="font-display text-lg font-bold text-[#2D1645] tabular-nums">
                  {formatRupiah(selectedMakeupTotal)}
                </span>
              </div>
            )}

            <p className="text-[11px] text-[#543778] text-center mt-3">
              Klik &ldquo;Beli di Shopee&rdquo; untuk langsung membuka halaman produk di aplikasi atau web Shopee.
            </p>
          </div>
      </section>

      {/* SLIDE 2: OUTFIT & GAYA RAMBUT TAB (Locked for Free, Unlocked for Subscribers & Owner) */}
      <section
        className={`w-full shrink-0 snap-start pl-1 ${
          activeTab === 'outfit' ? 'mb-2' : 'max-h-[420px] overflow-hidden'
        }`}
      >
          {!hasProAccess ? (
            <div className="bg-gradient-to-br from-[#FFFBF9] via-[#FAF5FF] to-[#FFF2EC] border-2 border-[#D6B0F8] rounded-3xl p-5 sm:p-6 shadow-sm text-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#9B30F0] to-[#EC4899] text-white flex items-center justify-center mx-auto mb-3 shadow-md shadow-[#9B30F0]/25">
                <Crown className="w-7 h-7" />
              </div>

              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F3E8FF] border border-[#D6B0F8] text-[11px] font-bold text-[#4F1D65] mb-2">
                <Lock className="w-3 h-3 text-[#9B30F0]" />
                <span>Fitur Berlangganan Color Scope Pro</span>
              </span>

              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#2D1645] mb-2">
                Buka Rekomendasi Outfit & Gaya Rambut
              </h2>
              <p className="text-xs sm:text-sm text-[#5E4878] max-w-md mx-auto leading-relaxed mb-5">
                Pada paket gratis kamu mendapatkan analisis tone kulit, simulasi wajah makeup, serta rekomendasi produk makeup saja. Berlangganan Pro untuk membuka rekomendasi outfit lengkap dan gaya rambut sesuai bentuk wajahmu.
              </p>

              <div className="bg-white border border-[#E8D9FB] rounded-2xl p-4 text-left max-w-md mx-auto mb-5 space-y-2.5">
                <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#2D1645]">
                  <span className="w-5 h-5 rounded-full bg-[#F3E8FF] text-[#9B30F0] inline-flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <span>Rekomendasi gaya rambut terbaik sesuai bentuk wajah {detectedFaceShape} & acara {occasionMeta.label}</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#2D1645]">
                  <span className="w-5 h-5 rounded-full bg-[#F3E8FF] text-[#9B30F0] inline-flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <span>3 set rekomendasi outfit (Atasan, Bawahan/Dress, Sepatu, Tas) sesuai season {profile.name}</span>
                </div>
                <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#2D1645]">
                  <span className="w-5 h-5 rounded-full bg-[#F3E8FF] text-[#9B30F0] inline-flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <span>Tautan produk outfit siap belanja sesuai budget {budgetMeta.label}</span>
                </div>
              </div>

              {/* Pilihan Paket Bulanan (Rp20.000/bulan) & Tahunan (Rp240.000/tahun) */}
              <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto mb-4 text-left">
                <button
                  type="button"
                  onClick={() => onChangeProPlan?.('monthly')}
                  className={`rounded-2xl p-3 border-2 transition-all cursor-pointer ${
                    proPlan === 'monthly'
                      ? 'bg-white border-[#9B30F0] shadow-xs'
                      : 'bg-white/75 border-[#E8D9FB] hover:border-[#C9A2FF]'
                  }`}
                >
                  <span className="block text-[11px] font-bold text-[#9B30F0] uppercase tracking-wide">
                    Bulanan
                  </span>
                  <span className="block font-display text-base sm:text-lg font-bold text-[#2D1645] mt-0.5 tabular-nums">
                    Rp20.000
                  </span>
                  <span className="block text-[11px] text-[#5E4878]">per bulan</span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeProPlan?.('yearly')}
                  className={`rounded-2xl p-3 border-2 transition-all cursor-pointer ${
                    proPlan === 'yearly'
                      ? 'bg-white border-[#9B30F0] shadow-xs'
                      : 'bg-white/75 border-[#E8D9FB] hover:border-[#C9A2FF]'
                  }`}
                >
                  <span className="block text-[11px] font-bold text-[#9B30F0] uppercase tracking-wide">
                    Tahunan
                  </span>
                  <span className="block font-display text-base sm:text-lg font-bold text-[#2D1645] mt-0.5 tabular-nums">
                    Rp240.000
                  </span>
                  <span className="block text-[11px] text-[#5E4878]">per tahun</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onSetSubscribed?.(true)}
                className="w-full max-w-sm min-h-[48px] py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#9B30F0] to-[#C026D3] hover:opacity-95 active:scale-[0.99] text-white font-semibold text-sm sm:text-base shadow-md shadow-[#9B30F0]/25 transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Crown className="w-4 h-4" />
                <span>Berlangganan</span>
              </button>

              <p className="text-[11px] text-[#7B6596] mt-3">
                Pengguna gratis tetap dapat mengakses hasil tone kulit dan seluruh rekomendasi produk makeup.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Pro Hairstyle Recommendation Card with Visual Reference */}
              <div className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-start gap-4">
                <div className="w-28 sm:w-32 aspect-[3/4] rounded-2xl overflow-hidden border border-[#E8D9FB] bg-[#F7F1FF] shrink-0 shadow-2xs self-center sm:self-start">
                  <img
                    src={proHairGuide.imageUrl}
                    alt={`Referensi gaya rambut ${proHairGuide.name}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <GradientIconBubble size="sm">
                      <Scissors className="w-4 h-4" />
                    </GradientIconBubble>
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#9B30F0]">
                      Rekomendasi Gaya Rambut · Wajah {detectedFaceShape}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#F3E8FF] text-[#4F1D65] text-[10px] font-bold">
                      Pro
                    </span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#2D1645] mt-2">
                    {proHairGuide.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5E4878] leading-relaxed mt-1.5">
                    {proHairGuide.reason}
                  </p>
                </div>
              </div>

              {/* PRO: WARNA PAKAIAN TERBAIK (color_scope_outfit_warna.csv) */}
              {csvDb.loaded && clothingColors.all.length > 0 && (
                <div className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-3xl p-4 sm:p-5 shadow-2xs">
                  <div className="flex items-center gap-2 mb-1">
                    <Palette className="w-4 h-4 text-[#9B30F0]" />
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#9B30F0]">
                      Panduan Warna Pakaian · {skinToneMeta.shortLabel} &amp; {profile.undertone}
                    </span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#2D1645] mb-1">
                    Warna Pakaian yang Disarankan
                  </h3>
                  <p className="text-xs text-[#5E4878] mb-3.5">
                    Diambil dari perpaduan tone kulit dan undertone {profile.undertone}. Warna yang cocok di keduanya diprioritaskan paling atas.
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                    {(showAllClothingColors ? clothingColors.all : clothingColors.primary).map(
                      (col) => (
                        <div
                          key={`${col.warna}-${col.hex}`}
                          className="bg-white border border-[#E8D9FB] rounded-2xl p-2.5 flex flex-col justify-between gap-2"
                        >
                          <div className="flex items-start gap-2.5">
                            <span
                              className="w-8 h-8 rounded-xl border border-white ring-1 ring-[#D9C7F5] shrink-0 mt-0.5"
                              style={{ backgroundColor: col.hex }}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#2D1645] leading-tight">
                                {col.warna}
                              </p>
                              <p className="text-[10px] text-[#7B6596] font-mono mt-0.5">
                                {col.hex}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    )}
                  </div>

                  {clothingColors.all.length > 6 && (
                    <button
                      type="button"
                      onClick={() => setShowAllClothingColors((v) => !v)}
                      className="mt-3 w-full min-h-[38px] py-1.5 px-3 rounded-xl bg-white border border-[#E8D9FB] hover:bg-[#F5EDFF] text-xs font-semibold text-[#4A2574] cursor-pointer"
                    >
                      {showAllClothingColors
                        ? 'Tampilkan 6 warna utama saja'
                        : `Lihat semua ${clothingColors.all.length} warna pakaian`}
                    </button>
                  )}
                </div>
              )}

              {outfitSets.length === 0 ? (
                <div className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-2xl p-6 text-center text-sm text-[#5E4878]">
                  Belum ada set outfit yang cocok di CSV untuk kombinasi ini.
                </div>
              ) : (
            <>
              {/* Outfit Header: Outfit 1/2/3 */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {outfitSets.map((set, idx) => (
                    <button
                      key={set.id}
                      type="button"
                      onClick={() => scrollToOutfit(idx)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                        activeOutfitIdx === idx
                          ? 'bg-[#9B30F0] text-white border-[#9B30F0] shadow-xs'
                          : 'bg-[#FFFBF9] text-[#4A2574] border-[#E8D9FB] hover:bg-[#F5EDFF]'
                      }`}
                    >
                      {set.setLabel}
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Outfit Set (directly switches when Outfit 1 / 2 / 3 is tapped) */}
              {activeOutfit && activeOutfitItems.length > 0 && (
                <div key={activeOutfit.id} className="w-full space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                    <div>
                      <span className="text-xs font-semibold text-[#9B30F0]">
                        {activeOutfit.setLabel} · {occasionMeta.label} · {budgetMeta.label}
                      </span>
                      <h3 className="font-display text-base font-bold text-[#2D1645]">
                        {activeOutfit.title}
                      </h3>
                    </div>
                    <span className="text-[11px] font-medium text-[#543778]">
                      Pilih produk untuk hitung estimasi belanja
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
                    {activeOutfitItems.map((item) => {
                      const itemHref = toShopeeUniversalLink(
                        item.productUrl || item.searchFallbackUrl || item.shopee_url
                      );
                      const isSelected = selectedOutfitIds.includes(item.id);
                      return (
                        <article
                          key={item.id}
                          className={`bg-[#FFFBF9] rounded-2xl p-2.5 sm:p-3 flex flex-col shadow-2xs transition-all border ${
                            isSelected
                              ? 'border-[#9B30F0] ring-2 ring-[#9B30F0]/20'
                              : 'border-[#E8D9FB] hover:border-[#C9A2FF]'
                          }`}
                        >
                          <div className="relative mb-2">
                            <OutfitThumbnail
                              variant="card"
                              imageUrl={item.image_url}
                              category={item.category}
                              colorHex={item.color_hex}
                              alt={item.name}
                            />
                            <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-white/95 border border-[#E8D9FB] text-[10px] font-bold text-[#7D21C9] shadow-2xs inline-flex items-center gap-1">
                              <OutfitCategoryIcon
                                category={item.category}
                                className="w-3 h-3"
                              />
                              <span>{getOutfitCategoryLabel(item.category)}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleSelectOutfit(item.id)}
                              aria-pressed={isSelected}
                              aria-label={isSelected ? `Batalkan pilih ${item.name}` : `Pilih ${item.name}`}
                              className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full border flex items-center justify-center transition cursor-pointer shadow-2xs ${
                                isSelected
                                  ? 'bg-[#9B30F0] border-[#9B30F0] text-white'
                                  : 'bg-white/95 border-[#D6B8FA] text-transparent hover:border-[#9B30F0]'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            {item.overBudget && (
                              <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-[#FFF0EA]/95 text-[#B4462A] border border-[#FFD6C8] text-[9px] font-semibold">
                                Di atas budget
                              </span>
                            )}
                          </div>

                          <div className="flex-1 flex flex-col min-w-0">
                            {item.brand && (
                              <span className="text-[10px] font-bold uppercase tracking-wide text-[#9B30F0] truncate">
                                {item.brand}
                              </span>
                            )}
                            <h4 className="font-semibold text-xs sm:text-[13px] text-[#2D1645] leading-snug mt-0.5 line-clamp-2 min-h-[2rem]">
                              {item.name}
                            </h4>

                            <div className="mt-auto pt-2.5 border-t border-[#E8D9FB]/60 space-y-2">
                              <div className="flex items-center justify-between gap-1">
                                <div>
                                  <span className="block font-bold text-xs sm:text-sm text-[#2D1645] tabular-nums">
                                    {formatRupiah(item.price)}
                                  </span>
                                  {item.lastChecked && (
                                    <span className="block text-[9px] text-[#8E77A8]">
                                      Harga per {item.lastChecked}
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => toggleSelectOutfit(item.id)}
                                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border transition cursor-pointer shrink-0 ${
                                    isSelected
                                      ? 'bg-[#F3E8FF] border-[#9B30F0] text-[#7D21C9]'
                                      : 'bg-white border-[#E4D2FA] text-[#6B5486] hover:border-[#9B30F0]'
                                  }`}
                                >
                                  {isSelected ? 'Dipilih' : '+ Pilih'}
                                </button>
                              </div>

                              <a
                                href={itemHref}
                                target="colorscope_shopee"
                                className="w-full min-h-[34px] px-2.5 py-1.5 rounded-xl bg-[#9B30F0] hover:bg-[#8622D6] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                              >
                                <span>Beli di Shopee</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {/* Estimated total ONLY appears when user selects outfit items to buy */}
                  {selectedOutfitItems.length > 0 && (
                    <div className="mt-5 bg-[#FFFBF9] border-2 border-[#9B30F0]/50 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                      <div>
                        <span className="block text-sm font-semibold text-[#2D1645]">
                          Estimasi total outfit pilihan ({selectedOutfitItems.length} produk)
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedOutfitIds([])}
                          className="text-[11px] font-semibold text-[#7D21C9] hover:underline mt-0.5 cursor-pointer"
                        >
                          Hapus pilihan
                        </button>
                      </div>
                      <span className="font-display text-lg font-bold text-[#2D1645] tabular-nums">
                        {formatRupiah(selectedOutfitTotal)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <p className="text-[11px] text-[#7B6596] text-center mt-4">
                Beberapa tautan adalah tautan afiliasi
              </p>
            </>
              )}

              {/* PRO: INSPIRASI LOOK OUTFIT (colorscope_outfit_inspirasi.csv) */}
              {csvDb.loaded && csvDb.outfitInspirations.length > 0 && (
                <div className="pt-4 border-t border-[#E8D9FB]">
                  <div className="flex items-center gap-2 mb-1">
                    <Shirt className="w-4 h-4 text-[#9B30F0]" />
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9B30F0]">
                      Inspirasi Look Outfit
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#2D1645]">
                    36 Mix &amp; Match Look per Acara
                  </h3>
                  {!mappedOccasion.isExactMatch && (
                    <p className="text-xs text-[#7B6596] mt-0.5">
                      Untuk acara {occasionMeta.label}, menampilkan padanan acara {selectedInspoOccasion} atau pilih kategori acara di bawah:
                    </p>
                  )}

                  {/* Occasion tabs for 5 CSV occasions */}
                  <div className="flex flex-wrap gap-1.5 my-3">
                    {(['Daily', 'Ngampus', 'Party', 'Wedding', 'Professional'] as CsvOutfitOccasion[]).map(
                      (occ) => {
                        const active = selectedInspoOccasion === occ;
                        return (
                          <button
                            key={occ}
                            type="button"
                            onClick={() => {
                              setSelectedInspoOccasion(occ);
                              setShowAllOutfitInspo(false);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#9B30F0] text-white border-[#9B30F0]'
                                : 'bg-[#FFFBF9] text-[#4A2574] border-[#E8D9FB] hover:bg-[#F5EDFF]'
                            }`}
                          >
                            {occ}
                          </button>
                        );
                      }
                    )}
                  </div>

                  {selectedInspoOccasion === 'Party' && (
                    <label className="inline-flex items-center gap-2 text-xs text-[#5E4878] mb-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeTraditionalLooks}
                        onChange={(e) => setIncludeTraditionalLooks(e.target.checked)}
                        className="rounded border-[#C9A2FF] text-[#9B30F0] focus:ring-[#9B30F0]"
                      />
                      <span>Tampilkan juga gaya tradisional India (Saree / Sharara)</span>
                    </label>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {(showAllOutfitInspo
                      ? outfitInspirations
                      : outfitInspirations.slice(0, 2)
                    ).map((look) => (
                      <article
                        key={look.lookId}
                        className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-2xl p-4 shadow-2xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                          <div>
                            <span className="text-[11px] font-bold text-[#9B30F0]">
                              {look.lookId} · {look.gaya}
                            </span>
                            <h4 className="font-display text-base font-bold text-[#2D1645]">
                              {look.namaLook}
                            </h4>
                          </div>
                          {look.relevansiIndonesia === 'rendah' && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#FFF0EA] text-[#9A5B34] border border-[#FFD6C8]">
                              Gaya Tradisional (India)
                            </span>
                          )}
                        </div>

                        <div className="space-y-2 mt-2.5">
                          {look.items.map((item) => (
                            <div
                              key={item.itemId}
                              className="bg-white border border-[#E8D9FB]/80 rounded-xl p-2.5 flex flex-col gap-1.5"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <OutfitThumbnail
                                    compact
                                    imageUrl={resolveOutfitImageUrl(
                                      item.kategori,
                                      item.namaItem,
                                      `${item.warna} ${item.detail}`
                                    )}
                                    category={item.kategori}
                                    colorHex={item.hexPerkiraan}
                                    alt={item.namaItem}
                                  />
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-xs font-bold text-[#2D1645]">
                                        {item.namaItem}
                                      </span>
                                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[#FAF5FF] text-[#5E4878] capitalize">
                                        {item.kategori.replace('_', '/')}
                                      </span>
                                      {item.isInferredFromPhoto && (
                                        <span className="text-[10px] text-[#7B6596]">
                                          · perkiraan dari foto
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-start gap-1.5 mt-0.5">
                                      <span
                                        className="w-3 h-3 rounded-full border border-white ring-1 ring-[#D9C7F5] shrink-0 mt-0.5"
                                        style={{ backgroundColor: item.hexPerkiraan }}
                                        title={`${item.warna} (${item.hexPerkiraan})`}
                                      />
                                      <p className="text-[11px] text-[#5E4878] leading-snug">
                                        {item.warna} ({item.hexPerkiraan}) · {item.detail}
                                      </p>
                                    </div>
                                  </div>
                                </div>

                                <a
                                  href={resolveDirectOutfitShopeeUrl(
                                    item.kategori,
                                    item.namaItem,
                                    `${item.warna} ${item.detail}`,
                                    0,
                                    budget
                                  )}
                                  target="colorscope_shopee"
                                  className="self-end sm:self-start min-h-[34px] px-2.5 py-1 rounded-xl bg-[#9B30F0] hover:bg-[#8622D6] text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                                >
                                  <span>Beli di Shopee</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>

                              {item.adjustmentSuggestion && (
                                <p className="text-[11px] text-[#8B3E2F] bg-[#FFF6F2] border border-[#FFE0D4] rounded-lg px-2.5 py-1.5 leading-snug">
                                  {item.adjustmentSuggestion.reason}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </article>
                    ))}
                  </div>

                  {outfitInspirations.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setShowAllOutfitInspo((v) => !v)}
                      className="mt-3 w-full min-h-[40px] py-2 px-4 rounded-xl bg-white border border-[#E8D9FB] hover:bg-[#F5EDFF] text-xs font-semibold text-[#4A2574] cursor-pointer"
                    >
                      {showAllOutfitInspo
                        ? `Tampilkan 2 look teratas (${selectedInspoOccasion})`
                        : `Lihat semua ${outfitInspirations.length} look ${selectedInspoOccasion}`}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* ColorScope Expert Chat Room (opened from top bar "Mulai Konsul") */}
      <ColorExpertChat
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        hasAnalyzed={hasAnalyzed}
        season={season}
        skinToneId={skinToneId}
        faceAnalysis={faceAnalysis}
        occasion={occasion}
        budget={budget}
      />
    </div>
  );
}
