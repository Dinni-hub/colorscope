import React from 'react';
import {
  DEFAULT_MAKEUP_PRODUCTS,
  getMakeupGridRecommendations,
  getMakeupRecommendations,
  parseMakeupCsv,
} from './data/makeupDatabase';
import {
  extractShopeeProductKey,
  getOutfitSets,
  OutfitDataSource,
  parseOutfitCsvText,
  ProductLiveOverride,
} from './data/outfitDatabase';
import { analyzeUserPhoto } from './utils/imageAnalysis';
import { preloadFaceModels } from './utils/faceLandmarksClient';
import {
  ColorScopeCsvDatabase,
  EMPTY_CSV_DATABASE,
  inferSkinToneId,
  loadColorScopeCsvDatabase,
} from './data/colorScopeCsvDatabase';
import {
  BudgetTierId,
  FaceAnalysisResult,
  MakeupProduct,
  OccasionId,
  ProBillingCycle,
  QualityReport,
  ScreenId,
  SeasonName,
  SkinDepth,
  SkinToneId,
} from './types';
import { CoverPage } from './components/CoverPage';
import { TipsPage } from './components/TipsPage';
import { PhotoPage } from './components/PhotoPage';
import {
  AnalyzingPage,
  PhotoPreviewPage,
  QualityAlertPage,
} from './components/PreviewAndAnalyze';
import { ResultPage } from './components/ResultPage';
import { OccasionBudgetPage } from './components/OccasionBudgetPage';
import { RecommendationPage } from './components/RecommendationPage';

