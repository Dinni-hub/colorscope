import React from 'react';
import {
  DEFAULT_MAKEUP_PRODUCTS,
  getMakeupRecommendations,
  parseMakeupCsv,
} from './data/makeupDatabase';
import {
  getOutfitSets,
  OutfitDataSource,
  parseOutfitCsvText,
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

export default function App() {
  const [screen, setScreen] = React.useState<ScreenId>('cover');
  const [photoUrl, setPhotoUrl] = React.useState<string>('');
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

  const handleConfirmPhoto = async (urlToAnalyze: string) => {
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

    if (analysis.quality.score < 60 && analysis.quality.reasons.length > 0) {
      setScreen('quality_alert');
    } else {
      setScreen('result');
    }
  };

  const makeupMatches = React.useMemo(
    () => getMakeupRecommendations(makeupProducts, season, skinDepth, budget),
    [makeupProducts, season, skinDepth, budget]
  );

  const recommendedLipHex = React.useMemo(() => {
    const lip = makeupMatches.find((m) => m.sectionKey === 'bibir');
    return lip?.product.shade_hex;
  }, [makeupMatches]);

  const outfitSets = React.useMemo(
    () =>
      getOutfitSets(outfitSource, season, occasion, budget, recommendedLipHex),
    [outfitSource, season, occasion, budget, recommendedLipHex]
  );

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

  return (
    <main className="min-h-dvh bg-gradient-to-b from-[#FDFBFF] via-[#FAF6FF] to-[#FFF8F5] text-[#2D1645]">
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
          onNext={() => setScreen('recommendation')}
        />
      )}

      {screen === 'recommendation' && (
        <RecommendationPage
          photoUrl={photoUrl}
          season={season}
          skinDepth={skinDepth}
          skinToneId={skinToneId}
          occasion={occasion}
          budget={budget}
          faceAnalysis={faceAnalysis}
          csvDb={csvDb}
          allMakeupProducts={makeupProducts}
          makeupMatches={makeupMatches}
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
          onRestart={() => {
            setPhotoUrl('');
            setFaceAnalysis(null);
            setScreen('cover');
          }}
        />
      )}
    </main>
  );
}
