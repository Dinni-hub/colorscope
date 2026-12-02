import { SEASON_PROFILES } from '../data/seasons';
import {
  BudgetTierId,
  FaceAnalysisResult,
  FaceShape,
  MakeupProduct,
  MatchedMakeupProduct,
  OccasionId,
  OutfitSet,
  SeasonName,
  StylistAiResponse,
  Undertone,
} from '../types';

export async function compressPhotoToJpegDataUrl(
  photoUrl: string,
  maxSide = 768
): Promise<string | undefined> {
  if (!photoUrl) return undefined;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width || 1;
        const h = img.naturalHeight || img.height || 1;
        const scale = Math.min(1, maxSide / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
          return;
        }
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      } catch {
        resolve(undefined);
      }
    };
    img.onerror = () => resolve(undefined);
    img.src = photoUrl;
  });
}

export async function requestFaceAnalysis(
  photoUrl: string
): Promise<FaceAnalysisResult> {
  const compressed = await compressPhotoToJpegDataUrl(photoUrl, 512);
  if (!compressed) {
    throw new Error('Foto tidak dapat dibaca untuk analisis wajah.');
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch('/api/analyze-face', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photoDataUrl: compressed }),
      signal: controller.signal,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.error || 'Gagal menjalankan analisis wajah Prompt A.');
    }
    return data as FaceAnalysisResult;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function getBudgetTierPromptLabel(budget: BudgetTierId): string {
  if (budget === 'under_100k') return 'hemat (di bawah Rp100rb)';
  if (budget === '100_300k') return 'standar (Rp100rb-400rb)';
  return 'standar (> Rp300rb)';
}

export async function requestStylistAiRecommendation(params: {
  photoUrl: string;
  occasion: OccasionId;
  occasionLabel: string;
  undertone: Undertone;
  season: SeasonName;
  faceShape: FaceShape;
  budget: BudgetTierId;
  allMakeupProducts: MakeupProduct[];
  makeupMatches: MatchedMakeupProduct[];
  outfitSets: OutfitSet[];
}): Promise<StylistAiResponse> {
  const compressedPhoto = await compressPhotoToJpegDataUrl(params.photoUrl);
  const profile = SEASON_PROFILES[params.season];
  const maxPrice =
    params.budget === 'under_100k'
      ? 100000
      : params.budget === '100_300k'
        ? 400000
        : Infinity;

  const relevantMakeupPool = params.allMakeupProducts.filter((p) => {
    const s = p.seasons.toLowerCase();
    const matchesSeason =
      s.includes(params.season.toLowerCase()) ||
      s.includes(profile.family.toLowerCase()) ||
      profile.relatedSeasons.some((rs) => s.includes(rs.toLowerCase()));
    const matchesBudget = p.price <= maxPrice;
    return matchesSeason && matchesBudget;
  });

  const mergedMakeupMap = new Map<string, MakeupProduct>();
  for (const m of params.makeupMatches) {
    mergedMakeupMap.set(m.product.id, m.product);
  }
  for (const p of relevantMakeupPool) {
    if (!mergedMakeupMap.has(p.id)) mergedMakeupMap.set(p.id, p);
  }

  const makeupCandidates = Array.from(mergedMakeupMap.values())
    .slice(0, 20)
    .map((p) => ({
      category: p.category,
      brand: p.brand,
      product_name: p.product_name,
      shade_name: p.shade_name,
      shade_hex: p.shade_hex,
      seasons: p.seasons,
      undertone: p.undertone,
      price: p.price,
      shopee_url: p.shopee_url,
      image_url: p.image_url,
    }));

  const outfitMap = new Map<
    string,
    {
      category: string;
      name: string;
      brand: string;
      color_name: string;
      color_hex: string;
      seasons: string;
      occasions: string;
      price: number;
      shopee_url: string;
      image_url: string;
    }
  >();

  for (const set of params.outfitSets) {
    for (const it of set.items) {
      if (!outfitMap.has(it.id)) {
        outfitMap.set(it.id, {
          category: it.category,
          name: it.name,
          brand: it.brand || '',
          color_name: it.color_name,
          color_hex: it.color_hex,
          seasons: it.seasons,
          occasions: it.occasions,
          price: it.price,
          shopee_url: it.shopee_url,
          image_url: it.image_url,
        });
      }
    }
  }

  const outfitCandidates = Array.from(outfitMap.values()).slice(0, 20);

  const response = await fetch('/api/stylist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      photoDataUrl: compressedPhoto,
      occasion: params.occasion,
      occasionLabel: params.occasionLabel,
      undertone: params.undertone,
      season: params.season,
      faceShape: params.faceShape,
      budgetTierLabel: getBudgetTierPromptLabel(params.budget),
      makeupCandidates,
      outfitCandidates,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || 'Gagal mendapatkan penjelasan Stylist AI.');
  }

  return data as StylistAiResponse;
}

export interface PromptBImageResult {
  afterPhotoUrl: string;
  closeups: {
    mata?: string;
    pipi?: string;
    bibir?: string;
  };
  flatlays: Record<string, string>;
}

export async function requestPromptBImages(params: {
  occasion: OccasionId;
  season: SeasonName;
  missingItems: string[];
}): Promise<PromptBImageResult> {
  const response = await fetch('/api/generate-look-images', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(
      data?.error || 'Pembuatan foto Sesudah gagal. Silakan tekan Coba lagi.'
    );
  }
  return data as PromptBImageResult;
}