function findScrollableHorizontalAncestor(
  target: EventTarget | null
): HTMLElement | null {
  let node = target instanceof HTMLElement ? target : null;
  while (node && node !== document.body) {
    if (node.dataset.horizontalScroll === 'true') {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

export default function App() {
  const [screen, setScreen] = React.useState<ScreenId>('cover');
  const [photoUrl, setPhotoUrl] = React.useState<string>('');
  const [hasAnalyzed, setHasAnalyzed] = React.useState<boolean>(false);
  const [qualityReport, setQualityReport] = React.useState<QualityReport>({
    score: 92,
    reasons: [],
    meanLuminance: 135,
    laplacianVariance: 120,
    faceChecked: false,
    faceOk: true,
  });

  const [season, setSeason] = React.useState<SeasonName>('Soft Summer');
  const [skinDepth, setSkinDepth] = React.useState<SkinDepth>('Sawo matang');
  const [skinToneId, setSkinToneId] = React.useState<SkinToneId>('wheatish_tan');
  const [skinHex, setSkinHex] = React.useState<string>('#D2A184');
  const [analysisConfidence, setAnalysisConfidence] = React.useState<number>(84);
  const [faceAnalysis, setFaceAnalysis] = React.useState<FaceAnalysisResult | null>(null);
  const [promptARepeatRequired, setPromptARepeatRequired] = React.useState(false);
  const [promptARepeatReason, setPromptARepeatReason] = React.useState('');
  const [occasion, setOccasion] = React.useState<OccasionId>('Daily');
  const [budget, setBudget] = React.useState<BudgetTierId>('under_100k');
  const [isSubscribed, setIsSubscribed] = React.useState<boolean>(() => {
    try {
      return window.localStorage.getItem('colorscope_pro_subscribed') === 'true';
    } catch {
      return false;
    }
  });
  const [proPlan, setProPlan] = React.useState<ProBillingCycle>(() => {
    try {
      const saved = window.localStorage.getItem('colorscope_pro_plan');
      return saved === 'yearly' ? 'yearly' : 'monthly';
    } catch {
      return 'monthly';
    }
  });

  const [isOwner, setIsOwner] = React.useState<boolean>(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const ownerParam = params.get('owner') ?? params.get('mode');
        if (ownerParam === '1' || ownerParam === 'true' || ownerParam === 'owner') {
          window.localStorage.setItem('colorscope_owner_mode', 'true');
          return true;
        }
        return window.localStorage.getItem('colorscope_owner_mode') === 'true';
      }
      return false;
    } catch {
      return false;
    }
  });

  const handleSetSubscribed = React.useCallback((next: boolean) => {
    setIsSubscribed(next);
    try {
      window.localStorage.setItem('colorscope_pro_subscribed', String(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSetOwner = React.useCallback((next: boolean) => {
    setIsOwner(next);
    try {
      window.localStorage.setItem('colorscope_owner_mode', String(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleChangeProPlan = React.useCallback((plan: ProBillingCycle) => {
    setProPlan(plan);
    try {
      window.localStorage.setItem('colorscope_pro_plan', plan);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Product & Outfit databases (preloaded from attached ColorScope databases)
  const [makeupProducts, setMakeupProducts] = React.useState<MakeupProduct[]>(
    DEFAULT_MAKEUP_PRODUCTS
  );
  const [hasCustomMakeupCsv, setHasCustomMakeupCsv] = React.useState(false);

  const [defaultOutfitSource, setDefaultOutfitSource] =
    React.useState<OutfitDataSource>({
      mode: 'preset',
      presetRows: [],
      customItems: [],
    });
  const [outfitSource, setOutfitSource] = React.useState<OutfitDataSource>({
    mode: 'preset',
    presetRows: [],
    customItems: [],
  });
  const [hasCustomOutfitCsv, setHasCustomOutfitCsv] = React.useState(false);
  const [csvDb, setCsvDb] = React.useState<ColorScopeCsvDatabase>(EMPTY_CSV_DATABASE);

  // Automatic live Shopee stock-status overrides (persisted in sessionStorage for current session)
  // Note: strictly tracks stockStatus & lastChecked so verified catalog prices are never overwritten
  // by rounded or pre-discount (harga coret) search snippets.
  const [liveProductOverrides, setLiveProductOverrides] = React.useState<
    Record<string, ProductLiveOverride>
  >(() => {
    try {
      window.sessionStorage.removeItem('colorscope_live_shopee_v1');
      const saved = window.sessionStorage.getItem('colorscope_live_shopee_v2');
      if (!saved) return {};
      const parsed = JSON.parse(saved) as Record<string, ProductLiveOverride>;
      if (!parsed || typeof parsed !== 'object') return {};
      const sanitized: Record<string, ProductLiveOverride> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (v && typeof v === 'object') {
          sanitized[k] = {
            stockStatus: v.stockStatus ?? 'tersedia',
            ...(v.lastChecked ? { lastChecked: v.lastChecked } : {}),
          };
        }
      }
      return sanitized;
    } catch {
      return {};
    }
  });
  const checkedShopeeKeysRef = React.useRef<Set<string>>(new Set());

  // Load the attached CSV databases on mount
  React.useEffect(() => {
    let cancelled = false;
    fetch('/assets/aistudio/colorscope_outfit_d72f88e2.csv')
      .then((res) => res.text())
      .then((csvText) => {
        if (cancelled) return;
        const parsed = parseOutfitCsvText(csvText);
        setDefaultOutfitSource(parsed);
        setOutfitSource(parsed);
      })
      .catch(() => {
        // Keep empty gracefully if fetch fails
      });

    loadColorScopeCsvDatabase()
      .then((loadedDb) => {
        if (!cancelled) setCsvDb(loadedDb);
      })
      .catch(() => {
        // Keep empty gracefully if fetch fails
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Preload & warm up face-api models immediately on mount so analysis is near-instant
  React.useEffect(() => {
    preloadFaceModels().catch(() => {
      // Best-effort preload; fallback handled during analysis
    });
  }, []);

  const handleConfirmPhoto = React.useCallback(async (urlToAnalyze: string) => {
    setScreen('analyzing');
    setPromptARepeatRequired(false);
    setPromptARepeatReason('');
    const startTime = Date.now();

    const analysis = await analyzeUserPhoto(urlToAnalyze);

    const elapsed = Date.now() - startTime;
    const minSpinMs = 200;
    if (elapsed < minSpinMs) {
      await new Promise((resolve) => setTimeout(resolve, minSpinMs - elapsed));
    }

    setQualityReport(analysis.quality);
    setFaceAnalysis(analysis.localFaceAnalysis);
    setSeason(analysis.estimatedSeason);
    setSkinDepth(analysis.estimatedDepth);
    setSkinHex(analysis.skinHex);
    setSkinToneId(inferSkinToneId(analysis.estimatedDepth, analysis.skinHex));
    setAnalysisConfidence(analysis.estimatedAnalysisConfidence);
    setHasAnalyzed(true);

    if (analysis.quality.score < 60 && analysis.quality.reasons.length > 0) {
      setScreen('quality_alert');
    } else {
      setScreen('result');
    }
  }, []);

  // Horizontal swipe navigation (swipe left = Next, swipe right = Back)
  const canSwipeBack =
    screen === 'tips' ||
    screen === 'photo' ||
    screen === 'preview' ||
    screen === 'quality_alert' ||
    screen === 'result' ||
    screen === 'occasion_budget' ||
    screen === 'recommendation';

  const canSwipeNext =
    screen === 'cover' ||
    screen === 'tips' ||
    (screen === 'photo' && Boolean(photoUrl)) ||
    (screen === 'preview' && Boolean(photoUrl)) ||
    screen === 'result' ||
    screen === 'occasion_budget';

  const handleSwipeBack = React.useCallback(() => {
    if (screen === 'tips') setScreen('cover');
    else if (screen === 'photo') setScreen('tips');
    else if (screen === 'preview') setScreen('photo');
    else if (screen === 'quality_alert') setScreen('photo');
    else if (screen === 'result') setScreen('photo');
    else if (screen === 'occasion_budget') setScreen('result');
    else if (screen === 'recommendation') setScreen('occasion_budget');
  }, [screen]);

  const handleSwipeNext = React.useCallback(() => {
    if (screen === 'cover') setScreen('tips');
    else if (screen === 'tips') setScreen('photo');
    else if (screen === 'photo' && photoUrl) setScreen('preview');
    else if (screen === 'preview' && photoUrl) void handleConfirmPhoto(photoUrl);
    else if (screen === 'result') setScreen('occasion_budget');
    else if (screen === 'occasion_budget') setScreen('recommendation');
  }, [screen, photoUrl, handleConfirmPhoto]);

  const touchStartRef = React.useRef<{
    x: number;
    y: number;
    scroller: HTMLElement | null;
    startScrollLeft: number;
  } | null>(null);

  const handleTouchStart = React.useCallback((e: React.TouchEvent<HTMLElement>) => {
    if (e.touches.length !== 1) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const scroller = findScrollableHorizontalAncestor(e.target);
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      scroller,
      startScrollLeft: scroller ? scroller.scrollLeft : 0,
    };
  }, []);

  const handleTouchEnd = React.useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || e.changedTouches.length !== 1) return;

      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      if (Math.abs(dx) < 68 || Math.abs(dx) < Math.abs(dy) * 1.45) return;

      const swipingLeft = dx < 0; // Next
      const swipingRight = dx > 0; // Back

      // If gesture started inside a horizontal scroller (e.g. tab pager, outfit carousel, chat),
      // let that scroller handle it unless we are already at its boundary.
      if (start.scroller) {
        const el = start.scroller;
        const canScrollHorizontally = el.scrollWidth > el.clientWidth + 6;
        if (!canScrollHorizontally) {
          // Non-scrollable marked container (e.g. chat drawer): never hijack
          return;
        }
        const scrolledInternally = Math.abs(el.scrollLeft - start.startScrollLeft) > 8;
        if (scrolledInternally) return;
        if (swipingLeft && el.scrollLeft + el.clientWidth < el.scrollWidth - 6) return;
        if (swipingRight && el.scrollLeft > 6) return;
      }

      if (swipingLeft && canSwipeNext) {
        handleSwipeNext();
      } else if (swipingRight && canSwipeBack) {
        handleSwipeBack();
      }
    },
    [canSwipeNext, canSwipeBack, handleSwipeNext, handleSwipeBack]
  );

  // Horizontal two-finger trackpad / mouse-wheel swipe support for laptops
  const wheelCooldownRef = React.useRef<number>(0);
  const handleWheel = React.useCallback(
    (e: React.WheelEvent<HTMLElement>) => {
      if (Math.abs(e.deltaX) < 55 || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.8) {
        return;
      }
      const now = Date.now();
      if (now - wheelCooldownRef.current < 650) return;

      const scroller = findScrollableHorizontalAncestor(e.target);
      if (scroller) {
        const canScroll = scroller.scrollWidth > scroller.clientWidth + 6;
        if (!canScroll) return;
        if (e.deltaX > 0 && scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 6) {
          return;
        }
        if (e.deltaX < 0 && scroller.scrollLeft > 6) {
          return;
        }
      }

      if (e.deltaX > 55 && canSwipeNext) {
        wheelCooldownRef.current = now;
        handleSwipeNext();
      } else if (e.deltaX < -55 && canSwipeBack) {
        wheelCooldownRef.current = now;
        handleSwipeBack();
      }
    },
    [canSwipeNext, canSwipeBack, handleSwipeNext, handleSwipeBack]
  );

  const makeupMatches = React.useMemo(
    () =>
      getMakeupRecommendations(
        makeupProducts,
        season,
        skinDepth,
        budget,
        liveProductOverrides,
        occasion
      ),
    [makeupProducts, season, skinDepth, budget, liveProductOverrides, occasion]
  );

  const makeupGridMatches = React.useMemo(
    () =>
      getMakeupGridRecommendations(
        makeupProducts,
        season,
        skinDepth,
        budget,
        12,
        liveProductOverrides,
        occasion
      ),
    [makeupProducts, season, skinDepth, budget, liveProductOverrides, occasion]
  );

  const recommendedLipHex = React.useMemo(() => {
    const lip = makeupMatches.find((m) => m.sectionKey === 'bibir');
    return lip?.product.shade_hex;
  }, [makeupMatches]);

  const outfitSets = React.useMemo(
    () =>
      getOutfitSets(
        outfitSource,
        season,
        occasion,
        budget,
        recommendedLipHex,
        liveProductOverrides
      ),
    [outfitSource, season, occasion, budget, recommendedLipHex, liveProductOverrides]
  );

  // Automatically check Shopee for live stock & price updates whenever recommendations are displayed
  React.useEffect(() => {
    if (screen !== 'recommendation') return;

    const candidates: Array<{
      url: string;
      brand: string;
      name: string;
      currentPrice: number;
    }> = [];
    const seen = new Set<string>();

    const enqueue = (url: string, brand: string, name: string, currentPrice: number) => {
      const key = extractShopeeProductKey(url);
      if (!key || seen.has(key) || checkedShopeeKeysRef.current.has(key)) return;
      seen.add(key);
      candidates.push({ url, brand, name, currentPrice });
    };

    for (const set of outfitSets) {
      for (const item of set.items) {
        enqueue(item.productUrl || item.shopee_url || '', item.brand || '', item.name, item.price);
      }
    }
    for (const match of makeupGridMatches) {
      const p = match.product;
      enqueue(
        p.productUrl || p.shopee_url || '',
        p.brand,
        `${p.brand} ${p.product_name}`,
        p.price
      );
    }

    if (candidates.length === 0) return;

    const batch = candidates.slice(0, 16);
    for (const c of batch) {
      const k = extractShopeeProductKey(c.url);
      if (k) checkedShopeeKeysRef.current.add(k);
    }

    let cancelled = false;
    fetch('/api/shopee/check-products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: batch }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            results?: Record<
              string,
              {
                stockStatus?: 'tersedia' | 'habis' | 'link_rusak';
                price?: number;
                title?: string;
                lastChecked?: string;
              }
            >;
          } | null
        ) => {
          if (cancelled || !payload?.results) return;
          const incoming = payload.results;
          const keys = Object.keys(incoming);
          if (keys.length === 0) return;

          setLiveProductOverrides((prev) => {
            const next = { ...prev };
            let changed = false;
            for (const k of keys) {
              const row = incoming[k];
              if (!row) continue;
              const entry: ProductLiveOverride = {
                stockStatus: row.stockStatus ?? 'tersedia',
                ...(row.lastChecked ? { lastChecked: row.lastChecked } : {}),
              };
              const prevEntry = prev[k];
              if (
                !prevEntry ||
                prevEntry.stockStatus !== entry.stockStatus ||
                prevEntry.lastChecked !== entry.lastChecked
              ) {
                next[k] = entry;
                changed = true;
              }
            }
            if (changed) {
              try {
                window.sessionStorage.setItem(
                  'colorscope_live_shopee_v2',
                  JSON.stringify(next)
                );
              } catch {
                // ignore storage errors
              }
              return next;
            }
            return prev;
          });
        }
      )
      .catch(() => {
        // Silent background fallback; verified catalog stays active
      });

    return () => {
      cancelled = true;
    };
  }, [screen, outfitSets, makeupGridMatches]);

  const handleLoadMakeupCsv = (csvText: string) => {
    const parsed = parseMakeupCsv(csvText);
    if (parsed.length > 0) {
      setMakeupProducts(parsed);
      setHasCustomMakeupCsv(true);
    }
    return { count: parsed.length };
  };

  const handleLoadOutfitCsv = (csvText: string) => {
    const parsed = parseOutfitCsvText(csvText);
    const count =
      parsed.mode === 'preset' ? parsed.presetRows.length : parsed.customItems.length;
    if (count > 0) {
      setOutfitSource(parsed);
      setHasCustomOutfitCsv(true);
    }
    return { count };
  };

  const handleResetDatabases = () => {
    setMakeupProducts(DEFAULT_MAKEUP_PRODUCTS);
    setHasCustomMakeupCsv(false);
    setOutfitSource(defaultOutfitSource);
    setHasCustomOutfitCsv(false);
  };

  const handleGoHome = React.useCallback(() => {
    setScreen('cover');
  }, []);

  return (
    <main
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
      className="min-h-dvh bg-gradient-to-b from-[#DFCDF7] via-[#D2B9F2] to-[#C8ABF0] text-[#2D1645] relative overflow-x-clip"
    >
      {screen === 'cover' && <CoverPage onStart={() => setScreen('tips')} />}

      {screen === 'tips' && (
        <TipsPage
          onBack={() => setScreen('cover')}
          onNext={() => setScreen('photo')}
        />
      )}

      {screen === 'photo' && (
        <PhotoPage
          onBack={() => setScreen('tips')}
          onGoHome={handleGoHome}
          onPhotoReady={(url) => {
            setPhotoUrl(url);
            setScreen('preview');
          }}
        />
      )}

      {screen === 'preview' && (
        <PhotoPreviewPage
          photoUrl={photoUrl}
          onRetake={() => setScreen('photo')}
          onGoHome={handleGoHome}
          onConfirm={() => handleConfirmPhoto(photoUrl)}
        />
      )}

      {screen === 'analyzing' && <AnalyzingPage />}

      {screen === 'quality_alert' && (
        <QualityAlertPage
          quality={qualityReport}
          photoUrl={photoUrl}
          repeatRequired={promptARepeatRequired}
          repeatReason={promptARepeatReason}
          onRetake={() => setScreen('photo')}
          onContinueAnyway={() => setScreen('result')}
        />
      )}

      {screen === 'result' && (
        <ResultPage
          photoUrl={photoUrl}
          season={season}
          skinToneId={skinToneId}
          skinHex={skinHex}
          confidenceScore={analysisConfidence}
          qualityScore={qualityReport.score}
          faceAnalysis={faceAnalysis}
          onBack={() => setScreen('photo')}
          onGoHome={handleGoHome}
          onNext={() => setScreen('occasion_budget')}
        />
      )}

      {screen === 'occasion_budget' && (
        <OccasionBudgetPage
          selectedOccasion={occasion}
          selectedBudget={budget}
          onSelectOccasion={setOccasion}
          onSelectBudget={setBudget}
          onBack={() => setScreen('result')}
          onGoHome={handleGoHome}
          onNext={() => setScreen('recommendation')}
        />
      )}

      {screen === 'recommendation' && (
        <RecommendationPage
          photoUrl={photoUrl}
          hasAnalyzed={hasAnalyzed}
          season={season}
          skinDepth={skinDepth}
          skinToneId={skinToneId}
          occasion={occasion}
          budget={budget}
          faceAnalysis={faceAnalysis}
          csvDb={csvDb}
          allMakeupProducts={makeupProducts}
          makeupMatches={makeupMatches}
          makeupGridMatches={makeupGridMatches}
          outfitSource={outfitSource}
          outfitSets={outfitSets}
          isSubscribed={isSubscribed}
          onSetSubscribed={handleSetSubscribed}
          isOwner={isOwner}
          onSetOwner={handleSetOwner}
          proPlan={proPlan}
          onChangeProPlan={handleChangeProPlan}
          hasCustomMakeupCsv={hasCustomMakeupCsv}
          hasCustomOutfitCsv={hasCustomOutfitCsv}
          onLoadMakeupCsv={handleLoadMakeupCsv}
          onLoadOutfitCsv={handleLoadOutfitCsv}
          onResetDatabases={handleResetDatabases}
          onEditOccasionBudget={() => setScreen('occasion_budget')}
          onRestart={handleGoHome}
        />
      )}
    </main>
  );
}

