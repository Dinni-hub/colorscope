import {
  BudgetTierId,
  MakeupProduct,
  MatchedMakeupProduct,
  OccasionId,
  ProductStockStatus,
  SeasonName,
  SkinDepth,
  Undertone,
} from '../types';
import { BUDGET_TIERS, SEASON_LIST, SEASON_PROFILES } from './seasons';
import {
  hexDeltaE,
  isColorAvoidedForSeason,
  isDirectProductUrl,
  SEASON_RULES,
} from './seasonRules';

export const DEFAULT_LAST_CHECKED = '2026-12-13';

function extractMakeupShopeeKey(rawUrl: string): string | null {
  const m = (rawUrl || '').match(/(?:-i\.|\/product\/)(\d+)[./](\d+)/);
  return m ? `${m[1]}.${m[2]}` : null;
}

export interface MakeupLiveOverride {
  stockStatus: ProductStockStatus;
  price?: number;
  title?: string;
  lastChecked?: string;
}

const shopeeSearch = (q: string) =>
  `https://shopee.co.id/search?keyword=${encodeURIComponent(q)}`;

interface RawMakeupProductInput {
  id: string;
  category: string;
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
  stockStatus?: ProductStockStatus;
  lastChecked?: string;
}

function isBaseMakeupCategory(cat: string): boolean {
  const c = cat.toLowerCase().trim();
  return c === 'foundation' || c === 'cushion' || c === 'powder' || c === 'bedak';
}

function isUndertoneCompatibleWithSeason(
  productUndertone: string,
  season: SeasonName
): boolean {
  const pu = (productUndertone || 'neutral').toLowerCase();
  const rule = SEASON_RULES[season];
  const su = rule.undertone.toLowerCase();
  const family = rule.family;

  if (pu === 'neutral' || pu === 'all') return true;
  if (pu.includes('cool') && pu.includes('neutral')) {
    return family === 'Summer' || family === 'Winter' || su === 'neutral';
  }
  if (pu.includes('warm') && pu.includes('neutral')) {
    return family === 'Spring' || family === 'Autumn' || su === 'neutral';
  }
  if (pu.includes('cool')) {
    return family === 'Summer' || family === 'Winter';
  }
  if (pu.includes('warm')) {
    return family === 'Spring' || family === 'Autumn';
  }
  return true;
}

export function deriveCompatibleSeasonsForMakeup(
  item: Pick<
    RawMakeupProductInput,
    'category' | 'shade_name' | 'shade_hex' | 'undertone' | 'seasons'
  >
): SeasonName[] {
  const explicitRaw = (item.seasons || '').toLowerCase();
  const isBase = isBaseMakeupCategory(item.category);
  const compatible = new Set<SeasonName>();

  // 1. Explicitly listed seasons (validated against hard avoidances for color cosmetics)
  for (const s of SEASON_LIST) {
    if (explicitRaw.includes(s.toLowerCase())) {
      if (isBase || !isColorAvoidedForSeason(s, item.shade_name, item.shade_hex).avoided) {
        compatible.add(s);
      }
    }
  }

  // 2. Scientific compatibility expansion using SEASON_RULES single source of truth
  for (const s of SEASON_LIST) {
    if (compatible.has(s)) continue;
    if (!isUndertoneCompatibleWithSeason(item.undertone, s)) continue;

    if (isBase) {
      // Base complexion shades depend on undertone & skin depth (never on decorative palette)
      compatible.add(s);
      continue;
    }

    // Color makeup (Blush, Lip, Eyeliner): must NOT be avoided by seasonRules
    const avoidCheck = isColorAvoidedForSeason(s, item.shade_name, item.shade_hex);
    if (avoidCheck.avoided) continue;

    const rule = SEASON_RULES[s];
    const explicitMatchesRelated = rule.relatedSeasons.some((rel) =>
      explicitRaw.includes(rel.toLowerCase())
    );
    const explicitMatchesFamily = explicitRaw.includes(rule.family.toLowerCase());
    const minPaletteDist = Math.min(
      ...rule.primaryPalette.map((sw) => hexDeltaE(item.shade_hex, sw.hex))
    );

    // Intensity gate: soft seasons cannot wear ultra-vivid bold lip/blush/black liner
    if (rule.makeupIntensity === 'soft') {
      const shadeLower = item.shade_name.toLowerCase();
      if (/ruby|cherry|jet black|hitam pekat|neon|brick|terracotta|sundaze|orange/.test(shadeLower)) {
        continue;
      }
    }

    if (explicitMatchesRelated || explicitMatchesFamily || minPaletteDist <= 32) {
      compatible.add(s);
    }
  }

  return Array.from(compatible);
}

function defaultMakeupFeature(brand: string, productName: string, category: string): string {
  const key = `${brand} ${productName}`.toLowerCase();
  if (key.includes('wardah') && key.includes('lip cream')) {
    return 'Lip cream matte lembut dengan warna intens & nyaman seharian.';
  }
  if (key.includes('hanasui') && key.includes('mattedorable')) {
    return 'Lip cream ringan bertekstur velvet matte yang tahan lama.';
  }
  if (key.includes('implora') && key.includes('urban')) {
    return 'Lip cream matte pigmented, tekstur ringan & mudah diratakan.';
  }
  if (key.includes('emina') && key.includes('creamatte')) {
    return 'Lip cream lembut dengan Vitamin E, hasil akhir matte halus.';
  }
  if (key.includes('glad2glow') && key.includes('lip serum')) {
    return 'Lip serum melembapkan & memberi rona cerah alami pada bibir.';
  }
  if (key.includes('wardah') && key.includes('cream blush')) {
    return 'Cream blush ringan, mudah dibaurkan & tahan lama di pipi.';
  }
  if (key.includes('hanasui') && key.includes('bouncy')) {
    return 'Blush tekstur bouncy lembut dengan warna natural & buildable.';
  }
  if (key.includes('hanasui') && key.includes('perfect cheek')) {
    return 'Blush powder praktis lengkap dengan puff untuk rona pipi segar.';
  }
  if (key.includes('emina') && key.includes('cheeklit')) {
    return 'Cream blush ringan yang menyatu lembut untuk rona alami.';
  }
  if (key.includes('skintific') && key.includes('cushion')) {
    return 'Cushion high coverage dengan SPF 35 PA++++, hasil halus & tahan lama.';
  }
  if (key.includes('glad2glow') && key.includes('cushion')) {
    return 'Cushion ringan minim oksidasi dengan hasil glowing sehat.';
  }
  if (key.includes('wardah') && key.includes('perfect glow')) {
    return 'Cushion SPF 33 PA++ hasil healthy glow yang menyatu di kulit.';
  }
  if (key.includes('wardah') && key.includes('cloud cushion')) {
    return 'Cushion efek 5D blur yang lembut, ringan & meratakan tekstur kulit.';
  }
  if (key.includes('maybelline') && key.includes('fit me')) {
    return 'Foundation matte oil-control 16 jam & membantu menyamarkan pori.';
  }
  if (key.includes('wardah') && key.includes('velvet powder')) {
    return 'Powder foundation SPF 20 PA+++ bertekstur halus & ringan.';
  }
  return `${category} ${brand} yang selaras dengan palet warna pribadimu.`;
}

