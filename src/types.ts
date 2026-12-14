export type ScreenId =
  | 'cover'
  | 'tips'
  | 'photo'
  | 'preview'
  | 'analyzing'
  | 'quality_alert'
  | 'result'
  | 'occasion_budget'
  | 'recommendation';

export type Undertone = 'Warm' | 'Cool' | 'Neutral';

export type SkinDepth = 'Kuning langsat' | 'Sawo matang' | 'Gelap';

export type SkinToneId =
  | 'very_fair'
  | 'fair'
  | 'light'
  | 'light_medium'
  | 'medium'
  | 'wheatish_tan'
  | 'dusky'
  | 'deep'
  | 'very_deep';

export type ProBillingCycle = 'monthly' | 'yearly';

export type FaceShape = 'Oval' | 'Bulat' | 'Persegi' | 'Hati' | 'Lonjong';

export type SeasonName =
  | 'Light Spring'
  | 'True Spring'
  | 'Warm Spring'
  | 'Light Summer'
  | 'True Summer'
  | 'Soft Summer'
  | 'Soft Autumn'
  | 'True Autumn'
  | 'Deep Autumn'
  | 'True Winter'
  | 'Deep Winter'
  | 'Bright Winter';

export type OccasionId =
  | 'Daily'
  | 'Ngampus'
  | 'Professional'
  | 'Date night'
  | 'Vacation'
  | 'Wedding'
  | 'Party';

export type BudgetTierId = 'under_100k' | '100_300k' | 'over_300k';

export type HijabMode = 'non_hijab' | 'hijab';

export interface SeasonProfile {
  name: SeasonName;
  family: 'Spring' | 'Summer' | 'Autumn' | 'Winter';
  undertone: Undertone;
  shortLine: string;
  swatches: string[];
  relatedSeasons: SeasonName[];
}

export type ProductStockStatus = 'tersedia' | 'habis' | 'link_rusak';

export interface QualityReport {
  score: number;
  reasons: string[];
  meanLuminance: number;
  laplacianVariance: number;
  faceChecked: boolean;
  faceOk: boolean;
  colorCastScore?: number;
  filterRiskScore?: number;
}

export interface MakeupProduct {
  id: string;
  category: string; // e.g., 'Foundation', 'Cushion', 'Powder', 'Eyeliner', 'Blush', 'Lip Cream', 'Lip Tint', 'Lip Serum'
  brand: string;
  product_name: string;
  shade_name: string;
  shade_hex: string;
  undertone: string;
  skin_depth: string;
  seasons: string;
  feature: string;
  price: number;
  shopee_url: string;
  image_url: string;
  // Standardized product metadata (single-source-of-truth contract)
  colorName: string;
  colorHex: string;
  compatibleSeasons: SeasonName[];
  productUrl: string; // Direct product page URL only (empty if search-only)
  searchFallbackUrl?: string;
  stockStatus: ProductStockStatus;
  lastChecked: string; // YYYY-MM-DD
}

export interface MatchedMakeupProduct {
  product: MakeupProduct;
  sectionKey: 'wajah' | 'mata' | 'pipi' | 'bibir';
  categoryLabel: string;
  overBudget: boolean;
  replacedFromName?: string;
}

export interface OutfitItem {
  id: string;
  category: 'atasan' | 'bawahan' | 'dress' | 'sepatu_sandal' | 'tas';
  name: string;
  brand?: string;
  color_name: string;
  color_hex: string;
  seasons: string;
  occasions: string;
  undertone?: string;
  outfit_set?: string;
  price: number;
  shopee_url: string;
  image_url: string;
  overBudget?: boolean;
  // Standardized product metadata
  colorName: string;
  colorHex: string;
  compatibleSeasons: SeasonName[];
  productUrl: string; // Direct product page URL only (empty if search-only)
  searchFallbackUrl?: string;
  stockStatus: ProductStockStatus;
  lastChecked: string; // YYYY-MM-DD
  replacedFromName?: string;
}

export interface OutfitSet {
  id: string;
  title: string;
  setLabel: string; // "Outfit 1", "Outfit 2", "Outfit 3"
  items: OutfitItem[];
  score: number;
}

export interface FacialLandmarksNormalized {
  face_box: { ymin: number; xmin: number; ymax: number; xmax: number };
  left_eye: { cx: number; cy: number; w: number; h: number };
  right_eye: { cx: number; cy: number; w: number; h: number };
  left_cheek: { cx: number; cy: number; r: number };
  right_cheek: { cx: number; cy: number; r: number };
  lips: { cx: number; cy: number; w: number; h: number };
}

export interface FaceAnalysisResult {
  foto_perlu_diulang: boolean;
  alasan_ulang: string;
  bentuk_wajah: {
    hasil: FaceShape;
    keyakinan: number;
    alasan: string;
  };
  undertone: {
    hasil: Undertone;
    keyakinan: number;
    alasan: string;
  };
  skin_depth?: {
    hasil: SkinDepth;
    keyakinan: number;
    alasan: string;
    skin_hex?: string;
  };
  kontras: {
    hasil: 'rendah' | 'sedang' | 'tinggi';
    keyakinan: number;
  };
  season: {
    hasil: SeasonName;
    keyakinan: number;
    alasan: string;
  };
  landmarks?: FacialLandmarksNormalized;
}

export interface ColorSwatchNamed {
  name: string;
  hex: string;
}

export interface StylistMakeupItem {
  jenis: string;
  nama: string;
  merek: string;
  shade: string;
  hex: string;
  harga: number;
  link: string;
  gambar_url?: string;
}

export interface StylistOutfitItem {
  jenis: string;
  nama: string;
  merek: string;
  warna: string;
  hex: string;
  harga: number;
  link: string;
  gambar_url?: string;
  alasan?: string;
}

export interface StylistAiResponse {
  judul: string;
  analisis: string;
  keterangan: string;
  rambut_nama?: string;
  rambut_alasan?: string;
  riasan_langkah?: string[];
  outfit_alasan?: Array<{ jenis: string; alasan: string }>;
  produk_makeup: StylistMakeupItem[];
  produk_outfit: StylistOutfitItem[];
}


