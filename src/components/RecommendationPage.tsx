import React from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Loader2,
  Lock,
  Palette,
  RotateCcw,
  Scissors,
  Shirt,
  Smile,
  Sparkles,
  Upload,
  X,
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
import { DEFAULT_MAKEUP_PRODUCTS } from '../data/makeupDatabase';
import { OutfitDataSource, resolveOutfitImageUrl } from '../data/outfitDatabase';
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
  CompactIcon,
  GradientIconBubble,
  LipstickIcon,
  MakeupThumbnail,
  OutfitCategoryIcon,
  OutfitThumbnail,
} from './Icons';
import { ColorScopeVerticalCard } from './ColorScopeVerticalCard';
import { renderVirtualMakeupLook } from '../utils/virtualMakeupRenderer';

interface RecommendationPageProps {
  photoUrl: string;
  season: SeasonName;
  skinDepth: SkinDepth;
  skinToneId: SkinToneId;
  occasion: OccasionId;
  budget: BudgetTierId;
  faceAnalysis?: FaceAnalysisResult | null;
  csvDb?: ColorScopeCsvDatabase;
  allMakeupProducts?: MakeupProduct[];
  makeupMatches: MatchedMakeupProduct[];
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
  season,
  skinDepth,
  skinToneId,
  occasion,
  budget,
  faceAnalysis = null,
  csvDb = EMPTY_CSV_DATABASE,
  allMakeupProducts = DEFAULT_MAKEUP_PRODUCTS,
  makeupMatches,
  outfitSource = { mode: 'custom', presetRows: [], customItems: [] },
  outfitSets,
  isSubscribed = false,
  onSetSubscribed,
  isOwner = false,
  onSetOwner,
  proPlan = 'monthly',
  onChangeProPlan,
  hasCustomMakeupCsv,
  hasCustomOutfitCsv,
  onLoadMakeupCsv,
  onLoadOutfitCsv,
  onResetDatabases,
  onEditOccasionBudget,
  onRestart,
}: RecommendationPageProps) {
  const hasProAccess = isSubscribed || isOwner;
  const [activeTab, setActiveTab] = React.useState<'makeup' | 'outfit'>('makeup');
  const [activeOutfitIdx, setActiveOutfitIdx] = React.useState(0);
  const carouselRef = React.useRef<HTMLDivElement | null>(null);
  const logoTapCountRef = React.useRef(0);
  const logoTapTimerRef = React.useRef<number | null>(null);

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

  // CSV Modal state
  const [csvModalOpen, setCsvModalOpen] = React.useState(false);
  const [csvTarget, setCsvTarget] = React.useState<'makeup' | 'outfit'>('makeup');
  const [csvDraft, setCsvDraft] = React.useState('');
  const [csvStatus, setCsvStatus] = React.useState<string | null>(null);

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
        occasion
      ),
    [csvDb, skinToneId, profile.undertone, occasion]
  );

  const clothingColors = React.useMemo(
    () => getRecommendedClothingColors(csvDb, skinToneId, profile.undertone),
    [csvDb, skinToneId, profile.undertone]
  );

  const outfitInspirations = React.useMemo(
    () =>
      getOutfitInspirations(
        csvDb,
        selectedInspoOccasion,
        profile.undertone,
        clothingColors.all,
        includeTraditionalLooks
      ),
    [csvDb, selectedInspoOccasion, profile.undertone, clothingColors.all, includeTraditionalLooks]
  );

  React.useEffect(() => {
    setActiveOutfitIdx(0);
    if (carouselRef.current) {
      carouselRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [occasion, budget, season, outfitSets.length]);

  const scrollToOutfit = (idx: number) => {
    const clamped = Math.max(0, Math.min(outfitSets.length - 1, idx));
    setActiveOutfitIdx(clamped);
    if (carouselRef.current) {
      const child = carouselRef.current.children[clamped] as HTMLElement | undefined;
      if (child) {
        carouselRef.current.scrollTo({
          left: child.offsetLeft,
          behavior: 'smooth',
        });
      }
    }
  };

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el || outfitSets.length === 0) return;
    const width = el.clientWidth || 1;
    const idx = Math.round(el.scrollLeft / width);
    if (idx !== activeOutfitIdx && idx >= 0 && idx < outfitSets.length) {
      setActiveOutfitIdx(idx);
    }
  };

  // Group matched makeup products into Wajah, Mata, Pipi, Bibir
  const rawMakeupSections: Array<{
    key: 'wajah' | 'mata' | 'pipi' | 'bibir';
    title: string;
    icon: React.ReactNode;
    items: MatchedMakeupProduct[];
  }> = [
    {
      key: 'wajah',
      title: 'Wajah',
      icon: <CompactIcon className="w-4 h-4" />,
      items: makeupMatches.filter((m) => m.sectionKey === 'wajah'),
    },
    {
      key: 'mata',
      title: 'Mata',
      icon: <Eye className="w-4 h-4" strokeWidth={1.9} />,
      items: makeupMatches.filter((m) => m.sectionKey === 'mata'),
    },
    {
      key: 'pipi',
      title: 'Pipi',
      icon: <Smile className="w-4 h-4" strokeWidth={1.9} />,
      items: makeupMatches.filter((m) => m.sectionKey === 'pipi'),
    },
    {
      key: 'bibir',
      title: 'Bibir',
      icon: <LipstickIcon className="w-4 h-4" />,
      items: makeupMatches.filter((m) => m.sectionKey === 'bibir'),
    },
  ];
  const makeupSections = rawMakeupSections.filter((sec) => sec.items.length > 0);

  const estimatedMakeupTotal = makeupMatches.reduce(
    (sum, m) => sum + (m.product.price || 0),
    0
  );

  const activeOutfit = outfitSets[activeOutfitIdx] ?? outfitSets[0] ?? null;
  const detectedFaceShape = faceAnalysis?.bentuk_wajah.hasil ?? 'Oval';
  const proHairGuide = getRecommendedHairDetails(detectedFaceShape, occasion);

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

  const handleApplyCsv = () => {
    if (!csvDraft.trim()) {
      setCsvStatus('Tempel isi CSV atau pilih file .csv terlebih dahulu.');
      return;
    }
    if (csvTarget === 'makeup') {
      const res = onLoadMakeupCsv(csvDraft);
      if (res.count > 0) {
        setCsvStatus(`Berhasil memuat ${res.count} produk makeup dari CSV.`);
        setCsvDraft('');
      } else {
        setCsvStatus('Format CSV makeup belum terbaca. Pastikan header sesuai.');
      }
    } else {
      const res = onLoadOutfitCsv(csvDraft);
      if (res.count > 0) {
        setCsvStatus(`Berhasil memuat ${res.count} item outfit dari CSV.`);
        setCsvDraft('');
      } else {
        setCsvStatus('Format CSV outfit belum terbaca. Pastikan header sesuai.');
      }
    }
  };

  const handleUploadCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setCsvDraft(text);
      if (csvTarget === 'makeup') {
        const res = onLoadMakeupCsv(text);
        setCsvStatus(
          res.count > 0
            ? `Berhasil memuat ${res.count} produk makeup dari ${file.name}.`
            : 'Gagal membaca CSV makeup. Periksa nama kolom.'
        );
      } else {
        const res = onLoadOutfitCsv(text);
        setCsvStatus(
          res.count > 0
            ? `Berhasil memuat ${res.count} item outfit dari ${file.name}.`
            : 'Gagal membaca CSV outfit. Periksa nama kolom.'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-xl md:max-w-3xl lg:max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-16">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 mb-5">
        <button
          type="button"
          onClick={onEditOccasionBudget}
          aria-label="Kembali"
          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <img
          src="/assets/aistudio/logo_wordmark_asli_7e9b94f4.png"
          alt="ColorScope"
          onClick={handleSecretLogoTap}
          className="h-7 sm:h-8 w-auto object-contain select-none"
        />

        <button
          type="button"
          onClick={onRestart}
          className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-xs font-semibold text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#9B30F0]" />
          <span>Ulang</span>
        </button>
      </div>

      {/* COLOR SCOPE ANALISIS (Foto Kiri + Hasil Kanan + Palet Terbaik + Warna Dihindari) */}
      <ColorScopeVerticalCard
        photoUrl={photoUrl}
        season={profile.name}
        undertone={profile.undertone}
        skinToneLabel={skinToneMeta.label}
        occasion={occasion}
        occasionLabel={occasionMeta.label}
        budget={budget}
        faceAnalysis={faceAnalysis}
        allMakeupProducts={allMakeupProducts}
        makeupMatches={makeupMatches}
        outfitSource={outfitSource}
        activeOutfit={activeOutfit}
        afterPhotoUrl={afterPhotoUrl}
        afterError={afterError}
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
                setActiveTab('outfit');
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
        className="grid grid-cols-2 gap-3 mb-6"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'makeup'}
          onClick={() => setActiveTab('makeup')}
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
          onClick={() => setActiveTab('outfit')}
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

      {/* MAKEUP TAB: 1. Gaya Makeup Pilihan (Before/After) -> 2. Rekomendasi Produk Makeup */}
      {activeTab === 'makeup' && (
        <section className="mb-8 space-y-7">
          {/* 1. GAYA MAKEUP PILIHAN UNTUKMU + FOTO BEFORE/AFTER */}
          <div className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-3xl p-4 sm:p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#9B30F0]" />
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9B30F0]">
                  Gaya Makeup Pilihan Untukmu
                </span>
              </div>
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
          </div>

          {/* 2. REKOMENDASI PRODUK MAKEUP */}
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#2D1645] mb-3">
              Rekomendasi Produk Makeup
            </h2>

            {makeupSections.length === 0 ? (
              <div className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-2xl p-6 text-center text-sm text-[#5E4878]">
                Belum ada produk makeup yang cocok di database CSV saat ini.
              </div>
            ) : (
              <div className="space-y-6">
                {makeupSections.map((sec) => (
                  <div key={sec.key}>
                    <div className="flex items-center gap-2.5 mb-3">
                      <GradientIconBubble size="sm">{sec.icon}</GradientIconBubble>
                      <h3 className="font-display text-base font-bold text-[#2D1645]">
                        {sec.title}
                      </h3>
                    </div>

                    <div
                      className={`grid gap-3 ${
                        sec.items.length === 1
                          ? 'grid-cols-1'
                          : 'grid-cols-1 md:grid-cols-2'
                      }`}
                    >
                      {sec.items.map(({ product, categoryLabel, overBudget }) => {
                        const features = product.feature
                          ? product.feature
                              .split(/[,;|]/)
                              .map((f) => f.trim())
                              .filter(Boolean)
                          : [];
                        return (
                          <article
                            key={product.id}
                            className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-2xl p-3.5 sm:p-4 flex items-start gap-3.5 shadow-2xs"
                          >
                            <MakeupThumbnail
                              imageUrl={product.image_url}
                              category={product.category}
                              shadeHex={product.shade_hex}
                              alt={`${product.brand} ${product.product_name}`}
                            />

                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="text-[11px] font-semibold text-[#9B30F0]">
                                  {categoryLabel}
                                </span>
                                {overBudget && (
                                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#FFF0EA] text-[#B4462A] border border-[#FFD6C8]">
                                    sedikit di atas budget
                                  </span>
                                )}
                              </div>

                              <h4 className="font-semibold text-[15px] text-[#2D1645] leading-snug mt-0.5">
                                {product.brand} {product.product_name}
                              </h4>

                              <div className="flex items-center gap-2 mt-1">
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-white ring-1 ring-[#D9C7F5] shrink-0"
                                  style={{ backgroundColor: product.shade_hex }}
                                />
                                <span className="text-xs font-medium text-[#4A2574] truncate">
                                  {product.shade_name}
                                </span>
                              </div>

                              {features.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                  {features.map((feat) => (
                                    <span
                                      key={feat}
                                      className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-[#E8D9FB] text-[#5E4878]"
                                    >
                                      {feat}
                                    </span>
                                  ))}
                                </div>
                              )}

                              <div className="flex items-center justify-between gap-3 mt-3 pt-2.5 border-t border-[#E8D9FB]/60">
                                <span className="font-bold text-sm sm:text-base text-[#2D1645] tabular-nums">
                                  {formatRupiah(product.price)}
                                </span>

                                <a
                                  href={product.shopee_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#9B30F0] hover:bg-[#8622D6] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                                >
                                  <span>Beli di Shopee</span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Estimated total & affiliate footer */}
            {makeupMatches.length > 0 && (
              <div className="mt-5 bg-white border border-[#E8D9FB] rounded-2xl p-4 flex items-center justify-between">
                <span className="text-sm font-medium text-[#5E4878]">
                  Estimasi total makeup
                </span>
                <span className="font-display text-lg font-bold text-[#2D1645] tabular-nums">
                  {formatRupiah(estimatedMakeupTotal)}
                </span>
              </div>
            )}

            <p className="text-[11px] text-[#7B6596] text-center mt-3">
              Beberapa tautan adalah tautan afiliasi
            </p>
          </div>
        </section>
      )}

      {/* OUTFIT & GAYA RAMBUT TAB (Locked for Free, Unlocked for Subscribers & Owner) */}
      {activeTab === 'outfit' && (
        <section className="mb-8">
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
              {/* Pro Hairstyle Recommendation Card */}
              <div className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-3xl p-4 sm:p-5 shadow-xs flex items-start gap-3.5">
                <GradientIconBubble size="md">
                  <Scissors className="w-5 h-5" />
                </GradientIconBubble>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#9B30F0]">
                      Rekomendasi Gaya Rambut · Wajah {detectedFaceShape}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#F3E8FF] text-[#4F1D65] text-[10px] font-bold">
                      Pro
                    </span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#2D1645] mt-1">
                    {proHairGuide.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#5E4878] leading-relaxed mt-1">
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
                              {col.isDualMatch && (
                                <span className="inline-block mt-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#F3E8FF] text-[#4A2574]">
                                  Paling selaras
                                </span>
                              )}
                            </div>
                          </div>

                          <a
                            href={col.linkShopee}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-1.5 px-2 rounded-lg bg-[#FAF5FF] hover:bg-[#EFE0FF] text-[#4A2574] text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                          >
                            <span>Cari di Shopee</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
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
              {/* Outfit 1/2/3 switcher + prev/next arrows */}
              <div className="flex items-center justify-between gap-2 mb-3">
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

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label="Outfit sebelumnya"
                    disabled={activeOutfitIdx === 0}
                    onClick={() => scrollToOutfit(activeOutfitIdx - 1)}
                    className="w-10 h-10 rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Outfit berikutnya"
                    disabled={activeOutfitIdx >= outfitSets.length - 1}
                    onClick={() => scrollToOutfit(activeOutfitIdx + 1)}
                    className="w-10 h-10 rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Swipeable Carousel */}
              <div
                ref={carouselRef}
                onScroll={handleCarouselScroll}
                className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-4 scroll-smooth"
              >
                {outfitSets.map((set) => {
                  const setTotal = set.items.reduce((s, it) => s + it.price, 0);
                  return (
                    <div
                      key={set.id}
                      className="w-full shrink-0 snap-start space-y-3"
                    >
                      <div className="flex items-center justify-between px-1">
                        <div>
                          <span className="text-xs font-semibold text-[#9B30F0]">
                            {set.setLabel}
                          </span>
                          <h3 className="font-display text-base font-bold text-[#2D1645]">
                            {set.title}
                          </h3>
                        </div>
                        <span className="text-xs font-semibold text-[#5E4878] tabular-nums">
                          Total set: {formatRupiah(setTotal)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {set.items.map((item) => (
                        <article
                          key={item.id}
                          className="bg-[#FFFBF9] border border-[#E8D9FB] rounded-2xl p-3.5 flex items-start gap-3.5 shadow-2xs"
                        >
                          <OutfitThumbnail
                            imageUrl={item.image_url}
                            category={item.category}
                            colorHex={item.color_hex}
                            alt={item.name}
                          />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="inline-flex items-center gap-1.5">
                                <GradientIconBubble size="sm">
                                  <OutfitCategoryIcon
                                    category={item.category}
                                    className="w-4 h-4"
                                  />
                                </GradientIconBubble>
                                <span className="text-xs font-semibold text-[#4A2574]">
                                  {getOutfitCategoryLabel(item.category)}
                                </span>
                              </div>
                              {item.overBudget && (
                                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#FFF0EA] text-[#B4462A] border border-[#FFD6C8]">
                                  sedikit di atas budget
                                </span>
                              )}
                            </div>

                            <h4 className="font-semibold text-[15px] text-[#2D1645] leading-snug mt-1.5">
                              {item.brand ? `${item.brand} — ${item.name}` : item.name}
                            </h4>

                            <div className="flex items-center gap-2 mt-1">
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-white ring-1 ring-[#D9C7F5] shrink-0"
                                style={{ backgroundColor: item.color_hex }}
                              />
                              <span className="text-xs font-medium text-[#5E4878]">
                                {item.color_name}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-3 mt-3 pt-2.5 border-t border-[#E8D9FB]/60">
                              <span className="font-bold text-sm sm:text-base text-[#2D1645] tabular-nums">
                                {formatRupiah(item.price)}
                              </span>

                              <a
                                href={item.shopee_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#9B30F0] hover:bg-[#8622D6] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                              >
                                <span>Beli di Shopee</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        </article>
                      ))}
                      </div>
                    </div>
                  );
                })}
              </div>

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
                                  href={item.linkCariShopee}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="self-end sm:self-start min-h-[34px] px-2.5 py-1 rounded-lg bg-[#F5EDFF] hover:bg-[#EBD9FF] text-[#4A2574] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                                >
                                  <span>Cari di Shopee</span>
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
      )}

      {/* Subtle CSV Database Loader Trigger */}
      <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[#7B6596]">
        <button
          type="button"
          onClick={() => {
            setCsvStatus(null);
            setCsvModalOpen(true);
          }}
          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FFFBF9] border border-[#E8D9FB] hover:bg-[#F5EDFF] text-[#4A2574] font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-[#9B30F0]" />
          <span>
            Muat CSV Produk / Outfit
            {(hasCustomMakeupCsv || hasCustomOutfitCsv) && ' (Kustom aktif)'}
          </span>
        </button>
      </div>

      {/* CSV Upload / Paste Modal */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#FFFBF9] border border-[#E8D9FB] rounded-3xl p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-lg font-bold text-[#2D1645]">
                Muat Database CSV
              </h3>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                aria-label="Tutup"
                className="w-9 h-9 rounded-full bg-white border border-[#E8D9FB] flex items-center justify-center text-[#4A2574] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                type="button"
                onClick={() => {
                  setCsvTarget('makeup');
                  setCsvStatus(null);
                }}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                  csvTarget === 'makeup'
                    ? 'bg-[#9B30F0] text-white border-[#9B30F0]'
                    : 'bg-white text-[#4A2574] border-[#E8D9FB]'
                }`}
              >
                CSV Makeup
              </button>
              <button
                type="button"
                onClick={() => {
                  setCsvTarget('outfit');
                  setCsvStatus(null);
                }}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                  csvTarget === 'outfit'
                    ? 'bg-[#9B30F0] text-white border-[#9B30F0]'
                    : 'bg-white text-[#4A2574] border-[#E8D9FB]'
                }`}
              >
                CSV Outfit
              </button>
            </div>

            <p className="text-[11px] text-[#5E4878] mb-2 leading-relaxed">
              {csvTarget === 'makeup'
                ? 'Kolom: category, brand, product_name, shade_name, shade_hex, undertone, skin_depth, seasons, feature, price, shopee_url, image_url'
                : 'Kolom: category (atasan, bawahan, dress, sepatu_sandal, tas), name, color_name, color_hex, seasons, occasions, price, shopee_url, image_url'}
            </p>

            <textarea
              value={csvDraft}
              onChange={(e) => setCsvDraft(e.target.value)}
              rows={5}
              placeholder="Tempel teks CSV di sini..."
              className="w-full rounded-xl border border-[#E8D9FB] bg-white p-3 text-xs text-[#2D1645] focus:outline-none focus:border-[#9B30F0] mb-3"
            />

            {csvStatus && (
              <p className="text-xs font-medium text-[#9B30F0] mb-3">{csvStatus}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label className="min-h-[40px] px-3 py-2 rounded-xl bg-white border border-[#E8D9FB] text-xs font-semibold text-[#4A2574] inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#FAF5FF]">
                  <Upload className="w-3.5 h-3.5 text-[#9B30F0]" />
                  <span>Pilih file .csv</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleUploadCsvFile}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    onResetDatabases();
                    setCsvDraft('');
                    setCsvStatus('Database dikembalikan ke bawaan ColorScope.');
                  }}
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-white border border-[#E8D9FB] text-xs font-medium text-[#5E4878] hover:text-[#2D1645] cursor-pointer"
                >
                  Reset bawaan
                </button>
              </div>

              <button
                type="button"
                onClick={handleApplyCsv}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#9B30F0] hover:bg-[#8622D6] text-white text-xs font-semibold cursor-pointer"
              >
                Terapkan CSV
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