export function enrichMakeupProduct(raw: RawMakeupProductInput): MakeupProduct {
  const directUrl = isDirectProductUrl(raw.shopee_url) ? raw.shopee_url.trim() : '';
  const fallbackSearch = shopeeSearch(
    `${raw.brand} ${raw.product_name} ${raw.shade_name}`.trim()
  );
  const compatibleSeasons = deriveCompatibleSeasonsForMakeup(raw);

  return {
    ...raw,
    feature: raw.feature?.trim() || defaultMakeupFeature(raw.brand, raw.product_name, raw.category),
    colorName: raw.shade_name,
    colorHex: raw.shade_hex,
    compatibleSeasons,
    productUrl: directUrl,
    searchFallbackUrl: directUrl ? fallbackSearch : raw.shopee_url || fallbackSearch,
    stockStatus: raw.stockStatus ?? 'tersedia',
    lastChecked: raw.lastChecked ?? DEFAULT_LAST_CHECKED,
  };
}

// Exact 43 rows from Colorscope_Database_Produk_decb8f1e.pdf
// No invented products, shades, or prices.
const RAW_DEFAULT_MAKEUP_PRODUCTS: RawMakeupProductInput[] = [
  // Lip Cream
  {
    id: 'mk-1',
    category: 'Lip Cream',
    brand: 'Wardah',
    product_name: 'Exclusive Matte Lip Cream',
    shade_name: '19 Have a Blush!',
    shade_hex: '#e78779',
    undertone: 'Cool',
    skin_depth: 'All',
    seasons: 'Light Summer',
    feature: '',
    price: 60000,
    shopee_url: 'https://shopee.co.id/product/59763733/8378258321',
    image_url: '/assets/products/makeup/wardah-lip-cream.webp',
  },
  {
    id: 'mk-2',
    category: 'Lip Cream',
    brand: 'Wardah',
    product_name: 'Exclusive Matte Lip Cream',
    shade_name: '11 Oh So Nude',
    shade_hex: '#f09298',
    undertone: 'Cool-Neutral',
    skin_depth: 'All',
    seasons: 'Light Summer',
    feature: '',
    price: 60000,
    shopee_url: 'https://shopee.co.id/product/59763733/8378258321',
    image_url: '/assets/products/makeup/wardah-lip-cream.webp',
  },
  {
    id: 'mk-3',
    category: 'Lip Cream',
    brand: 'Wardah',
    product_name: 'Exclusive Matte Lip Cream',
    shade_name: '09 Mauve On',
    shade_hex: '#f47993',
    undertone: 'Cool',
    skin_depth: 'All',
    seasons: 'Soft Summer',
    feature: '',
    price: 60000,
    shopee_url: 'https://shopee.co.id/product/59763733/8378258321',
    image_url: '/assets/products/makeup/wardah-lip-cream.webp',
  },
  {
    id: 'mk-4',
    category: 'Lip Cream',
    brand: 'Wardah',
    product_name: 'Exclusive Matte Lip Cream',
    shade_name: '13 Fruit Punch',
    shade_hex: '#eb6275',
    undertone: 'Warm',
    skin_depth: 'All',
    seasons: 'Soft Autumn',
    feature: '',
    price: 60000,
    shopee_url: 'https://shopee.co.id/product/59763733/8378258321',
    image_url: '/assets/products/makeup/wardah-lip-cream.webp',
  },
  {
    id: 'mk-5',
    category: 'Lip Cream',
    brand: 'Wardah',
    product_name: 'Exclusive Matte Lip Cream',
    shade_name: '21 Creampuccino',
    shade_hex: '#b85b48',
    undertone: 'Warm-Neutral',
    skin_depth: 'All',
    seasons: 'Soft Autumn',
    feature: '',
    price: 60000,
    shopee_url: 'https://shopee.co.id/product/59763733/8378258321',
    image_url: '/assets/products/makeup/wardah-lip-cream.webp',
  },
  {
    id: 'mk-6',
    category: 'Lip Cream',
    brand: 'Wardah',
    product_name: 'Exclusive Matte Lip Cream',
    shade_name: '07 Hello Ruby',
    shade_hex: '#db0121',
    undertone: 'Cool',
    skin_depth: 'All',
    seasons: 'True Winter',
    feature: '',
    price: 60000,
    shopee_url: 'https://shopee.co.id/product/59763733/8378258321',
    image_url: '/assets/products/makeup/wardah-lip-cream.webp',
  },
  {
    id: 'mk-7',
    category: 'Lip Cream',
    brand: 'Wardah',
    product_name: 'Exclusive Matte Lip Cream',
    shade_name: '26 Pink A Boo',
    shade_hex: '#cc6a69',
    undertone: 'Cool',
    skin_depth: 'All',
    seasons: 'Bright Winter',
    feature: '',
    price: 60000,
    shopee_url: 'https://shopee.co.id/product/59763733/8378258321',
    image_url: '/assets/products/makeup/wardah-lip-cream.webp',
  },
  {
    id: 'mk-8',
    category: 'Lip Cream',
    brand: 'Wardah',
    product_name: 'Exclusive Matte Lip Cream',
    shade_name: '03 See You Latte',
    shade_hex: '#a86f5c',
    undertone: 'Warm-Neutral',
    skin_depth: 'All',
    seasons: 'Soft Autumn',
    feature: '',
    price: 60000,
    shopee_url: 'https://shopee.co.id/product/59763733/8378258321',
    image_url: '/assets/products/makeup/wardah-lip-cream.webp',
  },
  {
    id: 'mk-9',
    category: 'Lip Cream',
    brand: 'Hanasui',
    product_name: 'Mattedorable Lipcream',
    shade_name: '14 Dusty',
    shade_hex: '#c27c93',
    undertone: 'Cool-Neutral',
    skin_depth: 'All',
    seasons: 'Light Summer',
    feature: '',
    price: 21500,
    shopee_url: 'https://shopee.co.id/HANASUI-Mattedorable-Lip-Cream-4g-i.102101116.7039084612',
    image_url: '/assets/products/makeup/hanasui-lip-cream.png',
  },
  {
    id: 'mk-10',
    category: 'Lip Cream',
    brand: 'Hanasui',
    product_name: 'Mattedorable Lipcream',
    shade_name: '05 Classy',
    shade_hex: '#9a4a3c',
    undertone: 'Warm-Neutral',
    skin_depth: 'All',
    seasons: 'Deep Autumn',
    feature: '',
    price: 21500,
    shopee_url: 'https://shopee.co.id/HANASUI-Mattedorable-Lip-Cream-4g-i.102101116.7039084612',
    image_url: '/assets/products/makeup/hanasui-lip-cream.png',
  },
  {
    id: 'mk-11',
    category: 'Lip Cream',
    brand: 'Implora',
    product_name: 'Urban Lip Cream Matte',
    shade_name: '01 Dusky Nude',
    shade_hex: '#b87a78',
    undertone: 'Cool-Neutral',
    skin_depth: 'All',
    seasons: 'Soft Summer',
    feature: '',
    price: 18500,
    shopee_url: 'https://shopee.co.id/IMPLORA-Urban-Lip-Cream-Matte-i.200270414.17112973894',
    image_url: '/assets/products/makeup/implora-lip-cream.jpg',
  },
  {
    id: 'mk-12',
    category: 'Lip Cream',
    brand: 'Implora',
    product_name: 'Urban Lip Cream Matte',
    shade_name: '02 Terracotta',
    shade_hex: '#b5593f',
    undertone: 'Warm',
    skin_depth: 'All',
    seasons: 'True Autumn',
    feature: '',
    price: 18500,
    shopee_url: 'https://shopee.co.id/IMPLORA-Urban-Lip-Cream-Matte-i.200270414.17112973894',
    image_url: '/assets/products/makeup/implora-lip-cream.jpg',
  },
  {
    id: 'mk-13',
    category: 'Lip Cream',
    brand: 'Emina',
    product_name: 'Creamatte Lip Cream',
    shade_name: 'MauveLous',
    shade_hex: '#a86a82',
    undertone: 'Cool-Neutral',
    skin_depth: 'All',
    seasons: 'Soft Summer',
    feature: '',
    price: 44000,
    shopee_url: 'https://shopee.co.id/Emina-Creamatte-Matte-Lip-Cream-15-Warna-Baru-Lipstik-Cair-i.80688875.6413833967',
    image_url: '/assets/products/makeup/emina-creamatte.jpg',
  },
  {
    id: 'mk-14',
    category: 'Lip Cream',
    brand: 'Emina',
    product_name: 'Creamatte Lip Cream',
    shade_name: 'Pumpkin Spice',
    shade_hex: '#b86a4c',
    undertone: 'Warm-Neutral',
    skin_depth: 'All',
    seasons: 'Soft Autumn',
    feature: '',
    price: 44000,
    shopee_url: 'https://shopee.co.id/Emina-Creamatte-Matte-Lip-Cream-15-Warna-Baru-Lipstik-Cair-i.80688875.6413833967',
    image_url: '/assets/products/makeup/emina-creamatte.jpg',
  },
  {
    id: 'mk-15',
    category: 'Lip Cream',
    brand: 'Emina',
    product_name: 'Creamatte Lip Cream',
    shade_name: 'Brick Chic',
    shade_hex: '#a8483a',
    undertone: 'Warm',
    skin_depth: 'All',
    seasons: 'True Autumn',
    feature: '',
    price: 44000,
    shopee_url: 'https://shopee.co.id/Emina-Creamatte-Matte-Lip-Cream-15-Warna-Baru-Lipstik-Cair-i.80688875.6413833967',
    image_url: '/assets/products/makeup/emina-creamatte.jpg',
  },
  // Lip Serum
  {
    id: 'mk-16',
    category: 'Lip Serum',
    brand: 'Glad2Glow',
    product_name: 'Brightening Lip Serum',
    shade_name: '01 Strawberry Glaze',
    shade_hex: '#e58fa0',
    undertone: 'Cool-Neutral',
    skin_depth: 'All',
    seasons: 'Light Summer',
    feature: '',
    price: 39000,
    shopee_url: 'https://shopee.co.id/GLAD2GLOW-BRIGHTENING-LIP-SERUM-i.1045272002.55050941394',
    image_url: '/assets/products/makeup/g2g-lip-serum.png',
  },
  {
    id: 'mk-17',
    category: 'Lip Serum',
    brand: 'Glad2Glow',
    product_name: 'Brightening Lip Serum',
    shade_name: '03 Berry Soda',
    shade_hex: '#b0425f',
    undertone: 'Cool',
    skin_depth: 'All',
    seasons: 'Soft Summer',
    feature: '',
    price: 39000,
    shopee_url: 'https://shopee.co.id/GLAD2GLOW-BRIGHTENING-LIP-SERUM-i.1045272002.55050941394',
    image_url: '/assets/products/makeup/g2g-lip-serum.png',
  },
  {
    id: 'mk-18',
    category: 'Lip Serum',
    brand: 'Glad2Glow',
    product_name: 'Brightening Lip Serum',
    shade_name: '02 Peach Pie',
    shade_hex: '#f0a07c',
    undertone: 'Warm',
    skin_depth: 'All',
    seasons: 'Light Spring',
    feature: '',
    price: 39000,
    shopee_url: 'https://shopee.co.id/GLAD2GLOW-BRIGHTENING-LIP-SERUM-i.1045272002.55050941394',
    image_url: '/assets/products/makeup/g2g-lip-serum.png',
  },
  // Blush
  {
    id: 'mk-19',
    category: 'Blush',
    brand: 'Wardah',
    product_name: 'Colorfit Cream Blush',
    shade_name: '02 Merry Mauve',
    shade_hex: '#e77179',
    undertone: 'Cool',
    skin_depth: 'All',
    seasons: 'Light Summer',
    feature: '',
    price: 48000,
    shopee_url: 'https://shopee.co.id/product/59763733/11150825741',
    image_url: '/assets/products/makeup/wardah-cream-blush.png',
  },
  {
    id: 'mk-20',
    category: 'Blush',
    brand: 'Wardah',
    product_name: 'Colorfit Cream Blush',
    shade_name: '03 Summer Peach',
    shade_hex: '#fd6f6b',
    undertone: 'Warm',
    skin_depth: 'All',
    seasons: 'Warm Spring',
    feature: '',
    price: 48000,
    shopee_url: 'https://shopee.co.id/product/59763733/11150825741',
    image_url: '/assets/products/makeup/wardah-cream-blush.png',
  },
  {
    id: 'mk-21',
    category: 'Blush',
    brand: 'Wardah',
    product_name: 'Colorfit Cream Blush',
    shade_name: '05 Peaceful Plum',
    shade_hex: '#c2676f',
    undertone: 'Cool',
    skin_depth: 'All',
    seasons: 'True Winter',
    feature: '',
    price: 48000,
    shopee_url: 'https://shopee.co.id/product/59763733/11150825741',
    image_url: '/assets/products/makeup/wardah-cream-blush.png',
  },
  {
    id: 'mk-22',
    category: 'Blush',
    brand: 'Wardah',
    product_name: 'Colorfit Cream Blush',
    shade_name: '06 Soulful Brick',
    shade_hex: '#dd6555',
    undertone: 'Warm',
    skin_depth: 'All',
    seasons: 'True Autumn',
    feature: '',
    price: 48000,
    shopee_url: 'https://shopee.co.id/product/59763733/11150825741',
    image_url: '/assets/products/makeup/wardah-cream-blush.png',
  },
  {
    id: 'mk-23',
    category: 'Blush',
    brand: 'Wardah',
    product_name: 'Colorfit Cream Blush',
    shade_name: '01 Sand Coral',
    shade_hex: '#eb8374',
    undertone: 'Warm',
    skin_depth: 'All',
    seasons: 'Light Spring',
    feature: '',
    price: 48000,
    shopee_url: 'https://shopee.co.id/product/59763733/11150825741',
    image_url: '/assets/products/makeup/wardah-cream-blush.png',
  },
  {
    id: 'mk-24',
    category: 'Blush',
    brand: 'Wardah',
    product_name: 'Colorfit Cream Blush',
    shade_name: '04 Ethereal Rose',
    shade_hex: '#e08ca0',
    undertone: 'Cool',
    skin_depth: 'All',
    seasons: 'Light Summer',
    feature: '',
    price: 48000,
    shopee_url: 'https://shopee.co.id/product/59763733/11150825741',
    image_url: '/assets/products/makeup/wardah-cream-blush.png',
  },
  {
    id: 'mk-25',
    category: 'Blush',
    brand: 'Hanasui',
    product_name: 'Next Level Bouncy Blush',
    shade_name: '02 Roseate',
    shade_hex: '#d98494',
    undertone: 'Neutral',
    skin_depth: 'All',
    seasons: 'Light Summer',
    feature: '',
    price: 39000,
    shopee_url: 'https://shopee.co.id/HANASUI-Next-Level-Bouncy-Blush-i.3025270.26131207172',
    image_url: '/assets/products/makeup/hanasui-bouncy-blush.jpg',
  },
  {
    id: 'mk-26',
    category: 'Blush',
    brand: 'Hanasui',
    product_name: 'Next Level Bouncy Blush',
    shade_name: '01 Sundaze',
    shade_hex: '#f08a5d',
    undertone: 'Warm',
    skin_depth: 'All',
    seasons: 'True Autumn',
    feature: '',
    price: 39000,
    shopee_url: 'https://shopee.co.id/HANASUI-Next-Level-Bouncy-Blush-i.3025270.26131207172',
    image_url: '/assets/products/makeup/hanasui-bouncy-blush.jpg',
  },
  {
    id: 'mk-27',
    category: 'Blush',
    brand: 'Hanasui',
    product_name: 'Perfect Cheek Blush & Go Powder',
    shade_name: '01 Pink',
    shade_hex: '#e8a0b4',
    undertone: 'Cool-Neutral',
    skin_depth: 'All',
    seasons: 'Light Summer',
    feature: '',
    price: 30000,
    shopee_url: 'https://shopee.co.id/Hanasui-Perfect-Cheek-Blush-i.4328902.19276072283',
    image_url: '/assets/products/makeup/hanasui-perfect-cheek.png',
  },
  {
    id: 'mk-28',
    category: 'Blush',
    brand: 'Emina',
    product_name: 'Cheeklit Cream Blush',
    shade_name: 'Peach',
    shade_hex: '#f5a58a',
    undertone: 'Warm',
    skin_depth: 'All',
    seasons: 'Light Spring',
    feature: '',
    price: 30000,
    shopee_url: 'https://shopee.co.id/Emina-Cheek-Lit-Cream-Blush-10-mL-Blush-On-Cream-Tahan-Lama-i.63983008.1055710080',
    image_url: '/assets/products/makeup/emina-cheeklit.jpg',
  },
  // Cushion
  {
    id: 'mk-29',
    category: 'Cushion',
    brand: 'Skintific',
    product_name: 'Cover All Perfect Cushion',
    shade_name: '01 Vanilla',
    shade_hex: '#f3d5c8',
    undertone: 'Cool',
    skin_depth: 'Kuning langsat',
    seasons: 'Light Summer',
    feature: '',
    price: 109000,
    shopee_url: 'https://shopee.co.id/SKINTIFIC-Cover-All-Perfect-Cushion-Cushion-Full-Coverage-Ringan-Oil-Control-Tahan-Lama-Menyamarkan-Pori-Noda-Cocok-untuk-Kulit-Berminyak-Normal-i.68111.21953304823',
    image_url: '/assets/products/makeup/skintific-cushion.png',
  },
  {
    id: 'mk-30',
    category: 'Cushion',
    brand: 'Skintific',
    product_name: 'Cover All Perfect Cushion',
    shade_name: '02 Ivory',
    shade_hex: '#ebcbb0',
    undertone: 'Neutral',
    skin_depth: 'Kuning langsat',
    seasons: 'Light Summer',
    feature: '',
    price: 109000,
    shopee_url: 'https://shopee.co.id/SKINTIFIC-Cover-All-Perfect-Cushion-Cushion-Full-Coverage-Ringan-Oil-Control-Tahan-Lama-Menyamarkan-Pori-Noda-Cocok-untuk-Kulit-Berminyak-Normal-i.68111.21953304823',
    image_url: '/assets/products/makeup/skintific-cushion.png',
  },
  {
    id: 'mk-31',
    category: 'Cushion',
    brand: 'Skintific',
    product_name: 'Cover All Perfect Cushion',
    shade_name: '03 Petal',
    shade_hex: '#e6c29f',
    undertone: 'Warm-Neutral',
    skin_depth: 'Sawo matang',
    seasons: 'Light Spring',
    feature: '',
    price: 109000,
    shopee_url: 'https://shopee.co.id/SKINTIFIC-Cover-All-Perfect-Cushion-Cushion-Full-Coverage-Ringan-Oil-Control-Tahan-Lama-Menyamarkan-Pori-Noda-Cocok-untuk-Kulit-Berminyak-Normal-i.68111.21953304823',
    image_url: '/assets/products/makeup/skintific-cushion.png',
  },
  {
    id: 'mk-32',
    category: 'Cushion',
    brand: 'Skintific',
    product_name: 'Cover All Perfect Cushion',
    shade_name: '04 Beige',
    shade_hex: '#c99a76',
    undertone: 'Neutral',
    skin_depth: 'Sawo matang',
    seasons: 'Soft Autumn',
    feature: '',
    price: 109000,
    shopee_url: 'https://shopee.co.id/SKINTIFIC-Cover-All-Perfect-Cushion-Cushion-Full-Coverage-Ringan-Oil-Control-Tahan-Lama-Menyamarkan-Pori-Noda-Cocok-untuk-Kulit-Berminyak-Normal-i.68111.21953304823',
    image_url: '/assets/products/makeup/skintific-cushion.png',
  },
  {
    id: 'mk-33',
    category: 'Cushion',
    brand: 'Glad2Glow',
    product_name: 'Perfect Cover Glow Cushion',
    shade_name: '00 Affogato',
    shade_hex: '#f1d6c8',
    undertone: 'Cool',
    skin_depth: 'Kuning langsat',
    seasons: 'Light Summer',
    feature: '',
    price: 69000,
    shopee_url: 'https://shopee.co.id/Glad2Glow-Perfect-Cover-Cushion-Natural-Matte-Finish-i.8077122.27909124499',
    image_url: '/assets/products/makeup/g2g-cushion.jpg',
  },
  {
    id: 'mk-34',
    category: 'Cushion',
    brand: 'Glad2Glow',
    product_name: 'Perfect Cover Glow Cushion',
    shade_name: '01 Buttercream',
    shade_hex: '#ecc9ac',
    undertone: 'Neutral-Warm',
    skin_depth: 'Kuning langsat',
    seasons: 'Light Spring',
    feature: '',
    price: 69000,
    shopee_url: 'https://shopee.co.id/Glad2Glow-Perfect-Cover-Cushion-Natural-Matte-Finish-i.8077122.27909124499',
    image_url: '/assets/products/makeup/g2g-cushion.jpg',
  },
  {
    id: 'mk-35',
    category: 'Cushion',
    brand: 'Glad2Glow',
    product_name: 'Perfect Cover Glow Cushion',
    shade_name: '05 Cinnamon',
    shade_hex: '#a8714f',
    undertone: 'Warm',
    skin_depth: 'Gelap',
    seasons: 'Deep Autumn',
    feature: '',
    price: 69000,
    shopee_url: 'https://shopee.co.id/Glad2Glow-Perfect-Cover-Cushion-Natural-Matte-Finish-i.8077122.27909124499',
    image_url: '/assets/products/makeup/g2g-cushion.jpg',
  },
  {
    id: 'mk-36',
    category: 'Cushion',
    brand: 'Wardah',
    product_name: 'Colorfit Perfect Glow Cushion',
    shade_name: '11C Pink Fair',
    shade_hex: '#f2d3c9',
    undertone: 'Cool',
    skin_depth: 'Kuning langsat',
    seasons: 'Light Summer',
    feature: '',
    price: 99000,
    shopee_url: 'https://shopee.co.id/Wardah-Colorfit-Perfect-Glow-Cushion-15-g-Tahan-Lama-Hingga-12-Jam-Dilengkapi-SPF-33-PA-Hasil-Akhir-Glowing-dan-Menyatu-Dengan-Warna-Kulit-High-Coverage-i.186214521.23566085075',
    image_url: '/assets/products/makeup/wardah-glow-cushion.png',
  },
  {
    id: 'mk-37',
    category: 'Cushion',
    brand: 'Wardah',
    product_name: 'Colorfit Perfect Glow Cushion',
    shade_name: '21C Shell',
    shade_hex: '#eccbbd',
    undertone: 'Cool',
    skin_depth: 'Kuning langsat',
    seasons: 'Light Summer',
    feature: '',
    price: 99000,
    shopee_url: 'https://shopee.co.id/Wardah-Colorfit-Perfect-Glow-Cushion-15-g-Tahan-Lama-Hingga-12-Jam-Dilengkapi-SPF-33-PA-Hasil-Akhir-Glowing-dan-Menyatu-Dengan-Warna-Kulit-High-Coverage-i.186214521.23566085075',
    image_url: '/assets/products/makeup/wardah-glow-cushion.png',
  },
  {
    id: 'mk-38',
    category: 'Cushion',
    brand: 'Wardah',
    product_name: 'Colorfit Cloud Cushion',
    shade_name: '22N Light Ivory',
    shade_hex: '#e9c9b0',
    undertone: 'Neutral-Cool',
    skin_depth: 'Kuning langsat',
    seasons: 'Light Summer',
    feature: '',
    price: 110000,
    shopee_url: 'https://shopee.co.id/Wardah-Colorfit-Perfect-Glow-Cushion-Full-Pack-Refill-Pack-Perfect-Glow-Cushion-i.123172907.19926364348',
    image_url: '/assets/products/makeup/wardah-cloud-cushion.webp',
  },
  {
    id: 'mk-39',
    category: 'Cushion',
    brand: 'Wardah',
    product_name: 'Colorfit Cloud Cushion',
    shade_name: '32N Natural Beige',
    shade_hex: '#d3a883',
    undertone: 'Neutral',
    skin_depth: 'Sawo matang',
    seasons: 'Soft Autumn',
    feature: '',
    price: 110000,
    shopee_url: 'https://shopee.co.id/Wardah-Colorfit-Perfect-Glow-Cushion-Full-Pack-Refill-Pack-Perfect-Glow-Cushion-i.123172907.19926364348',
    image_url: '/assets/products/makeup/wardah-cloud-cushion.webp',
  },
  // Foundation
  {
    id: 'mk-40',
    category: 'Foundation',
    brand: 'Maybelline',
    product_name: 'Fit Me Matte + Poreless Foundation',
    shade_name: '120 Classic Ivory',
    shade_hex: '#e8c6ad',
    undertone: 'Neutral-Cool',
    skin_depth: 'Kuning langsat',
    seasons: 'Light Summer',
    feature: '',
    price: 113000,
    shopee_url: 'https://shopee.co.id/product/62582411/1022858222',
    image_url: '/assets/products/makeup/maybelline-fitme.webp',
  },
  {
    id: 'mk-41',
    category: 'Foundation',
    brand: 'Maybelline',
    product_name: 'Fit Me Matte + Poreless Foundation',
    shade_name: '220 Natural Beige',
    shade_hex: '#e4b48b',
    undertone: 'Neutral-Warm',
    skin_depth: 'Sawo matang',
    seasons: 'Warm Spring',
    feature: '',
    price: 113000,
    shopee_url: 'https://shopee.co.id/product/62582411/1022858222',
    image_url: '/assets/products/makeup/maybelline-fitme.webp',
  },
  {
    id: 'mk-42',
    category: 'Foundation',
    brand: 'Maybelline',
    product_name: 'Fit Me Matte + Poreless Foundation',
    shade_name: '128 Warm Nude',
    shade_hex: '#e5b183',
    undertone: 'Warm',
    skin_depth: 'Sawo matang',
    seasons: 'Soft Autumn',
    feature: '',
    price: 113000,
    shopee_url: 'https://shopee.co.id/product/62582411/1022858222',
    image_url: '/assets/products/makeup/maybelline-fitme.webp',
  },
  {
    id: 'mk-43',
    category: 'Foundation',
    brand: 'Wardah',
    product_name: 'Colorfit Velvet Powder Foundation',
    shade_name: '11C Pink Fair',
    shade_hex: '#f0d0c4',
    undertone: 'Cool',
    skin_depth: 'Kuning langsat',
    seasons: 'Light Summer',
    feature: '',
    price: 65000,
    shopee_url: 'https://shopee.co.id/Wardah-Colorfit-Velvet-Powder-Foundation-Spf20-Bedak-Padat-Tahan-Lama-Hingga-12-Jam-Hasil-Matte-Coverage-Natural-Makeup-Cocok-Dipakai-dengan-Cushion-i.115869562.20458576762',
    image_url: '/assets/products/makeup/wardah-velvet-powder.png',
  },
];

export const DEFAULT_MAKEUP_PRODUCTS: MakeupProduct[] =
  RAW_DEFAULT_MAKEUP_PRODUCTS.map(enrichMakeupProduct);

// Robust CSV line parser handling quoted fields
export function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parsePriceValue(raw: string): number {
  const cleaned = String(raw || '').replace(/[^\d]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function parseStockStatus(raw: string): ProductStockStatus {
  const s = (raw || '').toLowerCase().trim();
  if (s === 'habis' || s === 'out_of_stock' || s === 'kosong') return 'habis';
  if (s === 'link_rusak' || s === 'broken' || s === 'rusak') return 'link_rusak';
  return 'tersedia';
}

// Parses user-supplied CSV with columns:
// category, brand, product_name, shade_name, shade_hex, undertone, skin_depth, seasons, feature, price, shopee_url, image_url, [stock_status, last_checked]
export function parseMakeupCsv(csvText: string): MakeupProduct[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const idx = (name: string) => headers.indexOf(name);

  const items: MakeupProduct[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 4) continue;
    const get = (col: string) => {
      const k = idx(col);
      return k >= 0 && k < cols.length ? cols[k] : '';
    };
    const product_name = get('product_name');
    const brand = get('brand');
    if (!product_name && !brand) continue;

    const rawUrl = get('product_url') || get('shopee_url');
    items.push(
      enrichMakeupProduct({
        id: `csv-mk-${i}`,
        category: get('category') || 'Lip Cream',
        brand,
        product_name,
        shade_name: get('shade_name') || get('color_name'),
        shade_hex: get('shade_hex') || get('color_hex') || '#d89ca8',
        undertone: get('undertone') || 'Neutral',
        skin_depth: get('skin_depth') || 'All',
        seasons: get('seasons') || get('compatible_seasons'),
        feature: get('feature'),
        price: parsePriceValue(get('price')),
        shopee_url:
          rawUrl || shopeeSearch(`${brand} ${product_name} ${get('shade_name')}`),
        image_url: get('image_url'),
        stockStatus: parseStockStatus(get('stock_status') || get('stockstatus')),
        lastChecked: get('last_checked') || get('lastchecked') || DEFAULT_LAST_CHECKED,
      })
    );
  }
  return items;
}

function normalizeCategory(cat: string): {
  key: string;
  label: string;
  sectionKey: 'wajah' | 'mata' | 'pipi' | 'bibir';
} | null {
  const c = cat.toLowerCase().trim();
  if (c === 'foundation') return { key: 'foundation', label: 'Foundation', sectionKey: 'wajah' };
  if (c === 'cushion') return { key: 'cushion', label: 'Cushion', sectionKey: 'wajah' };
  if (c === 'powder' || c === 'bedak') return { key: 'powder', label: 'Powder', sectionKey: 'wajah' };
  if (c === 'eyeliner') return { key: 'eyeliner', label: 'Eyeliner', sectionKey: 'mata' };
  if (c === 'blush' || c === 'blush on') return { key: 'blush', label: 'Blush', sectionKey: 'pipi' };
  if (c === 'lip cream' || c === 'lipcream') return { key: 'lip_cream', label: 'Lip Cream', sectionKey: 'bibir' };
  if (c === 'lip tint' || c === 'liptint') return { key: 'lip_tint', label: 'Lip Tint', sectionKey: 'bibir' };
  if (c === 'lip serum' || c === 'lipserum') return { key: 'lip_serum', label: 'Lip Serum', sectionKey: 'bibir' };
  return null;
}

function scoreUndertoneMatch(productUndertone: string, targetUndertone: Undertone): number {
  const u = productUndertone.toLowerCase();
  const t = targetUndertone.toLowerCase();
  if (u === t) return 45;
  if (t === 'neutral') {
    if (u.includes('neutral')) return 38;
    return 15;
  }
  if (u.includes(t) && u.includes('neutral')) return 35;
  if (u === 'neutral') return 22;
  return 0;
}

function scoreSkinDepthMatch(productDepth: string, targetDepth: SkinDepth): number {
  const d = productDepth.toLowerCase().trim();
  if (!d || d === 'all' || d === 'semua') return 20;
  if (d === targetDepth.toLowerCase()) return 45;
  if (
    (targetDepth === 'Gelap' && d.includes('sawo')) ||
    (targetDepth === 'Kuning langsat' && d.includes('sawo')) ||
    (targetDepth === 'Sawo matang' && (d.includes('kuning') || d.includes('gelap')))
  ) {
    return 14;
  }
  return 0;
}

function scoreSeasonMatch(product: MakeupProduct, targetSeason: SeasonName): number {
  const ps = product.seasons.toLowerCase();
  const profile = SEASON_PROFILES[targetSeason];
  if (ps.includes(targetSeason.toLowerCase())) return 100;
  for (let i = 0; i < profile.relatedSeasons.length; i++) {
    if (ps.includes(profile.relatedSeasons[i].toLowerCase())) {
      return 70 - i * 10;
    }
  }
  if (product.compatibleSeasons.includes(targetSeason)) return 55;
  return 0;
}

function scoreOccasionMakeupFit(
  product: MakeupProduct,
  occasion?: OccasionId
): number {
  if (!occasion) return 0;
  const cat = product.category.toLowerCase();
  const text = `${product.product_name} ${product.shade_name}`.toLowerCase();

  if (occasion === 'Ngampus' || occasion === 'Daily') {
    let score = 0;
    if (cat.includes('lip serum') || cat.includes('lip tint')) score += 28;
    else if (cat.includes('cushion')) score += 24;
    else if (cat.includes('powder') || text.includes('powder')) score += 22;
    else if (cat.includes('blush')) score += 18;
    else if (cat.includes('lip cream')) score += 10;

    // Fresh natural everyday shades shine for campus; bold party reds/plums rank lower
    if (/rose|pink|nude|mauve|peach|strawberry|dusty|blush|latte|coral/i.test(text)) {
      score += 12;
    }
    if (/ruby|plum|brick|classy|fit me/i.test(text)) {
      score -= 22;
    }
    return score;
  }

  if (occasion === 'Party' || occasion === 'Wedding') {
    let score = 0;
    if (cat.includes('foundation') || cat.includes('cushion')) score += 22;
    if (cat.includes('lip cream')) score += 20;
    if (/ruby|plum|berry|mauve|brick|velvet|glow/i.test(text)) score += 14;
    return score;
  }

  if (occasion === 'Professional') {
    let score = 0;
    if (cat.includes('powder') || cat.includes('cushion')) score += 20;
    if (cat.includes('lip cream') || cat.includes('blush')) score += 16;
    if (/nude|mauve|rose|latte|dusty|velvet/i.test(text)) score += 12;
    if (/ruby/i.test(text)) score -= 12;
    return score;
  }

  if (occasion === 'Vacation' || occasion === 'Date night') {
    let score = 0;
    if (cat.includes('lip serum') || cat.includes('lip tint')) score += 24;
    if (cat.includes('powder') || cat.includes('blush')) score += 16;
    if (text.includes('fit me')) score -= 18;
    return score;
  }

  return 0;
}

export function getMakeupRecommendations(
  products: MakeupProduct[],
  season: SeasonName,
  skinDepth: SkinDepth,
  budgetId: BudgetTierId,
  statusOverrides?: Record<string, MakeupLiveOverride>,
  occasion?: OccasionId
): MatchedMakeupProduct[] {
  const profile = SEASON_PROFILES[season];
  const rule = SEASON_RULES[season];
  const budget = BUDGET_TIERS.find((b) => b.id === budgetId) ?? BUDGET_TIERS[0];
  const strictUnder100k = budgetId === 'under_100k';

  // Apply live Shopee stock & price overrides (keyed by product id or shopId.itemId)
  const effectiveProducts: MakeupProduct[] = products.map((p) => {
    const key = extractMakeupShopeeKey(p.productUrl || p.shopee_url);
    const ov = statusOverrides?.[p.id] ?? (key ? statusOverrides?.[key] : undefined);
    if (!ov) return p;
    return {
      ...p,
      price: typeof ov.price === 'number' && ov.price > 0 ? ov.price : p.price,
      stockStatus: ov.stockStatus,
      lastChecked: ov.lastChecked || p.lastChecked,
    };
  });

  // Group strictly season-compatible products by canonical category
  const grouped = new Map<
    string,
    {
      label: string;
      sectionKey: 'wajah' | 'mata' | 'pipi' | 'bibir';
      allCompatible: MakeupProduct[];
      availableCompatible: MakeupProduct[];
    }
  >();

  for (const item of effectiveProducts) {
    const norm = normalizeCategory(item.category);
    if (!norm) continue;

    // MANDATORY FILTER 1: Must belong to user's season
    if (!item.compatibleSeasons.includes(season)) continue;

    // MANDATORY FILTER 2: Strict under 100k budget cap when user chooses < Rp100rb
    if (strictUnder100k && item.price >= 100000) continue;

    // MANDATORY FILTER 3: Color makeup must NOT violate season avoidColors or intensity
    if (norm.sectionKey !== 'wajah') {
      if (isColorAvoidedForSeason(season, item.colorName, item.colorHex).avoided) {
        continue;
      }
      if (
        norm.sectionKey === 'mata' &&
        rule.makeupIntensity === 'soft' &&
        /hitam|black|jet/i.test(`${item.shade_name} ${item.product_name}`)
      ) {
        continue;
      }
    }

    const isAvailable = item.stockStatus === 'tersedia';
    const existing = grouped.get(norm.key);
    if (existing) {
      existing.allCompatible.push(item);
      if (isAvailable) existing.availableCompatible.push(item);
    } else {
      grouped.set(norm.key, {
        label: norm.label,
        sectionKey: norm.sectionKey,
        allCompatible: [item],
        availableCompatible: isAvailable ? [item] : [],
      });
    }
  }

  const orderedCategoryKeys =
    occasion === 'Ngampus' || occasion === 'Daily'
      ? ['cushion', 'foundation', 'powder', 'blush', 'lip_serum', 'lip_tint', 'lip_cream', 'eyeliner']
      : ['foundation', 'cushion', 'powder', 'eyeliner', 'blush', 'lip_cream', 'lip_tint', 'lip_serum'];

  const results: MatchedMakeupProduct[] = [];

  for (const key of orderedCategoryKeys) {
    const group = grouped.get(key);
    if (!group || group.availableCompatible.length === 0) continue;

    const scoreProduct = (product: MakeupProduct) => {
      const seasonScore = scoreSeasonMatch(product, season);
      const undertoneScore = scoreUndertoneMatch(product.undertone, profile.undertone);
      const depthScore = scoreSkinDepthMatch(product.skin_depth, skinDepth);
      const occasionScore = scoreOccasionMakeupFit(product, occasion);
      const hasDirectLinkBonus = isDirectProductUrl(product.productUrl) ? 12 : 0;
      const totalMatch =
        seasonScore + undertoneScore + depthScore + occasionScore + hasDirectLinkBonus;
      const withinBudget = strictUnder100k
        ? product.price < 100000
        : product.price <= budget.maxPrice;
      const inPreferredBand =
        product.price >= budget.minPrice &&
        (strictUnder100k ? product.price < 100000 : product.price <= budget.maxPrice);
      return { product, totalMatch, withinBudget, inPreferredBand };
    };

    // Check if the ideal top product (among all compatible) was unavailable/broken
    const allScored = group.allCompatible.map(scoreProduct).sort((a, b) => b.totalMatch - a.totalMatch);
    const idealTop = allScored[0]?.product;
    const idealWasUnavailable =
      idealTop && (idealTop.stockStatus !== 'tersedia' || !isDirectProductUrl(idealTop.productUrl));

    // Only pick from stockStatus === 'tersedia'
    const availableWithLink = group.availableCompatible.filter((p) =>
      isDirectProductUrl(p.productUrl)
    );
    const candidatePool =
      availableWithLink.length > 0 ? availableWithLink : group.availableCompatible;

    const scored = candidatePool.map(scoreProduct);

    let chosenProduct: MakeupProduct;
    let overBudget: boolean;
    let replacedFromName: string | undefined;

    if (idealWasUnavailable && idealTop) {
      // Substitute with the nearest available product of similar color!
      const nearestByColor = [...candidatePool].sort((a, b) => {
        const dA = hexDeltaE(idealTop.colorHex, a.colorHex);
        const dB = hexDeltaE(idealTop.colorHex, b.colorHex);
        return dA - dB;
      });
      chosenProduct = nearestByColor[0];
      overBudget = strictUnder100k
        ? chosenProduct.price >= 100000
        : chosenProduct.price > budget.maxPrice;
      replacedFromName = `${idealTop.brand} ${idealTop.product_name} (${idealTop.shade_name})`;
    } else {
      const withinBudgetItems = scored.filter((s) => s.withinBudget);
      if (withinBudgetItems.length > 0) {
        withinBudgetItems.sort((a, b) => {
          if (b.totalMatch !== a.totalMatch) return b.totalMatch - a.totalMatch;
          if (a.inPreferredBand !== b.inPreferredBand) return a.inPreferredBand ? -1 : 1;
          return a.product.price - b.product.price;
        });
        chosenProduct = withinBudgetItems[0].product;
        overBudget = false;
      } else {
        scored.sort((a, b) => {
          const diffA = a.product.price - budget.maxPrice;
          const diffB = b.product.price - budget.maxPrice;
          if (Math.abs(diffA - diffB) > 25000) return diffA - diffB;
          if (b.totalMatch !== a.totalMatch) return b.totalMatch - a.totalMatch;
          return diffA - diffB;
        });
        chosenProduct = scored[0].product;
        overBudget = chosenProduct.price > budget.maxPrice;
      }
    }

    results.push({
      product: chosenProduct,
      sectionKey: group.sectionKey,
      categoryLabel: group.label,
      overBudget,
      replacedFromName,
    });
  }

  return results;
}

/**
 * Returns 6-12 strictly season-compatible, occasion-fit, available makeup cards so the responsive grid
 * (2 cols mobile, 4 cols tablet, 6 cols laptop) is always well-balanced across Wajah, Pipi, and Bibir.
 */
export function getMakeupGridRecommendations(
  products: MakeupProduct[],
  season: SeasonName,
  skinDepth: SkinDepth,
  budgetId: BudgetTierId,
  maxItems = 12,
  statusOverrides?: Record<string, MakeupLiveOverride>,
  occasion?: OccasionId
): MatchedMakeupProduct[] {
  const core = getMakeupRecommendations(
    products,
    season,
    skinDepth,
    budgetId,
    statusOverrides,
    occasion
  );
  const pickedIds = new Set(core.map((m) => m.product.id));
  const profile = SEASON_PROFILES[season];
  const rule = SEASON_RULES[season];
  const budget = BUDGET_TIERS.find((b) => b.id === budgetId) ?? BUDGET_TIERS[0];
  const strictUnder100k = budgetId === 'under_100k';

  const extras: Array<{ item: MatchedMakeupProduct; score: number }> = [];

  for (const raw of products) {
    if (pickedIds.has(raw.id)) continue;
    const key = extractMakeupShopeeKey(raw.productUrl || raw.shopee_url);
    const ov = statusOverrides?.[raw.id] ?? (key ? statusOverrides?.[key] : undefined);
    const item: MakeupProduct = ov
      ? {
          ...raw,
          price: typeof ov.price === 'number' && ov.price > 0 ? ov.price : raw.price,
          stockStatus: ov.stockStatus,
          lastChecked: ov.lastChecked || raw.lastChecked,
        }
      : raw;

    if (item.stockStatus !== 'tersedia') continue;
    if (!item.compatibleSeasons.includes(season)) continue;
    if (strictUnder100k && item.price >= 100000) continue;

    const norm = normalizeCategory(item.category);
    if (!norm) continue;

    if (norm.sectionKey !== 'wajah') {
      if (isColorAvoidedForSeason(season, item.colorName, item.colorHex).avoided) continue;
      if (
        norm.sectionKey === 'mata' &&
        rule.makeupIntensity === 'soft' &&
        /hitam|black|jet/i.test(`${item.shade_name} ${item.product_name}`)
      ) {
        continue;
      }
    }

    const seasonScore = scoreSeasonMatch(item, season);
    const undertoneScore = scoreUndertoneMatch(item.undertone, profile.undertone);
    const depthScore = scoreSkinDepthMatch(item.skin_depth, skinDepth);
    const occasionScore = scoreOccasionMakeupFit(item, occasion);
    const directBonus = isDirectProductUrl(item.productUrl) ? 14 : 0;
    const inPreferredBand =
      item.price >= budget.minPrice &&
      (strictUnder100k ? item.price < 100000 : item.price <= budget.maxPrice);
    const budgetBonus = inPreferredBand
      ? 40
      : item.price <= budget.maxPrice
        ? 22
        : -30;

    extras.push({
      item: {
        product: item,
        sectionKey: norm.sectionKey,
        categoryLabel: norm.label,
        overBudget: strictUnder100k ? item.price >= 100000 : item.price > budget.maxPrice,
      },
      score: seasonScore + undertoneScore + depthScore + occasionScore + directBonus + budgetBonus,
    });
  }

  extras.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.product.price - b.item.product.price;
  });

  const combined = core.filter(
    (m) =>
      m.product.stockStatus === 'tersedia' &&
      (!strictUnder100k || m.product.price < 100000)
  );
  const targetCount = Math.max(6, maxItems);
  for (const entry of extras) {
    if (combined.length >= targetCount) break;
    if (entry.item.product.stockStatus !== 'tersedia') continue;
    combined.push(entry.item);
  }

  // Prefer multiples of 6 (6 or 12) when available so 2/4/6 grids have crisp full rows
  if (combined.length >= 12) return combined.slice(0, 12);
  if (combined.length >= 6) return combined.slice(0, 6);
  return combined;
}


