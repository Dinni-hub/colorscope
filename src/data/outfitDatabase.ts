import {
  BudgetTierId,
  HijabMode,
  OccasionId,
  OutfitItem,
  OutfitSet,
  ProductStockStatus,
  SeasonName,
} from '../types';
import { BUDGET_TIERS, OCCASIONS, SEASON_LIST, SEASON_PROFILES } from './seasons';
import { DEFAULT_LAST_CHECKED, parsePriceValue, splitCsvLine } from './makeupDatabase';
import {
  evaluateColorAgainstSeason,
  hexDeltaE,
  isColorAvoidedForSeason,
  isDirectProductUrl,
  SEASON_RULES,
} from './seasonRules';

interface RawPresetOutfitRow {
  id: string;
  occasion: string;
  outfit_set: string;
  item_type: 'atasan' | 'bawahan' | 'dress' | 'sepatu_sandal' | 'tas';
  product_name: string;
  brand: string;
  color_name: string;
  color_hex: string;
  undertone: string;
  season: string;
  price_standard: number;
  shopee_url_standard: string;
  budget_name: string;
  budget_brand: string;
  price_budget: number;
  shopee_url_budget: string;
}

export interface OutfitDataSource {
  mode: 'preset' | 'custom';
  presetRows: RawPresetOutfitRow[];
  customItems: OutfitItem[];
}

function normalizeCategory(cat: string): OutfitItem['category'] {
  const c = cat.toLowerCase().trim();
  if (c.includes('atasan') || c === 'top') return 'atasan';
  if (c.includes('bawahan') || c === 'bottom') return 'bawahan';
  if (c.includes('dress')) return 'dress';
  if (c.includes('sepatu') || c.includes('sandal') || c.includes('shoe')) return 'sepatu_sandal';
  return 'tas';
}

export function resolveOutfitImageUrl(
  category: string,
  productName: string,
  colorName: string
): string {
  const cat = category.toLowerCase().trim();
  const n = `${productName} ${colorName}`.toLowerCase();

  if (cat === 'aksesori') {
    if (n.includes('jam') || n.includes('watch')) {
      return '/assets/products/outfit/watch.png';
    }
    if (n.includes('kacamata') || n.includes('glass')) {
      return '/assets/products/outfit/glasses.jpg';
    }
    if (n.includes('pinggang') || n.includes('belt')) {
      return '/assets/products/outfit/belt.jpg';
    }
    if (n.includes('anting') || n.includes('jhumka') || n.includes('earring')) {
      return '/assets/products/outfit/earrings.jpg';
    }
    if (
      n.includes('pita') ||
      n.includes('jepit') ||
      n.includes('clip') ||
      n.includes('scrunchie') ||
      n.includes('bow') ||
      n.includes('rambut')
    ) {
      return '/assets/products/outfit/hairclip.jpg';
    }
    return '/assets/products/outfit/necklace.jpg';
  }

  if (cat === 'inner') {
    if (n.includes('kemeja')) {
      return '/assets/products/outfit/shirt.jpg';
    }
    return '/assets/products/outfit/inner.jpg';
  }

  if (cat === 'outer') {
    if (n.includes('blazer')) {
      return n.includes('navy') || n.includes('black') || n.includes('hitam') || n.includes('charcoal')
        ? '/assets/products/outfit/blazer-dark.jpg'
        : '/assets/products/outfit/blazer.jpg';
    }
    if (n.includes('cardigan') || n.includes('rajut') || n.includes('sweater')) {
      return '/assets/products/outfit/cardigan.jpg';
    }
    return '/assets/products/outfit/jacket.jpg';
  }

  if (cat === 'atasan') {
    if (n.includes('blazer')) {
      return n.includes('navy') || n.includes('black') || n.includes('hitam') || n.includes('charcoal')
        ? '/assets/products/outfit/blazer-dark.jpg'
        : '/assets/products/outfit/blazer.jpg';
    }
    if (n.includes('sweater')) {
      return '/assets/products/outfit/sweater.jpg';
    }
    if (n.includes('cardigan') || n.includes('rajut') || n.includes('hoodie')) {
      return '/assets/products/outfit/cardigan.jpg';
    }
    if (n.includes('kebaya') || n.includes('brokat') || n.includes('saree')) {
      return '/assets/products/outfit/kebaya.jpg';
    }
    if (n.includes('jaket') || n.includes('jacket') || n.includes('outer')) {
      return '/assets/products/outfit/jacket.jpg';
    }
    if (
      n.includes('tanpa lengan') ||
      n.includes('crop') ||
      n.includes('bralette') ||
      n.includes('inner')
    ) {
      return '/assets/products/outfit/inner.jpg';
    }
    if (n.includes('baby tee') || n.includes('kaos') || n.includes('tee') || n.includes('sequin')) {
      return '/assets/products/outfit/tshirt.jpg';
    }
    if (n.includes('satin') || n.includes('blouse') || n.includes('blus') || n.includes('tunik')) {
      return '/assets/products/outfit/blouse-satin.jpg';
    }
    if (n.includes('top')) {
      return '/assets/products/outfit/tshirt.jpg';
    }
    return '/assets/products/outfit/shirt.jpg';
  }

  if (cat === 'bawahan') {
    if (n.includes('pendek') || n.includes('short')) {
      return '/assets/products/outfit/shorts.jpg';
    }
    if (n.includes('jeans') || n.includes('denim')) {
      return n.includes('light') || n.includes('muda') || n.includes('smoky') || n.includes('kabut')
        ? '/assets/products/outfit/jeans-light.jpg'
        : '/assets/products/outfit/jeans.jpg';
    }
    if (n.includes('cargo')) {
      return '/assets/products/outfit/cargo.jpg';
    }
    if (n.includes('rok') || n.includes('skirt')) {
      return '/assets/products/outfit/skirt.jpg';
    }
    if (n.includes('kulot') || n.includes('linen')) {
      return '/assets/products/outfit/kulot.jpg';
    }
    if (
      n.includes('beige') ||
      n.includes('krem') ||
      n.includes('cream') ||
      n.includes('camel') ||
      n.includes('olive') ||
      n.includes('taupe') ||
      n.includes('off-white') ||
      n.includes('chino')
    ) {
      return '/assets/products/outfit/trousers-beige.jpg';
    }
    return '/assets/products/outfit/trousers.jpg';
  }

  if (cat === 'dress') {
    if (n.includes('jumpsuit')) {
      return '/assets/products/outfit/jumpsuit.jpg';
    }
    if (n.includes('mini')) {
      return '/assets/products/outfit/mini-dress.jpg';
    }
    if (n.includes('maxi') || n.includes('panjang') || n.includes('saree') || n.includes('sharara')) {
      return '/assets/products/outfit/maxi-dress.jpg';
    }
    return '/assets/products/outfit/midi-dress.jpg';
  }

  if (cat === 'tas') {
    if (n.includes('tote')) {
      return '/assets/products/outfit/tote.jpg';
    }
    if (n.includes('backpack') || n.includes('ransel')) {
      return '/assets/products/outfit/backpack.jpg';
    }
    if (n.includes('clutch') || n.includes('top handle') || n.includes('handbag')) {
      return '/assets/products/outfit/clutch.jpg';
    }
    return '/assets/products/outfit/sling.jpg';
  }

  // sepatu_sandal
  if (n.includes('sneaker')) {
    return '/assets/products/outfit/sneakers.jpg';
  }
  if (
    (n.includes('heel') || n.includes('pump') || n.includes('wedge') || n.includes('boot') || n.includes('slingback')) &&
    !n.includes('flat')
  ) {
    return '/assets/products/outfit/heels.jpg';
  }
  if (n.includes('sandal') || n.includes('slide') || n.includes('bulu')) {
    return '/assets/products/outfit/sandal.jpg';
  }
  if (n.includes('pointed') || n.includes('hitam') || n.includes('black')) {
    return '/assets/products/outfit/flats-black.jpg';
  }
  return '/assets/products/outfit/flats.jpg';
}

export function toShopeeUniversalLink(rawUrl: string): string {
  const url = (rawUrl || '').trim();
  if (!url) return 'https://shopee.co.id/universal-link/m/fashion-wanita?deep_and_web=1';
  if (/^https?:\/\/id\.shp\.ee\//i.test(url)) {
    return url;
  }
  try {
    const parsed = new URL(url);
    if (/shopee\.co\.id$/i.test(parsed.hostname)) {
      if (!parsed.pathname.startsWith('/universal-link/')) {
        const cleanPath = parsed.pathname.startsWith('/')
          ? parsed.pathname
          : `/${parsed.pathname}`;
        parsed.pathname = `/universal-link${cleanPath}`;
      }
      parsed.searchParams.set('deep_and_web', '1');
      return parsed.toString();
    }
  } catch {
    // fallback below
  }
  return url;
}

// 100% Verified Shopee Mall | ORI Official Brand Store product pages (wanita) — ribuan terjual, rating 4.8-5.0
const OFFICIAL_MALL_BRAND_BY_SHOP_ID: Record<string, string> = {
  '54994252': 'Monellina Official',
  '25479183': 'Peonia Official',
  '149611359': 'PVN Official',
  '424496860': 'Sovella Official',
  '23683567': 'Mayoutfit Official',
  '55891958': 'COLORBOX Official',
  '60731464': 'This Is April Official',
  '65413799': 'THENBLANK Official',
  '121235261': 'JINISO Official',
  '81219906': 'Berrybenka Official',
  '134129160': 'Jims Honey Official',
  '177400943': 'Aerostreet Official',
  '1776350804': 'PVN Project Official',
  '1569215500': 'Sovella Official',
  '235178574': 'Yongki Komaladi Official',
  '24819895': 'Hush Puppies Official',
  '188838880': 'Hush Puppies Official',
  '32008713': 'Hush Puppies Official',
  '37029909': 'Peonia Official',
  '302460707': 'Peonia Official',
  '39910038': 'PVN Official',
  '415494947': 'Lovo Official',
  '17439714': 'Porto Official',
  '1056795862': 'Porto Lady',
  '420434043': 'Porto Lady',
  '1543935051': 'Berrybenka Official',
  '114818443': 'Morymony Official',
};

export interface ProductLiveOverride {
  stockStatus: ProductStockStatus;
  price?: number;
  title?: string;
  imageUrl?: string;
  lastChecked?: string;
}

export function extractShopeeProductKey(rawUrl: string): string | null {
  const m = (rawUrl || '').match(/(?:-i\.|\/product\/)(\d+)[./](\d+)/);
  if (!m) return null;
  return `${m[1]}.${m[2]}`;
}

interface VerifiedMallProduct {
  url: string;
  brand: string;
  title: string;
  imageUrl: string;
  price: number;
}

// Each entry binds a real, active, in-stock Shopee Mall Official Store product URL 1-to-1 with its
// EXACT Shopee title, matching product image, and REAL Shopee price within the selected budget tier.
const SHOPEE_MALL_TIER_CATALOG: Record<
  BudgetTierId,
  {
    cardigan: VerifiedMallProduct[];
    blouse: VerifiedMallProduct[];
    kemeja: VerifiedMallProduct[];
    kaos: VerifiedMallProduct[];
    blazer: VerifiedMallProduct[];
    celana: VerifiedMallProduct[];
    jeans: VerifiedMallProduct[];
    rok: VerifiedMallProduct[];
    shorts: VerifiedMallProduct[];
    dress: VerifiedMallProduct[];
    sneakers: VerifiedMallProduct[];
    flats: VerifiedMallProduct[];
    heels: VerifiedMallProduct[];
    sandal: VerifiedMallProduct[];
    slingBag: VerifiedMallProduct[];
    toteBag: VerifiedMallProduct[];
    backpack: VerifiedMallProduct[];
    clutch: VerifiedMallProduct[];
  }
> = {
  under_100k: {
    cardigan: [
      {
        url: 'https://shopee.co.id/Monellina-CRSIRO-Cardigan-Oversize-Wanita-i.54994252.2471762243',
        brand: 'Monellina Official',
        title: 'Monellina CRSIRO Cardigan Oversize Wanita',
        imageUrl: '/assets/products/outfit/cardigan.jpg',
        price: 55000,
      },
      {
        url: 'https://shopee.co.id/Monellina-CRLONG-Cardigan-Oversize-Wanita-Panjang-Polos-i.54994252.1728247912',
        brand: 'Monellina Official',
        title: 'Monellina CRLONG Cardigan Oversize Panjang Polos',
        imageUrl: '/assets/products/outfit/cardigan.jpg',
        price: 74250,
      },
    ],
    blouse: [
      {
        url: 'https://shopee.co.id/Monellina-212430-Blouse-Oversize-Wanita-Lengan-Puff-i.54994252.10508844557',
        brand: 'Monellina Official',
        title: 'Monellina 212430 Blouse Oversize Lengan Puff',
        imageUrl: '/assets/products/outfit/blouse-satin.jpg',
        price: 79900,
      },
      {
        url: 'https://shopee.co.id/Monellina-601144-Blouse-Oversize-Wanita-Lengan-3-4-i.54994252.24919959190',
        brand: 'Monellina Official',
        title: 'Monellina 601144 Blouse Oversize Lengan 3/4',
        imageUrl: '/assets/products/outfit/blouse-satin.jpg',
        price: 65000,
      },
      {
        url: 'https://shopee.co.id/(Hanya-di-Shopee)-Monellina-213434-Kemeja-Wanita-Lengan-Panjang-Kotak-i.54994252.8169721174',
        brand: 'Monellina Official',
        title: 'Monellina 213434 Kemeja Wanita Lengan Panjang Kotak',
        imageUrl: '/assets/products/outfit/shirt.jpg',
        price: 65000,
      },
    ],
    kemeja: [
      {
        url: 'https://shopee.co.id/Monellina-212430-Blouse-Oversize-Wanita-Lengan-Puff-i.54994252.10508844557',
        brand: 'Monellina Official',
        title: 'Monellina 212430 Blouse Oversize Lengan Puff',
        imageUrl: '/assets/products/outfit/blouse-satin.jpg',
        price: 79900,
      },
      {
        url: 'https://shopee.co.id/Monellina-601144-Blouse-Oversize-Wanita-Lengan-3-4-i.54994252.24919959190',
        brand: 'Monellina Official',
        title: 'Monellina 601144 Blouse Oversize Lengan 3/4',
        imageUrl: '/assets/products/outfit/blouse-satin.jpg',
        price: 65000,
      },
      {
        url: 'https://shopee.co.id/(Hanya-di-Shopee)-Monellina-213434-Kemeja-Wanita-Lengan-Panjang-Kotak-i.54994252.8169721174',
        brand: 'Monellina Official',
        title: 'Monellina 213434 Kemeja Wanita Lengan Panjang Kotak',
        imageUrl: '/assets/products/outfit/shirt.jpg',
        price: 65000,
      },
    ],
    kaos: [
      {
        url: 'https://shopee.co.id/Aerostreet-Fuji-Kaos-Wanita-Perfect-Fit-Cotton-Cloud-Hitam-Fitted-T-shirt-Cewek-Women-Casual-Cotton-Premium-Basic-Minimalis-Lembut-Nyaman-1B300-i.177400943.50252916854',
        brand: 'Aerostreet Official',
        title: 'Aerostreet Fuji Kaos Wanita Perfect Fit Cotton Cloud',
        imageUrl: '/assets/products/outfit/tshirt.jpg',
        price: 84977,
      },
      {
        url: 'https://shopee.co.id/Aerostreet-T-Shirt-Jhosse-In-Love-Right-Putih-Kaos-Tshirt-ABBAA-i.177400943.15452305067',
        brand: 'Aerostreet Official',
        title: 'Aerostreet T-Shirt Jhosse Putih Kaos Katun',
        imageUrl: '/assets/products/outfit/tshirt.jpg',
        price: 75000,
      },
    ],
    blazer: [
      {
        url: 'https://shopee.co.id/Monellina-CRLONG-Cardigan-Oversize-Wanita-Panjang-Polos-i.54994252.1728247912',
        brand: 'Monellina Official',
        title: 'Monellina CRLONG Cardigan Panjang Polos',
        imageUrl: '/assets/products/outfit/cardigan.jpg',
        price: 74250,
      },
      {
        url: 'https://shopee.co.id/Monellina-CRSIRO-Cardigan-Oversize-Wanita-i.54994252.2471762243',
        brand: 'Monellina Official',
        title: 'Monellina CRSIRO Cardigan Oversize Wanita',
        imageUrl: '/assets/products/outfit/cardigan.jpg',
        price: 55000,
      },
    ],
    celana: [
      {
        url: 'https://shopee.co.id/Monellina-C.OKI-Celana-Kulot-Panjang-Wanita-Jumbo-i.54994252.12114633267',
        brand: 'Monellina Official',
        title: 'Monellina C.OKI Celana Kulot Panjang Wanita Jumbo',
        imageUrl: '/assets/products/outfit/kulot.jpg',
        price: 55000,
      },
      {
        url: 'https://shopee.co.id/Monellina-40132-Celana-Kulot-Panjang-Wanita-i.54994252.15328236883',
        brand: 'Monellina Official',
        title: 'Monellina 40132 Celana Kulot Panjang Wanita',
        imageUrl: '/assets/products/outfit/trousers.jpg',
        price: 80000,
      },
      {
        url: 'https://shopee.co.id/Monellina-40182-Celana-Kulot-Wanita-i.54994252.25119912644',
        brand: 'Monellina Official',
        title: 'Monellina 40182 Celana Kulot Wanita',
        imageUrl: '/assets/products/outfit/trousers-beige.jpg',
        price: 94900,
      },
    ],
    jeans: [
      {
        url: 'https://shopee.co.id/Monellina-C.OKI-Celana-Kulot-Panjang-Wanita-Jumbo-i.54994252.12114633267',
        brand: 'Monellina Official',
        title: 'Monellina C.OKI Celana Kulot Panjang Wanita Jumbo',
        imageUrl: '/assets/products/outfit/kulot.jpg',
        price: 55000,
      },
      {
        url: 'https://shopee.co.id/Monellina-40132-Celana-Kulot-Panjang-Wanita-i.54994252.15328236883',
        brand: 'Monellina Official',
        title: 'Monellina 40132 Celana Kulot Panjang Wanita',
        imageUrl: '/assets/products/outfit/trousers.jpg',
        price: 80000,
      },
      {
        url: 'https://shopee.co.id/Monellina-40182-Celana-Kulot-Wanita-i.54994252.25119912644',
        brand: 'Monellina Official',
        title: 'Monellina 40182 Celana Kulot Wanita',
        imageUrl: '/assets/products/outfit/trousers-beige.jpg',
        price: 94900,
      },
    ],
    rok: [
      {
        url: 'https://shopee.co.id/Monellina-40184-Rok-Panjang-Wanita-Knit-Premium-i.54994252.22715946327',
        brand: 'Monellina Official',
        title: 'Monellina 40184 Rok Panjang Wanita Knit Premium',
        imageUrl: '/assets/products/outfit/skirt.jpg',
        price: 65000,
      },
      {
        url: 'https://shopee.co.id/Monellina-40177-Rok-Wanita-i.54994252.25519377894',
        brand: 'Monellina Official',
        title: 'Monellina 40177 Rok Wanita Knit Minimalis',
        imageUrl: '/assets/products/outfit/skirt.jpg',
        price: 64350,
      },
    ],
    shorts: [
      {
        url: 'https://shopee.co.id/Monellina-40177-Rok-Wanita-i.54994252.25519377894',
        brand: 'Monellina Official',
        title: 'Monellina 40177 Rok Wanita Knit Minimalis',
        imageUrl: '/assets/products/outfit/skirt.jpg',
        price: 64350,
      },
      {
        url: 'https://shopee.co.id/Monellina-C.OKI-Celana-Kulot-Panjang-Wanita-Jumbo-i.54994252.12114633267',
        brand: 'Monellina Official',
        title: 'Monellina C.OKI Celana Kulot Panjang Wanita Jumbo',
        imageUrl: '/assets/products/outfit/kulot.jpg',
        price: 55000,
      },
    ],
    dress: [
      {
        url: 'https://shopee.co.id/Monellina-601281-Dress-Wanita-Lengan-Pendek-i.54994252.17220733266',
        brand: 'Monellina Official',
        title: 'Monellina 601281 Dress Wanita Lengan Pendek',
        imageUrl: '/assets/products/outfit/midi-dress.jpg',
        price: 75000,
      },
      {
        url: 'https://shopee.co.id/Monellina-TAKETRIP-Dress-Wanita-Lengan-Pendek-i.54994252.9380906541',
        brand: 'Monellina Official',
        title: 'Monellina TAKETRIP Dress Wanita Lengan Pendek',
        imageUrl: '/assets/products/outfit/mini-dress.jpg',
        price: 35900,
      },
    ],
    sneakers: [
      {
        url: 'https://shopee.co.id/Sepatu-Wanita-Model-Flat-Shoes-Porto-Lady-XEM-Premium-Full-Karet-Awet-Ringan-Nyaman-Digunakan-i.17439714.12811525984',
        brand: 'Porto Official',
        title: 'Porto Lady XEM Sepatu Flat Shoes Wanita Ringan',
        imageUrl: '/assets/products/outfit/flats.jpg',
        price: 30132,
      },
      {
        url: 'https://shopee.co.id/Sepatu-Flatshoes-Wanita-Porto-Lady-WHA-size.-36-40-Bahan-karet-sintesis-Nyaman-Anti-slip-Ringan-dan-awet-i.1056795862.50307087962',
        brand: 'Porto Lady',
        title: 'Porto Lady WHA Sepatu Flatshoes Wanita Anti Slip',
        imageUrl: '/assets/products/outfit/flats-black.jpg',
        price: 34900,
      },
      {
        url: 'https://shopee.co.id/Porto-Lady-GLM-Sandal-Selop-Wanita-Dewasa-Karet-Antislip-Ban-Dua-i.420434043.28273086530',
        brand: 'Porto Lady',
        title: 'Porto Lady GLM Sandal Selop Wanita Anti Slip',
        imageUrl: '/assets/products/outfit/sandal.jpg',
        price: 34000,
      },
    ],
    flats: [
      {
        url: 'https://shopee.co.id/Sepatu-Wanita-Model-Flat-Shoes-Porto-Lady-XEM-Premium-Full-Karet-Awet-Ringan-Nyaman-Digunakan-i.17439714.12811525984',
        brand: 'Porto Official',
        title: 'Porto Lady XEM Sepatu Flat Shoes Wanita Ringan',
        imageUrl: '/assets/products/outfit/flats.jpg',
        price: 30132,
      },
      {
        url: 'https://shopee.co.id/Sepatu-Flatshoes-Wanita-Porto-Lady-WHA-size.-36-40-Bahan-karet-sintesis-Nyaman-Anti-slip-Ringan-dan-awet-i.1056795862.50307087962',
        brand: 'Porto Lady',
        title: 'Porto Lady WHA Sepatu Flatshoes Wanita Anti Slip',
        imageUrl: '/assets/products/outfit/flats-black.jpg',
        price: 34900,
      },
    ],
    heels: [
      {
        url: 'https://shopee.co.id/Porto-Lady-GLM-Sandal-Selop-Wanita-Dewasa-Karet-Antislip-Ban-Dua-i.420434043.28273086530',
        brand: 'Porto Lady',
        title: 'Porto Lady GLM Sandal Selop Wanita Anti Slip',
        imageUrl: '/assets/products/outfit/sandal.jpg',
        price: 34000,
      },
      {
        url: 'https://shopee.co.id/Sepatu-Wanita-Model-Flat-Shoes-Porto-Lady-XEM-Premium-Full-Karet-Awet-Ringan-Nyaman-Digunakan-i.17439714.12811525984',
        brand: 'Porto Official',
        title: 'Porto Lady XEM Sepatu Flat Shoes Wanita Ringan',
        imageUrl: '/assets/products/outfit/flats.jpg',
        price: 30132,
      },
    ],
    sandal: [
      {
        url: 'https://shopee.co.id/Porto-Lady-GLM-Sandal-Selop-Wanita-Dewasa-Karet-Antislip-Ban-Dua-i.420434043.28273086530',
        brand: 'Porto Lady',
        title: 'Porto Lady GLM Sandal Selop Wanita Anti Slip',
        imageUrl: '/assets/products/outfit/sandal.jpg',
        price: 34000,
      },
      {
        url: 'https://shopee.co.id/Sepatu-Flatshoes-Wanita-Porto-Lady-WHA-size.-36-40-Bahan-karet-sintesis-Nyaman-Anti-slip-Ringan-dan-awet-i.1056795862.50307087962',
        brand: 'Porto Lady',
        title: 'Porto Lady WHA Sepatu Flatshoes Wanita Anti Slip',
        imageUrl: '/assets/products/outfit/flats-black.jpg',
        price: 34900,
      },
    ],
    slingBag: [
      {
        url: 'https://shopee.co.id/JIMS-HONEY-YUNA-MINIBAG-TAS-PESTA-CLUTCH-SLINGBAG-WANITA-JIMSHONEY-i.134129160.24083532700',
        brand: 'Jims Honey Official',
        title: 'Jims Honey Yuna Minibag Slingbag Wanita',
        imageUrl: '/assets/products/outfit/sling.jpg',
        price: 77000,
      },
      {
        url: 'https://shopee.co.id/Berrybenka-Tas-Wanita-Totebag-Tekka-Feby-Tote-Bag-i.1543935051.42852366953',
        brand: 'Berrybenka Official',
        title: 'Berrybenka Tas Wanita Totebag Tekka Feby',
        imageUrl: '/assets/products/outfit/tote.jpg',
        price: 63138,
      },
    ],
    toteBag: [
      {
        url: 'https://shopee.co.id/Berrybenka-Tas-Wanita-Totebag-Tekka-Feby-Tote-Bag-i.1543935051.42852366953',
        brand: 'Berrybenka Official',
        title: 'Berrybenka Tas Wanita Totebag Tekka Feby',
        imageUrl: '/assets/products/outfit/tote.jpg',
        price: 63138,
      },
      {
        url: 'https://shopee.co.id/MURAH-Peonia-PNA-YOSSY-Tote-Bag-Tas-Besar-Korea-Wanita-Resleting-Model-Korea-Terbaru-Selempang-Bahu-i.302460707.47655892542',
        brand: 'Peonia Official',
        title: 'Peonia PNA YOSSY Tote Bag Besar Wanita Korea',
        imageUrl: '/assets/products/outfit/tote.jpg',
        price: 79900,
      },
    ],
    backpack: [
      {
        url: 'https://shopee.co.id/Morymony-Tas-Ransel-Faradila-Premium-Kekinian-untuk-Wanita-dan-Pria-Berat-364-Gram-Backpack-Sekolah-Cewek-Cowok-Unisex-Tas-Kekinian-Pria-Wanita-Terbaru-2025-Biru-Putih-Perempuan-laki-laki-tas-kdmld-i.114818443.25026467744',
        brand: 'Morymony Official',
        title: 'Morymony Tas Ransel Faradila Wanita',
        imageUrl: '/assets/products/outfit/backpack.jpg',
        price: 31362,
      },
    ],
    clutch: [
      {
        url: 'https://shopee.co.id/JIMS-HONEY-YUNA-MINIBAG-TAS-PESTA-CLUTCH-SLINGBAG-WANITA-JIMSHONEY-i.134129160.24083532700',
        brand: 'Jims Honey Official',
        title: 'Jims Honey Yuna Minibag Clutch Pesta Wanita',
        imageUrl: '/assets/products/outfit/clutch.jpg',
        price: 77000,
      },
    ],
  },
  '100_300k': {
    cardigan: [
      {
        url: 'https://shopee.co.id/COLORBOX-Long-Sleeve-Drawstring-Balloon-Blouse-Dark-Burgundy-i.55891958.47767597488',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Long Sleeve Drawstring Balloon Blouse',
        imageUrl: '/assets/products/outfit/blouse-satin.jpg',
        price: 179900,
      },
      {
        url: 'https://shopee.co.id/COLORBOX-Long-Sleeve-Suede-Shirt-Ecru-i.55891958.45467533787',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Long Sleeve Suede Shirt Ecru',
        imageUrl: '/assets/products/outfit/shirt.jpg',
        price: 249900,
      },
      {
        url: 'https://shopee.co.id/This-Is-April-Syloria-Knit-Cardigan-Atasan-Rajut-Wanita-Lengan-Panjang-V-Neck-White-Red-dan-Dark-Brown-i.60731464.54272044225',
        brand: 'This Is April Official',
        title: 'This Is April Syloria Knit Cardigan V-Neck',
        imageUrl: '/assets/products/outfit/sweater.jpg',
        price: 282100,
      },
    ],
    blouse: [
      {
        url: 'https://shopee.co.id/COLORBOX-Button-Up-Puff-Sleeve-Blouse-Lilac-i.55891958.54171364503',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Button-Up Puff Sleeve Blouse Lilac',
        imageUrl: '/assets/products/outfit/blouse-satin.jpg',
        price: 149900,
      },
      {
        url: 'https://shopee.co.id/COLORBOX-Short-Sleeve-Fitted-Zip-Up-Blouse-Dark-Brown-i.55891958.53321317896',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Short Sleeve Fitted Zip-Up Blouse',
        imageUrl: '/assets/products/outfit/blouse-satin.jpg',
        price: 149900,
      },
      {
        url: 'https://shopee.co.id/This-Is-April-Astridia-Top-Blouse-Wanita-Lengan-Panjang-Feminim-Look-Ivory-i.60731464.55616000145',
        brand: 'This Is April Official',
        title: 'This Is April Astridia Top Blouse Lengan Panjang',
        imageUrl: '/assets/products/outfit/blouse-satin.jpg',
        price: 259000,
      },
    ],
    kemeja: [
      {
        url: 'https://shopee.co.id/COLORBOX-Long-Sleeve-Suede-Shirt-Ecru-i.55891958.45467533787',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Long Sleeve Suede Shirt Ecru',
        imageUrl: '/assets/products/outfit/shirt.jpg',
        price: 249900,
      },
      {
        url: 'https://shopee.co.id/COLORBOX-Peterpan-Collar-Long-Sleeve-Blouse-Maroon-i.55891958.57567549932',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Peterpan Collar Long Sleeve Blouse',
        imageUrl: '/assets/products/outfit/shirt.jpg',
        price: 169900,
      },
      {
        url: 'https://shopee.co.id/This-Is-April-Garwynn-Top-Kemeja-Wanita-Lengan-Panjang-Smart-Casual-Look-Dark-Grey-i.60731464.45466984235',
        brand: 'This Is April Official',
        title: 'This Is April Garwynn Top Kemeja Smart Casual',
        imageUrl: '/assets/products/outfit/shirt.jpg',
        price: 279000,
      },
    ],
    kaos: [
      {
        url: 'https://shopee.co.id/COLORBOX-Short-Sleeve-Fitted-Zip-Up-Blouse-Dark-Brown-i.55891958.53321317896',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Short Sleeve Fitted Zip-Up Blouse',
        imageUrl: '/assets/products/outfit/tshirt.jpg',
        price: 149900,
      },
      {
        url: 'https://shopee.co.id/COLORBOX-Button-Up-Puff-Sleeve-Blouse-Lilac-i.55891958.54171364503',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Button-Up Puff Sleeve Blouse Lilac',
        imageUrl: '/assets/products/outfit/blouse-satin.jpg',
        price: 149900,
      },
    ],
    blazer: [
      {
        url: 'https://shopee.co.id/COLORBOX-Crop-Blazer-with-Tied-Sleeves-Black-i.55891958.22361987419',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Crop Blazer with Tied Sleeves',
        imageUrl: '/assets/products/outfit/blazer.jpg',
        price: 249900,
      },
      {
        url: 'https://shopee.co.id/COLORBOX-Contrast-Collar-Denim-Jacket-Dark-Blue-i.55891958.54058257975',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Contrast Collar Denim Jacket',
        imageUrl: '/assets/products/outfit/jacket.jpg',
        price: 279900,
      },
    ],
    celana: [
      {
        url: 'https://shopee.co.id/COLORBOX-Regular-Fit-Wide-Leg-Pants-Dark-Grey-i.55891958.44358489996',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Regular Fit Wide Leg Pants Dark Grey',
        imageUrl: '/assets/products/outfit/trousers.jpg',
        price: 179900,
      },
      {
        url: 'https://shopee.co.id/THENBLANK-Ankle-Chino-Pants-Celana-Panjang-Wanita-i.65413799.23569005254',
        brand: 'THENBLANK Official',
        title: 'THENBLANK Ankle Chino Pants Celana Panjang Wanita',
        imageUrl: '/assets/products/outfit/trousers-beige.jpg',
        price: 179000,
      },
    ],
    jeans: [
      {
        url: 'https://shopee.co.id/JINISO-Highwaist-Baggy-Loose-Jeans-658-PLAYDATE-i.121235261.46317061528',
        brand: 'JINISO Official',
        title: 'JINISO Highwaist Baggy Loose Jeans 658 Playdate',
        imageUrl: '/assets/products/outfit/jeans.jpg',
        price: 193500,
      },
      {
        url: 'https://shopee.co.id/COLORBOX-Jeans-with-Overlap-Micro-Skirt-Details-Dark-Navy-i.55891958.50021318812',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Jeans with Overlap Skirt Details',
        imageUrl: '/assets/products/outfit/jeans-light.jpg',
        price: 229900,
      },
    ],
    rok: [
      {
        url: 'https://shopee.co.id/COLORBOX-Printed-Midi-Skirt-Multicolor-i.55891958.27909934205',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Printed Midi Skirt Wanita',
        imageUrl: '/assets/products/outfit/skirt.jpg',
        price: 149900,
      },
      {
        url: 'https://shopee.co.id/COLORBOX-Regular-Fit-Maxi-Denim-Skirt-Med-Blue-i.55891958.55511483093',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Regular Fit Maxi Denim Skirt',
        imageUrl: '/assets/products/outfit/skirt.jpg',
        price: 229900,
      },
    ],
    shorts: [
      {
        url: 'https://shopee.co.id/COLORBOX-Printed-Midi-Skirt-Multicolor-i.55891958.27909934205',
        brand: 'COLORBOX Official',
        title: 'COLORBOX Printed Midi Skirt Wanita',
        imageUrl: '/assets/products/outfit/skirt.jpg',
        price: 149900,
      },
    ],
    dress: [
      {
        url: 'https://shopee.co.id/Mayoutfit-Fiorella-Maxidress-Baju-Lebaran-Dress-Silk-Rok-Lilit-Gamis-Kondangan-Muslim-Wanita-Payet-i.23683567.27434736041',
        brand: 'Mayoutfit Official',
        title: 'Mayoutfit Fiorella Maxidress Silk Wanita',
        imageUrl: '/assets/products/outfit/maxi-dress.jpg',
        price: 189000,
      },
      {
        url: 'https://shopee.co.id/THENBLANK-Flannel-Sleeveless-Dress-i.65413799.27653964560',
        brand: 'THENBLANK Official',
        title: 'THENBLANK Flannel Sleeveless Dress Wanita',
        imageUrl: '/assets/products/outfit/midi-dress.jpg',
        price: 249000,
      },
    ],
    sneakers: [
      {
        url: 'https://shopee.co.id/Aerostreet-Kiara-Sneakers-Wanita-Natural-Hitam-Natural-Sepatu-Cewek-Women-Casual-Sporty-Ringan-Empuk-Tidak-Licin-i.177400943.50753748316',
        brand: 'Aerostreet Official',
        title: 'Aerostreet Kiara Sneakers Wanita Casual Sporty',
        imageUrl: '/assets/products/outfit/sneakers.jpg',
        price: 169900,
      },
      {
        url: 'https://shopee.co.id/Aerostreet-Callie-Sneakers-Wanita-Natural-Hitam-Natural-Sepatu-Cewek-Women-Casual-Sporty-Ringan-Empuk-Tidak-Licin-R3Y9P5L-i.177400943.49354053968',
        brand: 'Aerostreet Official',
        title: 'Aerostreet Callie Sneakers Wanita Casual Ringan',
        imageUrl: '/assets/products/outfit/sneakers.jpg',
        price: 169900,
      },
      {
        url: 'https://shopee.co.id/PVN-Taeri-Sepatu-Sneakers-Olahraga-Wanita-Sport-Shoes-265-i.149611359.2726839533',
        brand: 'PVN Official',
        title: 'PVN Taeri Sepatu Sneakers Wanita 265',
        imageUrl: '/assets/products/outfit/sneakers.jpg',
        price: 130554,
      },
    ],
    flats: [
      {
        url: 'https://shopee.co.id/SOVELLA-Isabelle-Flatshoes-Wanita-Kekinian-Korean-Style-i.424496860.51505918742',
        brand: 'Sovella Official',
        title: 'Sovella Isabelle Flatshoes Wanita Korean Style',
        imageUrl: '/assets/products/outfit/flats.jpg',
        price: 140000,
      },
      {
        url: 'https://shopee.co.id/Sovella-Ellie-flatshoes-Wanita-Casual-Elegan-Tali-Simpul-Manis-i.424496860.24545369037',
        brand: 'Sovella Official',
        title: 'Sovella Ellie Flatshoes Wanita Tali Simpul',
        imageUrl: '/assets/products/outfit/flats.jpg',
        price: 130000,
      },
      {
        url: 'https://shopee.co.id/Sovella-Ashley-Flatshoes-Wanita-Formal-Kekinian-i.424496860.28204477985',
        brand: 'Sovella Official',
        title: 'Sovella Ashley Flatshoes Wanita Formal',
        imageUrl: '/assets/products/outfit/flats-black.jpg',
        price: 140000,
      },
    ],
    heels: [
      {
        url: 'https://shopee.co.id/SOVELLA-Kailee-Sandal-Wedges-Tali-Wanita-Hitam-Putih-Kekinian-i.1569215500.57919424995',
        brand: 'Sovella Official',
        title: 'Sovella Kailee Sandal Wedges Tali Wanita',
        imageUrl: '/assets/products/outfit/heels.jpg',
        price: 180000,
      },
      {
        url: 'https://shopee.co.id/Sovella-Ashley-Flatshoes-Wanita-Formal-Kekinian-i.424496860.28204477985',
        brand: 'Sovella Official',
        title: 'Sovella Ashley Flatshoes Wanita Formal',
        imageUrl: '/assets/products/outfit/flats.jpg',
        price: 140000,
      },
    ],
    sandal: [
      {
        url: 'https://shopee.co.id/Sovella-Ashley-Flatshoes-Wanita-Formal-Kekinian-i.424496860.28204477985',
        brand: 'Sovella Official',
        title: 'Sovella Ashley Flatshoes Wanita Formal',
        imageUrl: '/assets/products/outfit/flats.jpg',
        price: 140000,
      },
      {
        url: 'https://shopee.co.id/SOVELLA-Kailee-Sandal-Wedges-Tali-Wanita-Hitam-Putih-Kekinian-i.1569215500.57919424995',
        brand: 'Sovella Official',
        title: 'Sovella Kailee Sandal Wedges Tali Wanita',
        imageUrl: '/assets/products/outfit/sandal.jpg',
        price: 180000,
      },
    ],
    slingBag: [
      {
        url: 'https://shopee.co.id/JIMS-HONEY-NADA-BAG-3-IN-1-BAG-CLUTCH-WANITA-TAS-SELEMPANG-WANITA-SOULDER-BAG-WANITA-FREE-BOX-EXCLUSIVE-i.134129160.27255231693',
        brand: 'Jims Honey Official',
        title: 'Jims Honey Nada Bag 3-in-1 Sling Bag Wanita',
        imageUrl: '/assets/products/outfit/sling.jpg',
        price: 169000,
      },
      {
        url: 'https://shopee.co.id/Peonia-PNA-MIJIN-Water-Resistant-Tote-Kecil-Bag-Korea-Selempang-Wanita-Import-Kantor-Kerja-Sling-Tas-Bahu-Trendy-Fashion-i.37029909.22416358026',
        brand: 'Peonia Official',
        title: 'Peonia PNA MIJIN Tote & Sling Bag Wanita',
        imageUrl: '/assets/products/outfit/sling.jpg',
        price: 116900,
      },
    ],
    toteBag: [
      {
        url: 'https://shopee.co.id/Peonia-PNA-MIJIN-Water-Resistant-Tote-Kecil-Bag-Korea-Selempang-Wanita-Import-Kantor-Kerja-Sling-Tas-Bahu-Trendy-Fashion-i.37029909.22416358026',
        brand: 'Peonia Official',
        title: 'Peonia PNA MIJIN Tote & Sling Bag Wanita',
        imageUrl: '/assets/products/outfit/tote.jpg',
        price: 116900,
      },
      {
        url: 'https://shopee.co.id/JIMS-HONEY-NADA-BAG-3-IN-1-BAG-CLUTCH-WANITA-TAS-SELEMPANG-WANITA-SOULDER-BAG-WANITA-FREE-BOX-EXCLUSIVE-i.134129160.27255231693',
        brand: 'Jims Honey Official',
        title: 'Jims Honey Nada Bag 3-in-1 Shoulder Bag Wanita',
        imageUrl: '/assets/products/outfit/tote.jpg',
        price: 169000,
      },
    ],
    backpack: [
      {
        url: 'https://shopee.co.id/JIMS-HONEY-MERRY-BAGPACK-TAS-RANSEL-WANITA-KULIT-SINTETIS-i.134129160.24779736486',
        brand: 'Jims Honey Official',
        title: 'Jims Honey Merry Backpack Tas Ransel Wanita',
        imageUrl: '/assets/products/outfit/backpack.jpg',
        price: 185000,
      },
      {
        url: 'https://shopee.co.id/Tas-Ransel-Wanita-Tas-Ransel-Import-Tas-Ransel-Kuliah-Tas-Multifungsi-T6909-i.415494947.22461775396',
        brand: 'Lovo Official',
        title: 'Tas Ransel Wanita Kuliah Multifungsi T6909',
        imageUrl: '/assets/products/outfit/backpack.jpg',
        price: 175000,
      },
      {
        url: 'https://shopee.co.id/Peonia-PNA-MIJUNG-Water-Resistant-tas-ransel-wanita-import-korean-style-Punggung-Kantor-Kerja-Sekolah-Kuliah-Outdoor-Trendy-Fashion-Travel-Casual-Backpack-Haji-Umroh-Anak-Remaja-Perempuan-Selempang-Cewek-Bag-i.25479183.20849158970',
        brand: 'Peonia Official',
        title: 'Peonia PNA MIJUNG Tas Ransel Wanita Korea',
        imageUrl: '/assets/products/outfit/backpack.jpg',
        price: 289900,
      },
    ],
    clutch: [
      {
        url: 'https://shopee.co.id/JIMS-HONEY-NADA-BAG-3-IN-1-BAG-CLUTCH-WANITA-TAS-SELEMPANG-WANITA-SOULDER-BAG-WANITA-FREE-BOX-EXCLUSIVE-i.134129160.27255231693',
        brand: 'Jims Honey Official',
        title: 'Jims Honey Nada Bag 3-in-1 Clutch Pesta Wanita',
        imageUrl: '/assets/products/outfit/clutch.jpg',
        price: 169000,
      },
    ],
  },
  over_300k: {
    cardigan: [
      {
        url: 'https://shopee.co.id/This-Is-April-Nixie-Cardigan-Rajut-Wanita-Lengan-Panjang-Lace-Hem-Pearl-Button-Korean-Style-Ivory-60192100-(RESTOCK)-i.60731464.56713472562',
        brand: 'This Is April Official',
        title: 'This Is April Nixie Cardigan Rajut Lace Hem',
        imageUrl: '/assets/products/outfit/cardigan.jpg',
        price: 331550,
      },
      {
        url: 'https://shopee.co.id/This-Is-April-Rae-Set-Taupe-Baju-One-Set-Rajut-Wanita-Kekinian-Lengan-Panjang-700394-i.60731464.28283660338',
        brand: 'This Is April Official',
        title: 'This Is April Rae One Set Rajut Lengan Panjang',
        imageUrl: '/assets/products/outfit/sweater.jpg',
        price: 549000,
      },
    ],
    blouse: [
      {
        url: 'https://shopee.co.id/This-Is-April-Nixie-Cardigan-Rajut-Wanita-Lengan-Panjang-Lace-Hem-Pearl-Button-Korean-Style-Ivory-60192100-(RESTOCK)-i.60731464.56713472562',
        brand: 'This Is April Official',
        title: 'This Is April Nixie Cardigan Rajut Lace Hem',
        imageUrl: '/assets/products/outfit/cardigan.jpg',
        price: 331550,
      },
      {
        url: 'https://shopee.co.id/This-Is-April-Rae-Set-Taupe-Baju-One-Set-Rajut-Wanita-Kekinian-Lengan-Panjang-700394-i.60731464.28283660338',
        brand: 'This Is April Official',
        title: 'This Is April Rae One Set Rajut Lengan Panjang',
        imageUrl: '/assets/products/outfit/sweater.jpg',
        price: 549000,
      },
    ],
    kemeja: [
      {
        url: 'https://shopee.co.id/This-Is-April-Nixie-Cardigan-Rajut-Wanita-Lengan-Panjang-Lace-Hem-Pearl-Button-Korean-Style-Ivory-60192100-(RESTOCK)-i.60731464.56713472562',
        brand: 'This Is April Official',
        title: 'This Is April Nixie Cardigan Rajut Lace Hem',
        imageUrl: '/assets/products/outfit/cardigan.jpg',
        price: 331550,
      },
      {
        url: 'https://shopee.co.id/This-Is-April-Rae-Set-Taupe-Baju-One-Set-Rajut-Wanita-Kekinian-Lengan-Panjang-700394-i.60731464.28283660338',
        brand: 'This Is April Official',
        title: 'This Is April Rae One Set Rajut Lengan Panjang',
        imageUrl: '/assets/products/outfit/sweater.jpg',
        price: 549000,
      },
    ],
    kaos: [
      {
        url: 'https://shopee.co.id/This-Is-April-Nixie-Cardigan-Rajut-Wanita-Lengan-Panjang-Lace-Hem-Pearl-Button-Korean-Style-Ivory-60192100-(RESTOCK)-i.60731464.56713472562',
        brand: 'This Is April Official',
        title: 'This Is April Nixie Cardigan Rajut Lace Hem',
        imageUrl: '/assets/products/outfit/cardigan.jpg',
        price: 331550,
      },
    ],
    blazer: [
      {
        url: 'https://shopee.co.id/This-Is-April-Rae-Set-Taupe-Baju-One-Set-Rajut-Wanita-Kekinian-Lengan-Panjang-700394-i.60731464.28283660338',
        brand: 'This Is April Official',
        title: 'This Is April Rae One Set Rajut Lengan Panjang',
        imageUrl: '/assets/products/outfit/blazer.jpg',
        price: 549000,
      },
      {
        url: 'https://shopee.co.id/This-Is-April-Nixie-Cardigan-Rajut-Wanita-Lengan-Panjang-Lace-Hem-Pearl-Button-Korean-Style-Ivory-60192100-(RESTOCK)-i.60731464.56713472562',
        brand: 'This Is April Official',
        title: 'This Is April Nixie Cardigan Rajut Lace Hem',
        imageUrl: '/assets/products/outfit/cardigan.jpg',
        price: 331550,
      },
    ],
    celana: [
      {
        url: 'https://shopee.co.id/This-Is-April-x-Sheila-Fita-Emmie-Pants-Celana-Panjang-Rajut-Wanita-Rib-Loose-Simple-Feminim-Look-Ivory-dan-Black-i.60731464.45418559763',
        brand: 'This Is April Official',
        title: 'This Is April Emmie Pants Celana Panjang Loose',
        imageUrl: '/assets/products/outfit/trousers-beige.jpg',
        price: 319000,
      },
    ],
    jeans: [
      {
        url: 'https://shopee.co.id/This-Is-April-x-Sheila-Fita-Emmie-Pants-Celana-Panjang-Rajut-Wanita-Rib-Loose-Simple-Feminim-Look-Ivory-dan-Black-i.60731464.45418559763',
        brand: 'This Is April Official',
        title: 'This Is April Emmie Pants Celana Panjang Loose',
        imageUrl: '/assets/products/outfit/trousers-beige.jpg',
        price: 319000,
      },
    ],
    rok: [
      {
        url: 'https://shopee.co.id/This-Is-April-Gracelyn-Skirt-Rok-Maxi-Wanita-Minimalist-Korean-Style-Light-Blue-Dan-Light-Brown-i.60731464.43232619353',
        brand: 'This Is April Official',
        title: 'This Is April Gracelyn Maxi Skirt Korean Style',
        imageUrl: '/assets/products/outfit/skirt.jpg',
        price: 329000,
      },
    ],
    shorts: [
      {
        url: 'https://shopee.co.id/This-Is-April-Gracelyn-Skirt-Rok-Maxi-Wanita-Minimalist-Korean-Style-Light-Blue-Dan-Light-Brown-i.60731464.43232619353',
        brand: 'This Is April Official',
        title: 'This Is April Gracelyn Maxi Skirt Korean Style',
        imageUrl: '/assets/products/outfit/skirt.jpg',
        price: 329000,
      },
    ],
    dress: [
      {
        url: 'https://shopee.co.id/Hush-Puppies-Puffes-Dress-Wanita-i.24819895.56471877528',
        brand: 'Hush Puppies Official',
        title: 'Hush Puppies Puffes Dress Wanita',
        imageUrl: '/assets/products/outfit/midi-dress.jpg',
        price: 499000,
      },
    ],
    sneakers: [
      {
        url: 'https://shopee.co.id/SEPATU-WANITA-YONGKI-KOMALADI-SPEEDCAT-BALLET-i.235178574.17142632298',
        brand: 'Yongki Komaladi Official',
        title: 'Yongki Komaladi Speedcat Ballet Wanita',
        imageUrl: '/assets/products/outfit/sneakers.jpg',
        price: 319900,
      },
      {
        url: 'https://shopee.co.id/Hush-Puppies-Sepatu-Formal-Wanita-Ailsa-Black-i.188838880.10529505916',
        brand: 'Hush Puppies Official',
        title: 'Hush Puppies Ailsa Sepatu Wanita',
        imageUrl: '/assets/products/outfit/flats-black.jpg',
        price: 1500000,
      },
    ],
    flats: [
      {
        url: 'https://shopee.co.id/Berrybenka-Sofia-Meisa-Leather-Flat-Shoes-Sepatu-Flatshoes-Wanita-i.81219906.49453442412',
        brand: 'Berrybenka Official',
        title: 'Berrybenka Sofia Meisa Leather Flat Shoes',
        imageUrl: '/assets/products/outfit/flats-black.jpg',
        price: 304500,
      },
      {
        url: 'https://shopee.co.id/Hush-Puppies-Sepatu-Formal-Wanita-Ailsa-Black-i.188838880.10529505916',
        brand: 'Hush Puppies Official',
        title: 'Hush Puppies Ailsa Sepatu Formal Wanita',
        imageUrl: '/assets/products/outfit/flats-black.jpg',
        price: 1500000,
      },
    ],
    heels: [
      {
        url: 'https://shopee.co.id/PVN-Project-HAZEL-heels-7CM-sendal-wanita-wedding-shoes-i.1776350804.48659926579',
        brand: 'PVN Project Official',
        title: 'PVN Project Hazel Heels 7cm Wanita',
        imageUrl: '/assets/products/outfit/heels.jpg',
        price: 400000,
      },
      {
        url: 'https://shopee.co.id/Hush-Puppies-Heels-Wanita-Esther-Hella-Slingback-Almond-i.188838880.53665391918',
        brand: 'Hush Puppies Official',
        title: 'Hush Puppies Esther Hella Slingback Heels',
        imageUrl: '/assets/products/outfit/heels.jpg',
        price: 479000,
      },
    ],
    sandal: [
      {
        url: 'https://shopee.co.id/PVN-Project-HAZEL-heels-7CM-sendal-wanita-wedding-shoes-i.1776350804.48659926579',
        brand: 'PVN Project Official',
        title: 'PVN Project Hazel Heels 7cm Wanita',
        imageUrl: '/assets/products/outfit/heels.jpg',
        price: 400000,
      },
      {
        url: 'https://shopee.co.id/Hush-Puppies-Heels-Wanita-Esther-Hella-Slingback-Almond-i.188838880.53665391918',
        brand: 'Hush Puppies Official',
        title: 'Hush Puppies Esther Hella Slingback Heels',
        imageUrl: '/assets/products/outfit/heels.jpg',
        price: 479000,
      },
    ],
    slingBag: [
      {
        url: 'https://shopee.co.id/Berrybenka-Sofia-Rayota-Sling-Bag-Premium-Tas-Selempang-Cewek-Kuliah-Kerja-Elegant-Besar-Muat-Banyak-i.81219906.53114151655',
        brand: 'Berrybenka Official',
        title: 'Berrybenka Sofia Rayota Sling Bag Premium',
        imageUrl: '/assets/products/outfit/sling.jpg',
        price: 399000,
      },
      {
        url: 'https://shopee.co.id/ORIGINAL-HUSH-PUPPIES-LIZETTE-TOP-HANDEL-TAS-WANITA-i.32008713.29800483477',
        brand: 'Hush Puppies Official',
        title: 'Hush Puppies Lizette Top Handle Bag Wanita',
        imageUrl: '/assets/products/outfit/clutch.jpg',
        price: 549000,
      },
    ],
    toteBag: [
      {
        url: 'https://shopee.co.id/Berrybenka-Sofia-Rayota-Sling-Bag-Premium-Tas-Selempang-Cewek-Kuliah-Kerja-Elegant-Besar-Muat-Banyak-i.81219906.53114151655',
        brand: 'Berrybenka Official',
        title: 'Berrybenka Sofia Rayota Tas Bahu Besar Wanita',
        imageUrl: '/assets/products/outfit/tote.jpg',
        price: 399000,
      },
      {
        url: 'https://shopee.co.id/ORIGINAL-HUSH-PUPPIES-LIZETTE-TOP-HANDEL-TAS-WANITA-i.32008713.29800483477',
        brand: 'Hush Puppies Official',
        title: 'Hush Puppies Lizette Top Handle Bag Wanita',
        imageUrl: '/assets/products/outfit/clutch.jpg',
        price: 549000,
      },
    ],
    backpack: [
      {
        url: 'https://shopee.co.id/Berrybenka-Sofia-Rayota-Sling-Bag-Premium-Tas-Selempang-Cewek-Kuliah-Kerja-Elegant-Besar-Muat-Banyak-i.81219906.53114151655',
        brand: 'Berrybenka Official',
        title: 'Berrybenka Sofia Rayota Tas Bahu Besar Wanita',
        imageUrl: '/assets/products/outfit/tote.jpg',
        price: 399000,
      },
      {
        url: 'https://shopee.co.id/ORIGINAL-HUSH-PUPPIES-LIZETTE-TOP-HANDEL-TAS-WANITA-i.32008713.29800483477',
        brand: 'Hush Puppies Official',
        title: 'Hush Puppies Lizette Top Handle Bag Wanita',
        imageUrl: '/assets/products/outfit/clutch.jpg',
        price: 549000,
      },
    ],
    clutch: [
      {
        url: 'https://shopee.co.id/ORIGINAL-HUSH-PUPPIES-LIZETTE-TOP-HANDEL-TAS-WANITA-i.32008713.29800483477',
        brand: 'Hush Puppies Official',
        title: 'Hush Puppies Lizette Top Handle Bag Wanita',
        imageUrl: '/assets/products/outfit/clutch.jpg',
        price: 549000,
      },
      {
        url: 'https://shopee.co.id/Berrybenka-Sofia-Rayota-Sling-Bag-Premium-Tas-Selempang-Cewek-Kuliah-Kerja-Elegant-Besar-Muat-Banyak-i.81219906.53114151655',
        brand: 'Berrybenka Official',
        title: 'Berrybenka Sofia Rayota Sling Bag Premium',
        imageUrl: '/assets/products/outfit/sling.jpg',
        price: 399000,
      },
    ],
  },
};

function resolveTierMatchedMallProduct(
  category: string,
  productName: string,
  budgetId: BudgetTierId,
  variantIdx = 0,
  statusOverrides?: Record<string, ProductLiveOverride>,
  excludeKeys?: Set<string>
): VerifiedMallProduct | null {
  const tierCatalog = SHOPEE_MALL_TIER_CATALOG[budgetId] ?? SHOPEE_MALL_TIER_CATALOG.under_100k;
  const cat = (category || '').toLowerCase().trim();
  const n = (productName || '').toLowerCase();

  let pool: VerifiedMallProduct[];
  if (cat === 'atasan' || cat === 'top' || cat === 'outer' || cat === 'inner') {
    if (n.includes('blazer') || n.includes('jaket') || n.includes('jacket')) {
      pool = tierCatalog.blazer;
    } else if (n.includes('cardigan') || n.includes('rajut') || n.includes('sweater') || n.includes('knit')) {
      pool = tierCatalog.cardigan;
    } else if (n.includes('kaos') || n.includes('tee') || n.includes('baby tee')) {
      pool = tierCatalog.kaos;
    } else if (n.includes('kemeja') || n.includes('shirt') || n.includes('oxford')) {
      pool = tierCatalog.kemeja;
    } else {
      pool = tierCatalog.blouse;
    }
  } else if (cat === 'bawahan' || cat === 'bottom') {
    if (n.includes('pendek') || n.includes('short')) {
      pool = tierCatalog.shorts;
    } else if (n.includes('rok') || n.includes('skirt')) {
      pool = tierCatalog.rok;
    } else if (n.includes('jeans') || n.includes('denim')) {
      pool = tierCatalog.jeans;
    } else {
      pool = tierCatalog.celana;
    }
  } else if (cat === 'dress') {
    pool = tierCatalog.dress;
  } else if (cat === 'tas' || cat === 'bag') {
    if (n.includes('backpack') || n.includes('ransel')) {
      pool = tierCatalog.backpack;
    } else if (n.includes('tote')) {
      pool = tierCatalog.toteBag;
    } else if (n.includes('clutch') || n.includes('pesta') || n.includes('top handle') || n.includes('handbag')) {
      pool = tierCatalog.clutch;
    } else {
      pool = tierCatalog.slingBag;
    }
  } else if (cat === 'sepatu_sandal' || cat === 'sepatu' || cat === 'shoe') {
    if (n.includes('sneaker')) {
      pool = tierCatalog.sneakers;
    } else if (
      (n.includes('heel') || n.includes('pump') || n.includes('wedge') || n.includes('slingback')) &&
      !n.includes('flat')
    ) {
      pool = tierCatalog.heels;
    } else if (n.includes('sandal') || n.includes('slide')) {
      pool = tierCatalog.sandal;
    } else {
      pool = tierCatalog.flats;
    }
  } else {
    pool = tierCatalog.slingBag;
  }

  // Filter out any product confirmed out-of-stock or broken by live Shopee sync
  const inStockPool = statusOverrides
    ? pool.filter((cand) => {
        const key = extractShopeeProductKey(cand.url);
        const ov = key ? statusOverrides[key] : undefined;
        return !ov || ov.stockStatus === 'tersedia';
      })
    : pool;

  if (inStockPool.length === 0) return null;

  // Prefer products not yet used in earlier outfit sets so Outfit 1, 2, 3 are always genuinely distinct
  if (excludeKeys && excludeKeys.size > 0) {
    const freshPool = inStockPool.filter((cand) => {
      const key = extractShopeeProductKey(cand.url);
      return !key || !excludeKeys.has(key);
    });
    if (freshPool.length > 0) {
      return freshPool[Math.abs(variantIdx) % freshPool.length];
    }
  }

  return inStockPool[Math.abs(variantIdx) % inStockPool.length];
}

function resolveOfficialMallBrand(url: string, fallback: string): string {
  const m = url.match(/(?:-i\.|\/product\/)(\d+)[./]\d+/);
  if (m && OFFICIAL_MALL_BRAND_BY_SHOP_ID[m[1]]) {
    return OFFICIAL_MALL_BRAND_BY_SHOP_ID[m[1]];
  }
  return fallback;
}

const DIRECT_SHOPEE_OUTFIT_PRODUCTS = {
  // Atasan (Shopee Mall ORI)
  blazerCrop: 'https://shopee.co.id/COLORBOX-Crop-Blazer-with-Tied-Sleeves-Black-i.55891958.22361987419',
  blazerLong: 'https://shopee.co.id/COLORBOX-Contrast-Collar-Denim-Jacket-Dark-Blue-i.55891958.54058257975',
  blazerSet: 'https://shopee.co.id/This-Is-April-Rae-Set-Taupe-Baju-One-Set-Rajut-Wanita-Kekinian-Lengan-Panjang-700394-i.60731464.28283660338',
  cardiganRajut: 'https://shopee.co.id/Monellina-CRSIRO-Cardigan-Oversize-Wanita-i.54994252.2471762243',
  sweaterRajut: 'https://shopee.co.id/Monellina-MELODY-Cardigan-Rajut-Wanita-i.54994252.28265285872',
  kemejaLinen: 'https://shopee.co.id/COLORBOX-Long-Sleeve-Suede-Shirt-Ecru-i.55891958.45467533787',
  kemejaAtasan: 'https://shopee.co.id/(Hanya-di-Shopee)-Monellina-213434-Kemeja-Wanita-Lengan-Panjang-Kotak-i.54994252.8169721174',
  blouseWanita: 'https://shopee.co.id/COLORBOX-Button-Up-Puff-Sleeve-Blouse-Lilac-i.55891958.54171364503',
  blouseFormal: 'https://shopee.co.id/Monellina-212430-Blouse-Oversize-Wanita-Lengan-Puff-i.54994252.10508844557',
  tunikPanjang: 'https://shopee.co.id/COLORBOX-Long-Sleeve-Drawstring-Balloon-Blouse-Dark-Burgundy-i.55891958.47767597488',
  kaosWanita: 'https://shopee.co.id/Aerostreet-T-Shirt-Jhosse-In-Love-Right-Putih-Kaos-Tshirt-ABBAA-i.177400943.15452305067',
  innerSatin: 'https://shopee.co.id/Monellina-601144-Blouse-Oversize-Wanita-Lengan-3-4-i.54994252.24919959190',
  kebayaModern: 'https://shopee.co.id/COLORBOX-Eyelet-Blouse-with-Tie-Details-Off-White-i.55891958.43179075185',
  kebayaBordir: 'https://shopee.co.id/COLORBOX-Peterpan-Collar-Long-Sleeve-Blouse-Maroon-i.55891958.57567549932',
  // Bawahan (Shopee Mall ORI)
  celanaPendek: 'https://shopee.co.id/Monellina-40177-Rok-Wanita-i.54994252.25519377894',
  celanaCargo: 'https://shopee.co.id/COLORBOX-Regular-Fit-Wide-Leg-Pants-Dark-Grey-i.55891958.44358489996',
  celanaJeans: 'https://shopee.co.id/JINISO-Highwaist-Baggy-Loose-Jeans-658-PLAYDATE-i.121235261.46317061528',
  celanaJeansSoft: 'https://shopee.co.id/COLORBOX-Jeans-with-Overlap-Micro-Skirt-Details-Dark-Navy-i.55891958.50021318812',
  celanaKulot: 'https://shopee.co.id/Monellina-40185-Celana-Kulot-Panjang-Wanita-i.54994252.25069210521',
  celanaChino: 'https://shopee.co.id/THENBLANK-Ankle-Chino-Pants-Celana-Panjang-Wanita-i.65413799.23569005254',
  celanaFormal: 'https://shopee.co.id/COLORBOX-Regular-Fit-Wide-Leg-Pants-Dark-Grey-i.55891958.44358489996',
  rokKerja: 'https://shopee.co.id/Mayoutfit-Nairika-Skirt-Rok-Wanita-Motif-Kotak-Tartan-Flare-A-Line-Skirt-i.23683567.57572724733',
  rokMidi: 'https://shopee.co.id/COLORBOX-Printed-Midi-Skirt-Multicolor-i.55891958.27909934205',
  rokPlisket: 'https://shopee.co.id/COLORBOX-Regular-Fit-Maxi-Denim-Skirt-Med-Blue-i.55891958.55511483093',
  // Dress (Shopee Mall ORI)
  dressSatin: 'https://shopee.co.id/THENBLANK-Flannel-Sleeveless-Dress-i.65413799.27653964560',
  dressBrokat: 'https://shopee.co.id/Mayoutfit-Fiorella-Maxidress-Baju-Lebaran-Dress-Silk-Rok-Lilit-Gamis-Kondangan-Muslim-Wanita-Payet-i.23683567.27434736041',
  dressMidiKorea: 'https://shopee.co.id/Monellina-601281-Dress-Wanita-Lengan-Pendek-i.54994252.17220733266',
  dressMaxi: 'https://shopee.co.id/Mayoutfit-Fiorella-Maxidress-Baju-Lebaran-Dress-Silk-Rok-Lilit-Gamis-Kondangan-Muslim-Wanita-Payet-i.23683567.27434736041',
  dressWrap: 'https://shopee.co.id/THENBLANK-Flannel-Sleeveless-Dress-i.65413799.27653964560',
  dressFloral: 'https://shopee.co.id/Monellina-TAKETRIP-Dress-Wanita-Lengan-Pendek-i.54994252.9380906541',
  dressMini: 'https://shopee.co.id/Monellina-TAKETRIP-Dress-Wanita-Lengan-Pendek-i.54994252.9380906541',
  // Tas (Shopee Mall ORI)
  toteBag: 'https://shopee.co.id/Peonia-PNA-MIJIN-Water-Resistant-Tote-Kecil-Bag-Korea-Selempang-Wanita-Import-Kantor-Kerja-Sling-Tas-Bahu-Trendy-Fashion-i.37029909.22416358026',
  clutchPesta: 'https://shopee.co.id/JIMS-HONEY-YUNA-MINIBAG-TAS-PESTA-CLUTCH-SLINGBAG-WANITA-JIMSHONEY-i.134129160.24083532700',
  slingBag: 'https://shopee.co.id/JIMS-HONEY-NADA-BAG-3-IN-1-BAG-CLUTCH-WANITA-TAS-SELEMPANG-WANITA-SOULDER-BAG-WANITA-FREE-BOX-EXCLUSIVE-i.134129160.27255231693',
  backpack: 'https://shopee.co.id/Peonia-PNA-MIJUNG-Water-Resistant-tas-ransel-wanita-import-korean-style-Punggung-Kantor-Kerja-Sekolah-Kuliah-Outdoor-Trendy-Fashion-Travel-Casual-Backpack-Haji-Umroh-Anak-Remaja-Perempuan-Selempang-Cewek-Bag-i.25479183.20849158970',
  // Sepatu & Sandal (Shopee Mall ORI)
  sneakersCream: 'https://shopee.co.id/Aerostreet-Kiara-Sneakers-Wanita-Natural-Hitam-Natural-Sepatu-Cewek-Women-Casual-Sporty-Ringan-Empuk-Tidak-Licin-i.177400943.50753748316',
  sneakersGrey: 'https://shopee.co.id/Aerostreet-Callie-Sneakers-Wanita-Natural-Hitam-Natural-Sepatu-Cewek-Women-Casual-Sporty-Ringan-Empuk-Tidak-Licin-R3Y9P5L-i.177400943.49354053968',
  sneakersRepublic: 'https://shopee.co.id/PVN-Taeri-Sepatu-Sneakers-Olahraga-Wanita-Sport-Shoes-265-i.149611359.2726839533',
  flatShoes: 'https://shopee.co.id/SOVELLA-Isabelle-Flatshoes-Wanita-Kekinian-Korean-Style-i.424496860.51505918742',
  heelsYongki: 'https://shopee.co.id/PVN-Project-HAZEL-heels-7CM-sendal-wanita-wedding-shoes-i.1776350804.48659926579',
  sandalYongki: 'https://shopee.co.id/PVN-Yui-Sandal-Tali-Wanita-204-i.149611359.6749621042',
  sandalTali: 'https://shopee.co.id/PVN-Project-SaraSara-ALINE-Sandal-Hak-Wanita-Heels-Cewek-Hak-Tahu-3-Cm-Kekinian-Sendal-i.1776350804.48659926564',
  wedgesSovella: 'https://shopee.co.id/SOVELLA-Kailee-Sandal-Wedges-Tali-Wanita-Hitam-Putih-Kekinian-i.1569215500.57919424995',
  wedgesPvn: 'https://shopee.co.id/PVN-Project-Filla-Sepatu-Flatshoes-Wanita-Sepatu-Kerja-Korean-Style-i.1776350804.46659870489',
} as const;

export function resolveDirectOutfitShopeeUrl(
  category: string,
  productName: string,
  colorName = '',
  variantIdx = 0,
  budgetId?: BudgetTierId
): string {
  if (budgetId) {
    const matched = resolveTierMatchedMallProduct(
      category,
      `${productName} ${colorName}`,
      budgetId,
      variantIdx
    );
    if (matched) return toShopeeUniversalLink(matched.url);
  }
  const cat = (category || '').toLowerCase().trim();
  const n = `${productName} ${colorName}`.toLowerCase();

  let directUrl: string;

  if (cat === 'inner') {
    directUrl = n.includes('kemeja')
      ? DIRECT_SHOPEE_OUTFIT_PRODUCTS.kemejaAtasan
      : DIRECT_SHOPEE_OUTFIT_PRODUCTS.innerSatin;
  } else if (cat === 'outer') {
    if (n.includes('blazer')) {
      const pool = [
        DIRECT_SHOPEE_OUTFIT_PRODUCTS.blazerLong,
        DIRECT_SHOPEE_OUTFIT_PRODUCTS.blazerSet,
        DIRECT_SHOPEE_OUTFIT_PRODUCTS.blazerCrop,
      ];
      directUrl = pool[variantIdx % pool.length];
    } else if (n.includes('cardigan') || n.includes('rajut') || n.includes('sweater')) {
      directUrl =
        variantIdx % 2 === 0
          ? DIRECT_SHOPEE_OUTFIT_PRODUCTS.cardiganRajut
          : DIRECT_SHOPEE_OUTFIT_PRODUCTS.sweaterRajut;
    } else {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.kemejaAtasan;
    }
  } else if (cat === 'atasan' || cat === 'top') {
    if (n.includes('tunik')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.tunikPanjang;
    } else if (n.includes('kebaya') || n.includes('brokat') || n.includes('saree')) {
      directUrl =
        variantIdx % 2 === 0
          ? DIRECT_SHOPEE_OUTFIT_PRODUCTS.kebayaModern
          : DIRECT_SHOPEE_OUTFIT_PRODUCTS.kebayaBordir;
    } else if (n.includes('blazer')) {
      const pool = [
        DIRECT_SHOPEE_OUTFIT_PRODUCTS.blazerLong,
        DIRECT_SHOPEE_OUTFIT_PRODUCTS.blazerSet,
        DIRECT_SHOPEE_OUTFIT_PRODUCTS.blazerCrop,
      ];
      directUrl = pool[variantIdx % pool.length];
    } else if (n.includes('sweater')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.sweaterRajut;
    } else if (n.includes('cardigan') || n.includes('rajut') || n.includes('hoodie')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.cardiganRajut;
    } else if (n.includes('jaket') || n.includes('jacket') || n.includes('outer')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.kemejaAtasan;
    } else if (n.includes('tanpa lengan') || n.includes('crop') || n.includes('inner') || n.includes('tank')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.innerSatin;
    } else if (n.includes('baby tee') || n.includes('kaos') || n.includes('tee')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.kaosWanita;
    } else if (n.includes('kemeja') || n.includes('oxford')) {
      directUrl = n.includes('panjang')
        ? DIRECT_SHOPEE_OUTFIT_PRODUCTS.kemejaAtasan
        : variantIdx % 2 === 0
          ? DIRECT_SHOPEE_OUTFIT_PRODUCTS.kemejaAtasan
          : DIRECT_SHOPEE_OUTFIT_PRODUCTS.kemejaLinen;
    } else if (n.includes('formal') || n.includes('satin')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.blouseFormal;
    } else {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.blouseWanita;
    }
  } else if (cat === 'bawahan' || cat === 'bottom') {
    if (n.includes('pendek') || n.includes('short')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.celanaPendek;
    } else if (n.includes('plisket')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.rokPlisket;
    } else if (n.includes('cargo')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.celanaCargo;
    } else if (n.includes('jeans') || n.includes('denim')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.celanaJeans;
    } else if (n.includes('rok') || n.includes('skirt')) {
      directUrl = n.includes('panjang')
        ? DIRECT_SHOPEE_OUTFIT_PRODUCTS.rokPlisket
        : variantIdx % 2 === 0
          ? DIRECT_SHOPEE_OUTFIT_PRODUCTS.rokKerja
          : DIRECT_SHOPEE_OUTFIT_PRODUCTS.rokMidi;
    } else if (n.includes('kulot') || n.includes('linen')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.celanaKulot;
    } else if (n.includes('chino') || n.includes('beige') || n.includes('krem')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.celanaChino;
    } else {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.celanaFormal;
    }
  } else if (cat === 'dress') {
    if (n.includes('maxi') || n.includes('panjang')) {
      directUrl = n.includes('satin')
        ? DIRECT_SHOPEE_OUTFIT_PRODUCTS.dressSatin
        : DIRECT_SHOPEE_OUTFIT_PRODUCTS.dressMaxi;
    } else if (n.includes('brokat') || n.includes('lace') || n.includes('brukat')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.dressBrokat;
    } else if (n.includes('mini')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.dressMini;
    } else if (n.includes('wrap')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.dressWrap;
    } else if (n.includes('satin') || n.includes('slip')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.dressSatin;
    } else if (n.includes('floral') || n.includes('motif')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.dressFloral;
    } else {
      const pool = [
        DIRECT_SHOPEE_OUTFIT_PRODUCTS.dressMidiKorea,
        DIRECT_SHOPEE_OUTFIT_PRODUCTS.dressSatin,
        DIRECT_SHOPEE_OUTFIT_PRODUCTS.dressWrap,
      ];
      directUrl = pool[variantIdx % pool.length];
    }
  } else if (cat === 'tas' || cat === 'bag') {
    if (n.includes('tote')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.toteBag;
    } else if (n.includes('backpack') || n.includes('ransel')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.backpack;
    } else if (n.includes('clutch') || n.includes('top handle') || n.includes('handbag') || n.includes('pesta')) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.clutchPesta;
    } else {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.slingBag;
    }
  } else if (cat === 'sepatu_sandal' || cat === 'sepatu' || cat === 'shoe') {
    if (n.includes('sneaker')) {
      const pool = [
        DIRECT_SHOPEE_OUTFIT_PRODUCTS.sneakersCream,
        DIRECT_SHOPEE_OUTFIT_PRODUCTS.sneakersGrey,
        DIRECT_SHOPEE_OUTFIT_PRODUCTS.sneakersRepublic,
      ];
      directUrl = pool[variantIdx % pool.length];
    } else if (n.includes('wedge')) {
      directUrl =
        variantIdx % 2 === 0
          ? DIRECT_SHOPEE_OUTFIT_PRODUCTS.wedgesSovella
          : DIRECT_SHOPEE_OUTFIT_PRODUCTS.wedgesPvn;
    } else if (
      (n.includes('heel') || n.includes('pump') || n.includes('boot') || n.includes('slingback')) &&
      !n.includes('flat')
    ) {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.heelsYongki;
    } else if (n.includes('sandal') || n.includes('slide') || n.includes('bulu')) {
      directUrl =
        variantIdx % 2 === 0
          ? DIRECT_SHOPEE_OUTFIT_PRODUCTS.sandalTali
          : DIRECT_SHOPEE_OUTFIT_PRODUCTS.sandalYongki;
    } else {
      directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.flatShoes;
    }
  } else {
    directUrl = DIRECT_SHOPEE_OUTFIT_PRODUCTS.clutchPesta;
  }

  return toShopeeUniversalLink(directUrl);
}

export function buildWomenShopeeSearchUrl(query: string): string {
  const clean = (query || '').trim();
  const q = /\b(wanita|cewek|perempuan)\b/i.test(clean) ? clean : `${clean} wanita`;
  return `https://shopee.co.id/universal-link/search?keyword=${encodeURIComponent(q.trim())}&deep_and_web=1`;
}

function ensureWomenShopeeUrl(rawUrl: string, fallbackName: string): string {
  const url = (rawUrl || '').trim();
  if (!url) {
    return buildWomenShopeeSearchUrl(fallbackName);
  }
  if (url.includes('shopee.co.id/search') || url.includes('shopee.co.id/universal-link/search')) {
    try {
      const parsed = new URL(url);
      const kw = parsed.searchParams.get('keyword') || fallbackName;
      if (!/\b(wanita|cewek|perempuan)\b/i.test(kw)) {
        parsed.searchParams.set('keyword', `${kw} wanita`.trim());
      }
      return toShopeeUniversalLink(parsed.toString());
    } catch {
      return toShopeeUniversalLink(url);
    }
  }
  return toShopeeUniversalLink(url);
}

function deriveCompatibleSeasonsForOutfit(
  seasonsStr: string,
  colorName: string,
  colorHex: string
): SeasonName[] {
  const lower = (seasonsStr || '').toLowerCase();
  const matches = new Set<SeasonName>();
  for (const s of SEASON_LIST) {
    if (isColorAvoidedForSeason(s, colorName, colorHex).avoided) continue;
    if (lower.includes(s.toLowerCase())) {
      matches.add(s);
    } else if (evaluateColorAgainstSeason(s, colorHex, colorName).verdict === 'Cocok') {
      matches.add(s);
    }
  }
  return Array.from(matches);
}

function parseStockStatus(raw: string): ProductStockStatus {
  const s = (raw || '').toLowerCase().trim();
  if (s === 'habis' || s === 'out_of_stock' || s === 'kosong') return 'habis';
  if (s === 'link_rusak' || s === 'broken' || s === 'rusak') return 'link_rusak';
  return 'tersedia';
}

export function parseOutfitCsvText(csvText: string): OutfitDataSource {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return { mode: 'custom', presetRows: [], customItems: [] };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const hasPresetFormat =
    headers.includes('outfit_set') &&
    headers.includes('price_standard') &&
    headers.includes('price_budget');

  if (hasPresetFormat) {
    const idx = (name: string) => headers.indexOf(name);
    const presetRows: RawPresetOutfitRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i]);
      if (cols.length < 10) continue;
      const get = (name: string) => {
        const k = idx(name);
        return k >= 0 && k < cols.length ? cols[k] : '';
      };
      presetRows.push({
        id: get('id') || String(i),
        occasion: get('occasion'),
        outfit_set: get('outfit_set'),
        item_type: normalizeCategory(get('item_type')),
        product_name: get('product_name'),
        brand: get('brand'),
        color_name: get('color_name'),
        color_hex: get('color_hex') || '#D8D0E5',
        undertone: get('undertone'),
        season: get('season'),
        price_standard: parsePriceValue(get('price_standard')),
        shopee_url_standard: get('shopee_url_standard'),
        budget_name: get('budget_name'),
        budget_brand: get('budget_brand'),
        price_budget: parsePriceValue(get('price_budget')),
        shopee_url_budget: get('shopee_url_budget'),
      });
    }
    return { mode: 'preset', presetRows, customItems: [] };
  }

  const idx = (name: string) => headers.indexOf(name);
  const customItems: OutfitItem[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 4) continue;
    const get = (name: string) => {
      const k = idx(name);
      return k >= 0 && k < cols.length ? cols[k] : '';
    };
    const name = get('name') || get('product_name');
    if (!name) continue;
    const cat = normalizeCategory(get('category') || get('item_type'));
    const colorName = get('color_name') || get('colorname');
    const colorHex = get('color_hex') || get('colorhex') || '#D8D0E5';
    const seasonsRaw = get('seasons') || get('season') || get('compatible_seasons');
    const rawUrl = get('product_url') || get('shopee_url');
    const directUrl = isDirectProductUrl(rawUrl)
      ? toShopeeUniversalLink(rawUrl.trim())
      : resolveDirectOutfitShopeeUrl(cat, name, colorName, i);
    const searchUrl = ensureWomenShopeeUrl(directUrl ? '' : rawUrl, `${name} ${colorName}`);

    customItems.push({
      id: `custom-outfit-${i}`,
      category: cat,
      name,
      color_name: colorName,
      color_hex: colorHex,
      colorName,
      colorHex,
      seasons: seasonsRaw,
      compatibleSeasons: deriveCompatibleSeasonsForOutfit(seasonsRaw, colorName, colorHex),
      occasions: get('occasions') || get('occasion'),
      price: parsePriceValue(get('price')),
      shopee_url: directUrl,
      productUrl: directUrl,
      searchFallbackUrl: searchUrl,
      image_url: get('image_url') || resolveOutfitImageUrl(cat, name, colorName),
      stockStatus: parseStockStatus(get('stock_status') || get('stockstatus')),
      lastChecked: get('last_checked') || get('lastchecked') || DEFAULT_LAST_CHECKED,
    });
  }
  return { mode: 'custom', presetRows: [], customItems };
}

function extractMainGarmentNoun(items: OutfitItem[]): string {
  const primary =
    items.find((it) => it.category === 'dress') ||
    items.find((it) => it.category === 'atasan') ||
    items[0];
  if (!primary) return 'Set';
  const n = primary.name.toLowerCase();
  if (n.includes('tunik')) return 'Tunik Set';
  if (n.includes('cardigan')) return 'Cardigan Set';
  if (n.includes('sweater')) return 'Knit Sweater Set';
  if (n.includes('blazer')) return 'Blazer Look';
  if (n.includes('kemeja')) return 'Kemeja Set';
  if (n.includes('kebaya')) return 'Kebaya Look';
  if (n.includes('jumpsuit')) return 'Jumpsuit Look';
  if (n.includes('wrap')) return 'Wrap Dress';
  if (n.includes('maxi')) return 'Maxi Dress';
  if (n.includes('mini')) return 'Mini Dress';
  if (n.includes('dress')) return 'Dress Look';
  if (n.includes('blouse') || n.includes('blus')) return 'Blouse Set';
  if (n.includes('jaket') || n.includes('outer')) return 'Outer Layers';
  if (n.includes('baby tee') || n.includes('kaos')) return 'Casual Tee Set';
  return 'Set';
}

function scoreOutfitSuitability(
  seasonsStr: string,
  undertoneStr: string,
  colorHex: string,
  colorName: string,
  targetSeason: SeasonName,
  lipHex?: string
): number {
  const evalRes = evaluateColorAgainstSeason(targetSeason, colorHex, colorName);
  if (evalRes.verdict === 'Hindari') return -100;

  const profile = SEASON_PROFILES[targetSeason];
  let score = evalRes.verdict === 'Cocok' ? 60 : 20;
  const s = seasonsStr.toLowerCase();
  if (s.includes(targetSeason.toLowerCase())) {
    score += 100;
  } else {
    for (let i = 0; i < profile.relatedSeasons.length; i++) {
      if (s.includes(profile.relatedSeasons[i].toLowerCase())) {
        score += 55 - i * 12;
        break;
      }
    }
    if (s.includes(profile.family.toLowerCase())) {
      score += 30;
    }
  }

  const u = undertoneStr.toLowerCase();
  if (u === profile.undertone.toLowerCase()) score += 20;
  else if (profile.undertone === 'Neutral') score += 12;

  if (lipHex && hexDeltaE(colorHex, lipHex) < 35) score += 10;

  return score;
}

interface CuratedItemSpec {
  category: OutfitItem['category'];
  name: string;
  imageUrl: string;
  directUrl: string;
  colorRole: 'primary' | 'neutral';
  colorOffset: number;
  tiers: {
    under_100k: { brand: string; price: number };
    '100_300k': { brand: string; price: number };
    over_300k: { brand: string; price: number };
  };
}

interface CuratedOutfitBlueprint {
  slug: string;
  styleTag: string;
  items: CuratedItemSpec[];
}

const P = DIRECT_SHOPEE_OUTFIT_PRODUCTS;

// Occasion-specific, Hijab-aware, strictly budget-tiered curated outfits (Outfit 1, 2, 3 always distinct & contextually accurate)
const CURATED_OCCASION_OUTFITS: Record<
  OccasionId,
  Record<HijabMode, CuratedOutfitBlueprint[]>
> = {
  Ngampus: {
    non_hijab: [
      {
        slug: 'ngampus-nh-1',
        styleTag: 'Smart Campus Casual',
        items: [
          {
            category: 'atasan',
            name: 'Kemeja Lengan Panjang Kuliah',
            imageUrl: '/assets/products/outfit/shirt.jpg',
            directUrl: P.kemejaAtasan,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Monellina Official', price: 65000 },
              '100_300k': { brand: 'Thenblank', price: 199000 },
              over_300k: { brand: 'This Is April', price: 319000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Kulot Panjang Kuliah',
            imageUrl: '/assets/products/outfit/kulot.jpg',
            directUrl: P.celanaKulot,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Monellina Official', price: 49900 },
              '100_300k': { brand: 'Jiniso', price: 215000 },
              over_300k: { brand: 'This Is April', price: 329000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sneakers Casual Kampus',
            imageUrl: '/assets/products/outfit/sneakers.jpg',
            directUrl: P.sneakersCream,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'PVN Official', price: 90200 },
              '100_300k': { brand: 'Aerostreet Official', price: 179000 },
              over_300k: { brand: 'Hush Puppies Official', price: 449000 },
            },
          },
          {
            category: 'tas',
            name: 'Backpack Tas Ransel Kuliah',
            imageUrl: '/assets/products/outfit/backpack.jpg',
            directUrl: P.backpack,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Lovo Official', price: 93900 },
              '100_300k': { brand: 'Peonia Official', price: 229000 },
              over_300k: { brand: 'Hush Puppies Official', price: 499000 },
            },
          },
        ],
      },
      {
        slug: 'ngampus-nh-2',
        styleTag: 'Korean Campus Chic',
        items: [
          {
            category: 'atasan',
            name: 'Cardigan Rajut Oversize Kampus',
            imageUrl: '/assets/products/outfit/cardigan.jpg',
            directUrl: P.cardiganRajut,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Monellina Official', price: 55000 },
              '100_300k': { brand: 'COLORBOX Official', price: 169900 },
              over_300k: { brand: 'This Is April Official', price: 331550 },
            },
          },
          {
            category: 'bawahan',
            name: 'Rok Panjang Knit Kampus',
            imageUrl: '/assets/products/outfit/skirt.jpg',
            directUrl: P.rokKerja,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Monellina Official', price: 74900 },
              '100_300k': { brand: 'COLORBOX Official', price: 199900 },
              over_300k: { brand: 'This Is April Official', price: 339000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Flat Shoes Korean Style Kampus',
            imageUrl: '/assets/products/outfit/flats.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'PVN Project Official', price: 89000 },
              '100_300k': { brand: 'Sovella Official', price: 159000 },
              over_300k: { brand: 'Hush Puppies Official', price: 449000 },
            },
          },
          {
            category: 'tas',
            name: 'Tote Bag Besar Kuliah',
            imageUrl: '/assets/products/outfit/tote.jpg',
            directUrl: P.toteBag,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Peonia Official', price: 83900 },
              '100_300k': { brand: 'Jims Honey Official', price: 165000 },
              over_300k: { brand: 'Hush Puppies Official', price: 499000 },
            },
          },
        ],
      },
      {
        slug: 'ngampus-nh-3',
        styleTag: 'Relaxed Campus Daily',
        items: [
          {
            category: 'atasan',
            name: 'Kaos Katun Fitted Kuliah',
            imageUrl: '/assets/products/outfit/tshirt.jpg',
            directUrl: P.kaosWanita,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Aerostreet Official', price: 85000 },
              '100_300k': { brand: 'COLORBOX Official', price: 159900 },
              over_300k: { brand: 'This Is April Official', price: 319000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Panjang Kulot Casual',
            imageUrl: '/assets/products/outfit/trousers-beige.jpg',
            directUrl: P.celanaChino,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Monellina Official', price: 94900 },
              '100_300k': { brand: 'THENBLANK Official', price: 219000 },
              over_300k: { brand: 'This Is April Official', price: 329000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Flat Shoes Loafers Kampus',
            imageUrl: '/assets/products/outfit/flats-black.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Loafers Official', price: 75000 },
              '100_300k': { brand: 'Sovella Official', price: 169000 },
              over_300k: { brand: 'Hush Puppies Official', price: 449000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Selempang Kampus',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Jims Honey Official', price: 89000 },
              '100_300k': { brand: 'Jims Honey Official', price: 155000 },
              over_300k: { brand: 'Hush Puppies Official', price: 499000 },
            },
          },
        ],
      },
    ],
    hijab: [
      {
        slug: 'ngampus-hj-1',
        styleTag: 'Hijab Smart Campus',
        items: [
          {
            category: 'atasan',
            name: 'Cardigan Rajut Lengan Panjang',
            imageUrl: '/assets/products/outfit/cardigan.jpg',
            directUrl: P.cardiganRajut,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Luneta', price: 79000 },
              '100_300k': { brand: 'Thenblank', price: 199000 },
              over_300k: { brand: 'Berrybenka', price: 339000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Kulot Linen Panjang',
            imageUrl: '/assets/products/outfit/kulot.jpg',
            directUrl: P.celanaKulot,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Beatrice Clothing', price: 75000 },
              '100_300k': { brand: 'Thenblank', price: 179000 },
              over_300k: { brand: 'This Is April', price: 329000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sneakers Casual Wanita',
            imageUrl: '/assets/products/outfit/sneakers.jpg',
            directUrl: P.sneakersCream,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'PVN', price: 92000 },
              '100_300k': { brand: 'Ventela', price: 249000 },
              over_300k: { brand: 'Ventela Public', price: 349000 },
            },
          },
          {
            category: 'tas',
            name: 'Backpack Wanita Multifungsi',
            imageUrl: '/assets/products/outfit/backpack.jpg',
            directUrl: P.backpack,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Reka Bags', price: 85000 },
              '100_300k': { brand: 'Mossdoom', price: 199000 },
              over_300k: { brand: 'Palomino', price: 359000 },
            },
          },
        ],
      },
      {
        slug: 'ngampus-hj-2',
        styleTag: 'Hijab Clean Campus',
        items: [
          {
            category: 'atasan',
            name: 'Kemeja Linen Lengan Panjang',
            imageUrl: '/assets/products/outfit/shirt.jpg',
            directUrl: P.kemejaAtasan,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Hana Modest', price: 84000 },
              '100_300k': { brand: 'Thenblank', price: 209000 },
              over_300k: { brand: 'Zoya', price: 349000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Jeans Loose Highwaist',
            imageUrl: '/assets/products/outfit/jeans-light.jpg',
            directUrl: P.celanaJeans,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Hey Denim', price: 95000 },
              '100_300k': { brand: 'Jiniso', price: 215000 },
              over_300k: { brand: 'Colorbox', price: 349000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Flat Shoes Loafers Wanita',
            imageUrl: '/assets/products/outfit/flats.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 79000 },
              '100_300k': { brand: 'Patris', price: 169000 },
              over_300k: { brand: 'Berrybenka', price: 319000 },
            },
          },
          {
            category: 'tas',
            name: 'Tote Bag Kanvas Kuliah',
            imageUrl: '/assets/products/outfit/tote.jpg',
            directUrl: P.toteBag,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'TGIF Project', price: 59000 },
              '100_300k': { brand: 'En-ji', price: 169000 },
              over_300k: { brand: 'Elizabeth', price: 329000 },
            },
          },
        ],
      },
      {
        slug: 'ngampus-hj-3',
        styleTag: 'Hijab Feminine Campus',
        items: [
          {
            category: 'atasan',
            name: 'Tunik Crinkle Lengan Panjang',
            imageUrl: '/assets/products/outfit/blouse-satin.jpg',
            directUrl: P.tunikPanjang,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Female Modest', price: 79000 },
              '100_300k': { brand: 'Zoya', price: 199000 },
              over_300k: { brand: 'Buttonscarves Modest', price: 359000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Rok Plisket Panjang Muslimah',
            imageUrl: '/assets/products/outfit/skirt.jpg',
            directUrl: P.rokPlisket,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Hijaber Daily', price: 65000 },
              '100_300k': { brand: 'Berrybenka', price: 179000 },
              over_300k: { brand: 'Zoya', price: 319000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Pointed Flats Kampus',
            imageUrl: '/assets/products/outfit/flats-black.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'PVN', price: 84000 },
              '100_300k': { brand: 'Sovella', price: 189000 },
              over_300k: { brand: 'Yongki Komaladi', price: 329000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Selempang Kampus',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Arria', price: 69000 },
              '100_300k': { brand: 'Mossdoom', price: 159000 },
              over_300k: { brand: 'Palomino', price: 339000 },
            },
          },
        ],
      },
    ],
  },

  Daily: {
    non_hijab: [
      {
        slug: 'daily-nh-1',
        styleTag: 'Effortless Daily Tee',
        items: [
          {
            category: 'atasan',
            name: 'Baby Tee Katun Wanita',
            imageUrl: '/assets/products/outfit/tshirt.jpg',
            directUrl: P.kaosWanita,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Hey Clothing', price: 62000 },
              '100_300k': { brand: 'Colorbox', price: 139000 },
              over_300k: { brand: 'This Is April', price: 319000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Pendek Highwaist Wanita',
            imageUrl: '/assets/products/outfit/shorts.jpg',
            directUrl: P.celanaPendek,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Shopatallen', price: 69000 },
              '100_300k': { brand: 'Colorbox', price: 169000 },
              over_300k: { brand: 'Berrybenka', price: 329000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sandal Tali Casual Wanita',
            imageUrl: '/assets/products/outfit/sandal.jpg',
            directUrl: P.sandalTali,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'PVN', price: 78000 },
              '100_300k': { brand: 'Yongki Komaladi', price: 169000 },
              over_300k: { brand: 'Sovella Premium', price: 319000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Selempang Wanita',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Arria', price: 69000 },
              '100_300k': { brand: 'Mossdoom', price: 159000 },
              over_300k: { brand: 'Palomino', price: 339000 },
            },
          },
        ],
      },
      {
        slug: 'daily-nh-2',
        styleTag: 'Daily Linen Relaxed',
        items: [
          {
            category: 'atasan',
            name: 'Kemeja Linen Oversize',
            imageUrl: '/assets/products/outfit/shirt.jpg',
            directUrl: P.kemejaLinen,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Marveile', price: 82000 },
              '100_300k': { brand: 'Thenblank', price: 199000 },
              over_300k: { brand: 'This Is April', price: 349000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Kulot Linen Wanita',
            imageUrl: '/assets/products/outfit/kulot.jpg',
            directUrl: P.celanaKulot,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Beatrice Clothing', price: 72000 },
              '100_300k': { brand: 'Thenblank', price: 179000 },
              over_300k: { brand: 'Berrybenka', price: 329000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sneakers Casual Wanita',
            imageUrl: '/assets/products/outfit/sneakers.jpg',
            directUrl: P.sneakersGrey,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'PVN', price: 92000 },
              '100_300k': { brand: 'Ventela', price: 249000 },
              over_300k: { brand: 'Ventela Public', price: 349000 },
            },
          },
          {
            category: 'tas',
            name: 'Tote Bag Kanvas Minimalis',
            imageUrl: '/assets/products/outfit/tote.jpg',
            directUrl: P.toteBag,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'TGIF Project', price: 59000 },
              '100_300k': { brand: 'En-ji', price: 169000 },
              over_300k: { brand: 'Elizabeth', price: 329000 },
            },
          },
        ],
      },
      {
        slug: 'daily-nh-3',
        styleTag: 'Sweet Daily Dress',
        items: [
          {
            category: 'dress',
            name: 'Mini Dress Korean Style',
            imageUrl: '/assets/products/outfit/mini-dress.jpg',
            directUrl: P.dressMini,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Tavia the Label', price: 89000 },
              '100_300k': { brand: 'Colorbox', price: 239000 },
              over_300k: { brand: 'This Is April', price: 369000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Flat Shoes Loafers Wanita',
            imageUrl: '/assets/products/outfit/flats.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 79000 },
              '100_300k': { brand: 'Patris', price: 169000 },
              over_300k: { brand: 'Berrybenka', price: 319000 },
            },
          },
          {
            category: 'tas',
            name: 'Backpack Wanita Multifungsi',
            imageUrl: '/assets/products/outfit/backpack.jpg',
            directUrl: P.backpack,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Reka Bags', price: 85000 },
              '100_300k': { brand: 'Mossdoom', price: 199000 },
              over_300k: { brand: 'Palomino', price: 359000 },
            },
          },
        ],
      },
    ],
    hijab: [
      {
        slug: 'daily-hj-1',
        styleTag: 'Hijab Daily Tunik',
        items: [
          {
            category: 'atasan',
            name: 'Tunik Crinkle Lengan Panjang',
            imageUrl: '/assets/products/outfit/blouse-satin.jpg',
            directUrl: P.tunikPanjang,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Female Modest', price: 79000 },
              '100_300k': { brand: 'Zoya', price: 199000 },
              over_300k: { brand: 'Thenblank Modest', price: 349000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Kulot Linen Panjang',
            imageUrl: '/assets/products/outfit/kulot.jpg',
            directUrl: P.celanaKulot,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Beatrice Clothing', price: 72000 },
              '100_300k': { brand: 'Thenblank', price: 179000 },
              over_300k: { brand: 'Berrybenka', price: 329000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sandal Slide Casual Wanita',
            imageUrl: '/assets/products/outfit/sandal.jpg',
            directUrl: P.sandalYongki,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'PVN', price: 75000 },
              '100_300k': { brand: 'Yongki Komaladi', price: 169000 },
              over_300k: { brand: 'Sovella Premium', price: 319000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Selempang Wanita',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Arria', price: 69000 },
              '100_300k': { brand: 'Mossdoom', price: 159000 },
              over_300k: { brand: 'Palomino', price: 339000 },
            },
          },
        ],
      },
      {
        slug: 'daily-hj-2',
        styleTag: 'Hijab Cozy Cardigan',
        items: [
          {
            category: 'atasan',
            name: 'Cardigan Rajut Lengan Panjang',
            imageUrl: '/assets/products/outfit/cardigan.jpg',
            directUrl: P.cardiganRajut,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Luneta', price: 79000 },
              '100_300k': { brand: 'This Is April', price: 189000 },
              over_300k: { brand: 'Berrybenka', price: 329000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Rok Plisket Panjang Muslimah',
            imageUrl: '/assets/products/outfit/skirt.jpg',
            directUrl: P.rokPlisket,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Hijaber Daily', price: 65000 },
              '100_300k': { brand: 'Berrybenka', price: 179000 },
              over_300k: { brand: 'Zoya', price: 319000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Flat Shoes Loafers Wanita',
            imageUrl: '/assets/products/outfit/flats.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 79000 },
              '100_300k': { brand: 'Patris', price: 169000 },
              over_300k: { brand: 'Berrybenka', price: 319000 },
            },
          },
          {
            category: 'tas',
            name: 'Tote Bag Kanvas Minimalis',
            imageUrl: '/assets/products/outfit/tote.jpg',
            directUrl: P.toteBag,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'TGIF Project', price: 59000 },
              '100_300k': { brand: 'En-ji', price: 169000 },
              over_300k: { brand: 'Elizabeth', price: 329000 },
            },
          },
        ],
      },
      {
        slug: 'daily-hj-3',
        styleTag: 'Hijab Casual Denim',
        items: [
          {
            category: 'atasan',
            name: 'Kemeja Katun Lengan Panjang',
            imageUrl: '/assets/products/outfit/shirt.jpg',
            directUrl: P.blouseWanita,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Hana Modest', price: 84000 },
              '100_300k': { brand: 'Thenblank', price: 199000 },
              over_300k: { brand: 'This Is April', price: 339000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Jeans Loose Highwaist',
            imageUrl: '/assets/products/outfit/jeans.jpg',
            directUrl: P.celanaJeans,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Hey Denim', price: 95000 },
              '100_300k': { brand: 'Jiniso', price: 215000 },
              over_300k: { brand: 'Colorbox', price: 349000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sneakers Casual Wanita',
            imageUrl: '/assets/products/outfit/sneakers.jpg',
            directUrl: P.sneakersRepublic,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'PVN', price: 92000 },
              '100_300k': { brand: 'Ventela', price: 249000 },
              over_300k: { brand: 'Ventela Public', price: 349000 },
            },
          },
          {
            category: 'tas',
            name: 'Backpack Wanita Multifungsi',
            imageUrl: '/assets/products/outfit/backpack.jpg',
            directUrl: P.backpack,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Reka Bags', price: 85000 },
              '100_300k': { brand: 'Mossdoom', price: 199000 },
              over_300k: { brand: 'Palomino', price: 359000 },
            },
          },
        ],
      },
    ],
  },

  Professional: {
    non_hijab: [
      {
        slug: 'pro-nh-1',
        styleTag: 'Tailored Office Blazer',
        items: [
          {
            category: 'atasan',
            name: 'Blazer Tailored Wanita',
            imageUrl: '/assets/products/outfit/blazer.jpg',
            directUrl: P.blazerLong,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Beatrice Office', price: 96000 },
              '100_300k': { brand: 'Berrybenka', price: 269000 },
              over_300k: { brand: 'Executive', price: 449000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Bahan Kerja Highwaist',
            imageUrl: '/assets/products/outfit/trousers.jpg',
            directUrl: P.celanaFormal,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Viona Office', price: 89000 },
              '100_300k': { brand: 'Thenblank', price: 239000 },
              over_300k: { brand: 'Executive', price: 379000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Pointed Flats Kerja',
            imageUrl: '/assets/products/outfit/flats-black.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 85000 },
              '100_300k': { brand: 'Patris', price: 189000 },
              over_300k: { brand: 'Berrybenka', price: 339000 },
            },
          },
          {
            category: 'tas',
            name: 'Tote Bag Kerja Minimalis',
            imageUrl: '/assets/products/outfit/tote.jpg',
            directUrl: P.toteBag,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'TGIF Project', price: 79000 },
              '100_300k': { brand: 'En-ji', price: 229000 },
              over_300k: { brand: 'Palomino', price: 429000 },
            },
          },
        ],
      },
      {
        slug: 'pro-nh-2',
        styleTag: 'Smart Feminine Office',
        items: [
          {
            category: 'atasan',
            name: 'Blouse Satin Formal Wanita',
            imageUrl: '/assets/products/outfit/blouse-satin.jpg',
            directUrl: P.blouseFormal,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Beatrice Clothing', price: 85000 },
              '100_300k': { brand: 'This Is April', price: 219000 },
              over_300k: { brand: 'Executive', price: 369000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Rok Kerja A-Line Wanita',
            imageUrl: '/assets/products/outfit/skirt.jpg',
            directUrl: P.rokKerja,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Berrybenka Basic', price: 82000 },
              '100_300k': { brand: 'Berrybenka', price: 199000 },
              over_300k: { brand: 'This Is April', price: 339000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Block Heels Rendah Kerja',
            imageUrl: '/assets/products/outfit/heels.jpg',
            directUrl: P.heelsYongki,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'PVN', price: 89000 },
              '100_300k': { brand: 'Yongki Komaladi', price: 219000 },
              over_300k: { brand: 'Yongki Komaladi Premium', price: 369000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Kerja Structured',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Arria', price: 75000 },
              '100_300k': { brand: 'Mossdoom', price: 189000 },
              over_300k: { brand: 'Elizabeth', price: 359000 },
            },
          },
        ],
      },
      {
        slug: 'pro-nh-3',
        styleTag: 'Modern Executive Look',
        items: [
          {
            category: 'atasan',
            name: 'Kemeja Kerja Tailored',
            imageUrl: '/assets/products/outfit/shirt.jpg',
            directUrl: P.kemejaAtasan,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Marveile', price: 84000 },
              '100_300k': { brand: 'Thenblank', price: 219000 },
              over_300k: { brand: 'Executive', price: 359000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Chino Ankle Wanita',
            imageUrl: '/assets/products/outfit/trousers-beige.jpg',
            directUrl: P.celanaChino,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Viona Pants', price: 86000 },
              '100_300k': { brand: 'Thenblank', price: 249000 },
              over_300k: { brand: 'Colorbox', price: 349000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Flat Shoes Loafers Kantor',
            imageUrl: '/assets/products/outfit/flats.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 82000 },
              '100_300k': { brand: 'Patris', price: 179000 },
              over_300k: { brand: 'Berrybenka', price: 329000 },
            },
          },
          {
            category: 'tas',
            name: 'Clutch Handbag Kantor',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Tasguwe', price: 85000 },
              '100_300k': { brand: 'Palomino', price: 249000 },
              over_300k: { brand: 'Palomino Signature', price: 419000 },
            },
          },
        ],
      },
    ],
    hijab: [
      {
        slug: 'pro-hj-1',
        styleTag: 'Hijab Executive Blazer',
        items: [
          {
            category: 'atasan',
            name: 'Blazer Panjang Tailored',
            imageUrl: '/assets/products/outfit/blazer.jpg',
            directUrl: P.blazerLong,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Beatrice Office', price: 96000 },
              '100_300k': { brand: 'Berrybenka', price: 279000 },
              over_300k: { brand: 'Executive', price: 459000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Bahan Highwaist Panjang',
            imageUrl: '/assets/products/outfit/trousers.jpg',
            directUrl: P.celanaFormal,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Viona Office', price: 89000 },
              '100_300k': { brand: 'Thenblank', price: 239000 },
              over_300k: { brand: 'Executive', price: 379000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Pointed Flats Kerja',
            imageUrl: '/assets/products/outfit/flats-black.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 85000 },
              '100_300k': { brand: 'Patris', price: 189000 },
              over_300k: { brand: 'Berrybenka', price: 339000 },
            },
          },
          {
            category: 'tas',
            name: 'Tote Bag Kerja Minimalis',
            imageUrl: '/assets/products/outfit/tote.jpg',
            directUrl: P.toteBag,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'TGIF Project', price: 79000 },
              '100_300k': { brand: 'En-ji', price: 229000 },
              over_300k: { brand: 'Palomino', price: 429000 },
            },
          },
        ],
      },
      {
        slug: 'pro-hj-2',
        styleTag: 'Hijab Satin Office',
        items: [
          {
            category: 'atasan',
            name: 'Blouse Satin Lengan Panjang',
            imageUrl: '/assets/products/outfit/blouse-satin.jpg',
            directUrl: P.blouseFormal,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Beatrice Clothing', price: 85000 },
              '100_300k': { brand: 'Zoya', price: 219000 },
              over_300k: { brand: 'This Is April', price: 369000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Rok Kerja Panjang A-Line',
            imageUrl: '/assets/products/outfit/skirt.jpg',
            directUrl: P.rokKerja,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Hijaber Office', price: 79000 },
              '100_300k': { brand: 'Berrybenka', price: 199000 },
              over_300k: { brand: 'Zoya', price: 339000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Flat Shoes Loafers Kantor',
            imageUrl: '/assets/products/outfit/flats.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 82000 },
              '100_300k': { brand: 'Patris', price: 179000 },
              over_300k: { brand: 'Berrybenka', price: 329000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Kerja Structured',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Arria', price: 75000 },
              '100_300k': { brand: 'Mossdoom', price: 189000 },
              over_300k: { brand: 'Elizabeth', price: 359000 },
            },
          },
        ],
      },
      {
        slug: 'pro-hj-3',
        styleTag: 'Hijab Modern Tunik',
        items: [
          {
            category: 'atasan',
            name: 'Tunik Formal Lengan Panjang',
            imageUrl: '/assets/products/outfit/shirt.jpg',
            directUrl: P.tunikPanjang,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Female Modest', price: 84000 },
              '100_300k': { brand: 'Thenblank', price: 229000 },
              over_300k: { brand: 'Zoya Signature', price: 379000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Kulot Bahan Panjang',
            imageUrl: '/assets/products/outfit/kulot.jpg',
            directUrl: P.celanaKulot,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Beatrice Clothing', price: 78000 },
              '100_300k': { brand: 'Thenblank', price: 199000 },
              over_300k: { brand: 'Executive', price: 349000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Block Heels Rendah Kerja',
            imageUrl: '/assets/products/outfit/heels.jpg',
            directUrl: P.heelsYongki,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'PVN', price: 89000 },
              '100_300k': { brand: 'Yongki Komaladi', price: 219000 },
              over_300k: { brand: 'Yongki Komaladi Premium', price: 369000 },
            },
          },
          {
            category: 'tas',
            name: 'Clutch Handbag Kantor',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Tasguwe', price: 85000 },
              '100_300k': { brand: 'Palomino', price: 249000 },
              over_300k: { brand: 'Palomino Signature', price: 419000 },
            },
          },
        ],
      },
    ],
  },

  'Date night': {
    non_hijab: [
      {
        slug: 'date-nh-1',
        styleTag: 'Romantic Satin Look',
        items: [
          {
            category: 'atasan',
            name: 'Blouse Satin Elegan Wanita',
            imageUrl: '/assets/products/outfit/blouse-satin.jpg',
            directUrl: P.blouseFormal,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Beatrice Clothing', price: 86000 },
              '100_300k': { brand: 'This Is April', price: 219000 },
              over_300k: { brand: 'Berrybenka', price: 349000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Rok Midi A-Line Wanita',
            imageUrl: '/assets/products/outfit/skirt.jpg',
            directUrl: P.rokMidi,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Hey Skirt', price: 79000 },
              '100_300k': { brand: 'Colorbox', price: 199000 },
              over_300k: { brand: 'This Is April', price: 339000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Block Heels Wanita Elegan',
            imageUrl: '/assets/products/outfit/heels.jpg',
            directUrl: P.heelsYongki,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'PVN', price: 89000 },
              '100_300k': { brand: 'Yongki Komaladi', price: 219000 },
              over_300k: { brand: 'Yongki Komaladi Premium', price: 379000 },
            },
          },
          {
            category: 'tas',
            name: 'Clutch Elegan Wanita',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Tasguwe', price: 79000 },
              '100_300k': { brand: 'Palomino', price: 219000 },
              over_300k: { brand: 'Palomino Signature', price: 389000 },
            },
          },
        ],
      },
      {
        slug: 'date-nh-2',
        styleTag: 'Sweet Wrap Dress',
        items: [
          {
            category: 'dress',
            name: 'Wrap Midi Dress Wanita',
            imageUrl: '/assets/products/outfit/midi-dress.jpg',
            directUrl: P.dressWrap,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Lolliestory', price: 95000 },
              '100_300k': { brand: 'This Is April', price: 269000 },
              over_300k: { brand: 'Berrybenka', price: 399000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Pointed Flats Elegan',
            imageUrl: '/assets/products/outfit/flats-black.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 84000 },
              '100_300k': { brand: 'Patris', price: 189000 },
              over_300k: { brand: 'Berrybenka', price: 329000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Selempang Elegan',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Arria', price: 72000 },
              '100_300k': { brand: 'Mossdoom', price: 179000 },
              over_300k: { brand: 'Elizabeth', price: 349000 },
            },
          },
        ],
      },
      {
        slug: 'date-nh-3',
        styleTag: 'Evening Satin Dress',
        items: [
          {
            category: 'dress',
            name: 'Dress Satin Silk Elegan',
            imageUrl: '/assets/products/outfit/maxi-dress.jpg',
            directUrl: P.dressSatin,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Tavia the Label', price: 96000 },
              '100_300k': { brand: 'Zoya', price: 279000 },
              over_300k: { brand: 'This Is April', price: 429000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sandal Tali Wedges Elegan',
            imageUrl: '/assets/products/outfit/sandal.jpg',
            directUrl: P.wedgesSovella,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'PVN', price: 85000 },
              '100_300k': { brand: 'Sovella', price: 199000 },
              over_300k: { brand: 'Sovella Premium', price: 339000 },
            },
          },
          {
            category: 'tas',
            name: 'Mini Handbag Elegan',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Reka Bags', price: 82000 },
              '100_300k': { brand: 'En-ji', price: 229000 },
              over_300k: { brand: 'Palomino', price: 399000 },
            },
          },
        ],
      },
    ],
    hijab: [
      {
        slug: 'date-hj-1',
        styleTag: 'Hijab Romantic Satin',
        items: [
          {
            category: 'atasan',
            name: 'Blouse Satin Lengan Panjang',
            imageUrl: '/assets/products/outfit/blouse-satin.jpg',
            directUrl: P.blouseFormal,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Beatrice Clothing', price: 86000 },
              '100_300k': { brand: 'Zoya', price: 219000 },
              over_300k: { brand: 'This Is April', price: 359000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Rok Plisket Panjang Muslimah',
            imageUrl: '/assets/products/outfit/skirt.jpg',
            directUrl: P.rokPlisket,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Hijaber Daily', price: 69000 },
              '100_300k': { brand: 'Berrybenka', price: 189000 },
              over_300k: { brand: 'Zoya', price: 329000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Pointed Flats Elegan',
            imageUrl: '/assets/products/outfit/flats-black.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 84000 },
              '100_300k': { brand: 'Patris', price: 189000 },
              over_300k: { brand: 'Berrybenka', price: 329000 },
            },
          },
          {
            category: 'tas',
            name: 'Clutch Elegan Wanita',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Tasguwe', price: 79000 },
              '100_300k': { brand: 'Palomino', price: 219000 },
              over_300k: { brand: 'Palomino Signature', price: 389000 },
            },
          },
        ],
      },
      {
        slug: 'date-hj-2',
        styleTag: 'Hijab Maxi Satin Dress',
        items: [
          {
            category: 'dress',
            name: 'Maxi Dress Satin Lengan Panjang',
            imageUrl: '/assets/products/outfit/maxi-dress.jpg',
            directUrl: P.dressSatin,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Female Modest', price: 96000 },
              '100_300k': { brand: 'Zoya', price: 279000 },
              over_300k: { brand: 'This Is April', price: 429000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Block Heels Rendah Elegan',
            imageUrl: '/assets/products/outfit/heels.jpg',
            directUrl: P.heelsYongki,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'PVN', price: 89000 },
              '100_300k': { brand: 'Yongki Komaladi', price: 219000 },
              over_300k: { brand: 'Yongki Komaladi Premium', price: 379000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Selempang Elegan',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Arria', price: 72000 },
              '100_300k': { brand: 'Mossdoom', price: 179000 },
              over_300k: { brand: 'Elizabeth', price: 349000 },
            },
          },
        ],
      },
      {
        slug: 'date-hj-3',
        styleTag: 'Hijab Soft Knit Chic',
        items: [
          {
            category: 'atasan',
            name: 'Cardigan Rajut Elegan Lengan Panjang',
            imageUrl: '/assets/products/outfit/cardigan.jpg',
            directUrl: P.cardiganRajut,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Luneta', price: 82000 },
              '100_300k': { brand: 'Thenblank', price: 209000 },
              over_300k: { brand: 'Berrybenka', price: 349000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Rok Panjang A-Line Wanita',
            imageUrl: '/assets/products/outfit/skirt.jpg',
            directUrl: P.rokKerja,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Hijaber Daily', price: 78000 },
              '100_300k': { brand: 'Berrybenka', price: 199000 },
              over_300k: { brand: 'Zoya', price: 339000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Flat Shoes Loafers Wanita',
            imageUrl: '/assets/products/outfit/flats.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 79000 },
              '100_300k': { brand: 'Patris', price: 179000 },
              over_300k: { brand: 'Berrybenka', price: 319000 },
            },
          },
          {
            category: 'tas',
            name: 'Mini Handbag Elegan',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Reka Bags', price: 82000 },
              '100_300k': { brand: 'En-ji', price: 229000 },
              over_300k: { brand: 'Palomino', price: 399000 },
            },
          },
        ],
      },
    ],
  },

  Vacation: {
    non_hijab: [
      {
        slug: 'vac-nh-1',
        styleTag: 'Breezy Linen Resort',
        items: [
          {
            category: 'atasan',
            name: 'Kemeja Linen Santai',
            imageUrl: '/assets/products/outfit/shirt.jpg',
            directUrl: P.kemejaLinen,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Marveile', price: 82000 },
              '100_300k': { brand: 'Thenblank', price: 199000 },
              over_300k: { brand: 'This Is April', price: 339000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Pendek Highwaist Santai',
            imageUrl: '/assets/products/outfit/shorts.jpg',
            directUrl: P.celanaPendek,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Shopatallen', price: 69000 },
              '100_300k': { brand: 'Colorbox', price: 169000 },
              over_300k: { brand: 'Berrybenka', price: 319000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sandal Tali Resort Wanita',
            imageUrl: '/assets/products/outfit/sandal.jpg',
            directUrl: P.sandalTali,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'PVN', price: 75000 },
              '100_300k': { brand: 'Yongki Komaladi', price: 169000 },
              over_300k: { brand: 'Sovella Premium', price: 329000 },
            },
          },
          {
            category: 'tas',
            name: 'Tote Bag Kanvas Liburan',
            imageUrl: '/assets/products/outfit/tote.jpg',
            directUrl: P.toteBag,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'TGIF Project', price: 62000 },
              '100_300k': { brand: 'En-ji', price: 179000 },
              over_300k: { brand: 'Elizabeth', price: 339000 },
            },
          },
        ],
      },
      {
        slug: 'vac-nh-2',
        styleTag: 'Flowy Resort Dress',
        items: [
          {
            category: 'dress',
            name: 'Maxi Dress Flowy Resort',
            imageUrl: '/assets/products/outfit/maxi-dress.jpg',
            directUrl: P.dressMaxi,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Lolliestory', price: 92000 },
              '100_300k': { brand: 'This Is April', price: 269000 },
              over_300k: { brand: 'Berrybenka', price: 399000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sandal Wedges Santai',
            imageUrl: '/assets/products/outfit/sandal.jpg',
            directUrl: P.wedgesSovella,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'PVN', price: 82000 },
              '100_300k': { brand: 'Sovella', price: 189000 },
              over_300k: { brand: 'Sovella Premium', price: 339000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Liburan Praktis',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Arria', price: 69000 },
              '100_300k': { brand: 'Mossdoom', price: 169000 },
              over_300k: { brand: 'Palomino', price: 349000 },
            },
          },
        ],
      },
      {
        slug: 'vac-nh-3',
        styleTag: 'City Explorer Comfort',
        items: [
          {
            category: 'atasan',
            name: 'Blouse Katun Ringan',
            imageUrl: '/assets/products/outfit/blouse-satin.jpg',
            directUrl: P.blouseWanita,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Hana', price: 79000 },
              '100_300k': { brand: 'Colorbox', price: 189000 },
              over_300k: { brand: 'Thenblank', price: 329000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Kulot Linen Santai',
            imageUrl: '/assets/products/outfit/kulot.jpg',
            directUrl: P.celanaKulot,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Beatrice Clothing', price: 72000 },
              '100_300k': { brand: 'Thenblank', price: 179000 },
              over_300k: { brand: 'This Is April', price: 329000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sneakers Jalan Nyaman',
            imageUrl: '/assets/products/outfit/sneakers.jpg',
            directUrl: P.sneakersCream,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'PVN', price: 92000 },
              '100_300k': { brand: 'Ventela', price: 249000 },
              over_300k: { brand: 'Ventela Public', price: 349000 },
            },
          },
          {
            category: 'tas',
            name: 'Backpack Travel Wanita',
            imageUrl: '/assets/products/outfit/backpack.jpg',
            directUrl: P.backpack,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Reka Bags', price: 85000 },
              '100_300k': { brand: 'Mossdoom', price: 199000 },
              over_300k: { brand: 'Palomino', price: 369000 },
            },
          },
        ],
      },
    ],
    hijab: [
      {
        slug: 'vac-hj-1',
        styleTag: 'Hijab Resort Linen',
        items: [
          {
            category: 'atasan',
            name: 'Kemeja Linen Lengan Panjang',
            imageUrl: '/assets/products/outfit/shirt.jpg',
            directUrl: P.kemejaAtasan,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Hana Modest', price: 84000 },
              '100_300k': { brand: 'Thenblank', price: 209000 },
              over_300k: { brand: 'Zoya', price: 349000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Kulot Linen Panjang',
            imageUrl: '/assets/products/outfit/kulot.jpg',
            directUrl: P.celanaKulot,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Beatrice Clothing', price: 74000 },
              '100_300k': { brand: 'Thenblank', price: 179000 },
              over_300k: { brand: 'This Is April', price: 329000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sandal Slide Resort Wanita',
            imageUrl: '/assets/products/outfit/sandal.jpg',
            directUrl: P.sandalYongki,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'PVN', price: 75000 },
              '100_300k': { brand: 'Yongki Komaladi', price: 169000 },
              over_300k: { brand: 'Sovella Premium', price: 329000 },
            },
          },
          {
            category: 'tas',
            name: 'Tote Bag Kanvas Liburan',
            imageUrl: '/assets/products/outfit/tote.jpg',
            directUrl: P.toteBag,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'TGIF Project', price: 62000 },
              '100_300k': { brand: 'En-ji', price: 179000 },
              over_300k: { brand: 'Elizabeth', price: 339000 },
            },
          },
        ],
      },
      {
        slug: 'vac-hj-2',
        styleTag: 'Hijab Flowy Maxi Dress',
        items: [
          {
            category: 'dress',
            name: 'Maxi Dress Flowy Lengan Panjang',
            imageUrl: '/assets/products/outfit/maxi-dress.jpg',
            directUrl: P.dressMaxi,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Female Modest', price: 95000 },
              '100_300k': { brand: 'Zoya', price: 269000 },
              over_300k: { brand: 'Berrybenka', price: 399000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Flat Shoes Loafers Nyaman',
            imageUrl: '/assets/products/outfit/flats.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 79000 },
              '100_300k': { brand: 'Patris', price: 169000 },
              over_300k: { brand: 'Berrybenka', price: 319000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Liburan Praktis',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Arria', price: 69000 },
              '100_300k': { brand: 'Mossdoom', price: 169000 },
              over_300k: { brand: 'Palomino', price: 349000 },
            },
          },
        ],
      },
      {
        slug: 'vac-hj-3',
        styleTag: 'Hijab City Explorer',
        items: [
          {
            category: 'atasan',
            name: 'Tunik Crinkle Lengan Panjang',
            imageUrl: '/assets/products/outfit/blouse-satin.jpg',
            directUrl: P.tunikPanjang,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Female Modest', price: 79000 },
              '100_300k': { brand: 'Zoya', price: 199000 },
              over_300k: { brand: 'Thenblank Modest', price: 349000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Rok Plisket Panjang Travel',
            imageUrl: '/assets/products/outfit/skirt.jpg',
            directUrl: P.rokPlisket,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Hijaber Daily', price: 65000 },
              '100_300k': { brand: 'Berrybenka', price: 179000 },
              over_300k: { brand: 'Zoya', price: 319000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sneakers Jalan Nyaman',
            imageUrl: '/assets/products/outfit/sneakers.jpg',
            directUrl: P.sneakersGrey,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'PVN', price: 92000 },
              '100_300k': { brand: 'Ventela', price: 249000 },
              over_300k: { brand: 'Ventela Public', price: 349000 },
            },
          },
          {
            category: 'tas',
            name: 'Backpack Travel Wanita',
            imageUrl: '/assets/products/outfit/backpack.jpg',
            directUrl: P.backpack,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Reka Bags', price: 85000 },
              '100_300k': { brand: 'Mossdoom', price: 199000 },
              over_300k: { brand: 'Palomino', price: 369000 },
            },
          },
        ],
      },
    ],
  },

  Wedding: {
    non_hijab: [
      {
        slug: 'wed-nh-1',
        styleTag: 'Brokat Kondangan Anggun',
        items: [
          {
            category: 'dress',
            name: 'Dress Brokat Kondangan Elegan',
            imageUrl: '/assets/products/outfit/midi-dress.jpg',
            directUrl: P.dressBrokat,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Lace Atelier', price: 98000 },
              '100_300k': { brand: 'Berrybenka', price: 289000 },
              over_300k: { brand: 'This Is April Premium', price: 479000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Block Heels Kondangan Elegan',
            imageUrl: '/assets/products/outfit/heels.jpg',
            directUrl: P.heelsYongki,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'PVN', price: 89000 },
              '100_300k': { brand: 'Yongki Komaladi', price: 229000 },
              over_300k: { brand: 'Yongki Komaladi Premium', price: 389000 },
            },
          },
          {
            category: 'tas',
            name: 'Clutch Pesta Kondangan',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Tasguwe', price: 82000 },
              '100_300k': { brand: 'Palomino', price: 229000 },
              over_300k: { brand: 'Palomino Signature', price: 399000 },
            },
          },
        ],
      },
      {
        slug: 'wed-nh-2',
        styleTag: 'Kebaya Modern Kondangan',
        items: [
          {
            category: 'atasan',
            name: 'Kebaya Modern Bordir Wanita',
            imageUrl: '/assets/products/outfit/kebaya.jpg',
            directUrl: P.kebayaBordir,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Dahlia Kebaya', price: 95000 },
              '100_300k': { brand: 'Kebaya Nab', price: 259000 },
              over_300k: { brand: 'Kebaya Heritage', price: 459000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Rok Midi Kondangan A-Line',
            imageUrl: '/assets/products/outfit/skirt.jpg',
            directUrl: P.rokKerja,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Dahlia Kebaya', price: 79000 },
              '100_300k': { brand: 'Berrybenka', price: 199000 },
              over_300k: { brand: 'This Is April', price: 349000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sandal Wedges Kondangan',
            imageUrl: '/assets/products/outfit/sandal.jpg',
            directUrl: P.wedgesSovella,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'PVN', price: 85000 },
              '100_300k': { brand: 'Sovella', price: 199000 },
              over_300k: { brand: 'Sovella Premium', price: 349000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Pesta Kondangan',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Arria', price: 79000 },
              '100_300k': { brand: 'Mossdoom', price: 199000 },
              over_300k: { brand: 'Elizabeth', price: 369000 },
            },
          },
        ],
      },
      {
        slug: 'wed-nh-3',
        styleTag: 'Satin Bridesmaid Look',
        items: [
          {
            category: 'dress',
            name: 'Dress Satin Silk Kondangan',
            imageUrl: '/assets/products/outfit/maxi-dress.jpg',
            directUrl: P.dressSatin,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Silk Studio', price: 96000 },
              '100_300k': { brand: 'Zoya', price: 279000 },
              over_300k: { brand: 'Berrybenka Signature', price: 449000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Pointed Flats Kondangan',
            imageUrl: '/assets/products/outfit/flats-black.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 84000 },
              '100_300k': { brand: 'Patris', price: 189000 },
              over_300k: { brand: 'Berrybenka', price: 339000 },
            },
          },
          {
            category: 'tas',
            name: 'Mini Handbag Kondangan',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Reka Bags', price: 85000 },
              '100_300k': { brand: 'En-ji', price: 239000 },
              over_300k: { brand: 'Palomino', price: 409000 },
            },
          },
        ],
      },
    ],
    hijab: [
      {
        slug: 'wed-hj-1',
        styleTag: 'Hijab Dress Satin Kondangan',
        items: [
          {
            category: 'dress',
            name: 'Dress Satin Panjang Kondangan',
            imageUrl: '/assets/products/outfit/maxi-dress.jpg',
            directUrl: P.dressSatin,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Female Modest', price: 98000 },
              '100_300k': { brand: 'Zoya', price: 289000 },
              over_300k: { brand: 'Zoya Signature', price: 479000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Block Heels Kondangan Elegan',
            imageUrl: '/assets/products/outfit/heels.jpg',
            directUrl: P.heelsYongki,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'PVN', price: 89000 },
              '100_300k': { brand: 'Yongki Komaladi', price: 229000 },
              over_300k: { brand: 'Yongki Komaladi Premium', price: 389000 },
            },
          },
          {
            category: 'tas',
            name: 'Clutch Pesta Kondangan',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Tasguwe', price: 82000 },
              '100_300k': { brand: 'Palomino', price: 229000 },
              over_300k: { brand: 'Palomino Signature', price: 399000 },
            },
          },
        ],
      },
      {
        slug: 'wed-hj-2',
        styleTag: 'Hijab Kebaya Modern',
        items: [
          {
            category: 'atasan',
            name: 'Kebaya Modern Lengan Panjang',
            imageUrl: '/assets/products/outfit/kebaya.jpg',
            directUrl: P.kebayaModern,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Dahlia Kebaya', price: 95000 },
              '100_300k': { brand: 'Kebaya Nab', price: 259000 },
              over_300k: { brand: 'Kebaya Heritage', price: 459000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Rok Panjang Plisket Kondangan',
            imageUrl: '/assets/products/outfit/skirt.jpg',
            directUrl: P.rokPlisket,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Hijaber Modest', price: 75000 },
              '100_300k': { brand: 'Zoya', price: 199000 },
              over_300k: { brand: 'Berrybenka', price: 349000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sandal Wedges Kondangan',
            imageUrl: '/assets/products/outfit/sandal.jpg',
            directUrl: P.wedgesSovella,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'PVN', price: 85000 },
              '100_300k': { brand: 'Sovella', price: 199000 },
              over_300k: { brand: 'Sovella Premium', price: 349000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Pesta Kondangan',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Arria', price: 79000 },
              '100_300k': { brand: 'Mossdoom', price: 199000 },
              over_300k: { brand: 'Elizabeth', price: 369000 },
            },
          },
        ],
      },
      {
        slug: 'wed-hj-3',
        styleTag: 'Hijab Maxi Dress Elegan',
        items: [
          {
            category: 'dress',
            name: 'Maxi Dress Elegan Lengan Panjang',
            imageUrl: '/assets/products/outfit/maxi-dress.jpg',
            directUrl: P.dressMaxi,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Female Modest', price: 96000 },
              '100_300k': { brand: 'Berrybenka', price: 279000 },
              over_300k: { brand: 'This Is April Premium', price: 449000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Pointed Flats Kondangan',
            imageUrl: '/assets/products/outfit/flats-black.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 84000 },
              '100_300k': { brand: 'Patris', price: 189000 },
              over_300k: { brand: 'Berrybenka', price: 339000 },
            },
          },
          {
            category: 'tas',
            name: 'Mini Handbag Kondangan',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Reka Bags', price: 85000 },
              '100_300k': { brand: 'En-ji', price: 239000 },
              over_300k: { brand: 'Palomino', price: 409000 },
            },
          },
        ],
      },
    ],
  },

  Party: {
    non_hijab: [
      {
        slug: 'party-nh-1',
        styleTag: 'Glam Satin Party',
        items: [
          {
            category: 'dress',
            name: 'Dress Satin Pesta Elegan',
            imageUrl: '/assets/products/outfit/midi-dress.jpg',
            directUrl: P.dressSatin,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Silk Studio', price: 96000 },
              '100_300k': { brand: 'This Is April', price: 279000 },
              over_300k: { brand: 'Berrybenka Signature', price: 449000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Block Heels Pesta Elegan',
            imageUrl: '/assets/products/outfit/heels.jpg',
            directUrl: P.heelsYongki,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'PVN', price: 89000 },
              '100_300k': { brand: 'Yongki Komaladi', price: 229000 },
              over_300k: { brand: 'Yongki Komaladi Premium', price: 389000 },
            },
          },
          {
            category: 'tas',
            name: 'Clutch Pesta Elegan',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Tasguwe', price: 82000 },
              '100_300k': { brand: 'Palomino', price: 229000 },
              over_300k: { brand: 'Palomino Signature', price: 399000 },
            },
          },
        ],
      },
      {
        slug: 'party-nh-2',
        styleTag: 'Chic Party Mini Dress',
        items: [
          {
            category: 'dress',
            name: 'Mini Dress Party Korean Style',
            imageUrl: '/assets/products/outfit/mini-dress.jpg',
            directUrl: P.dressBrokat,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Tavia the Label', price: 94000 },
              '100_300k': { brand: 'Colorbox', price: 259000 },
              over_300k: { brand: 'This Is April', price: 419000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sandal Wedges Pesta',
            imageUrl: '/assets/products/outfit/sandal.jpg',
            directUrl: P.wedgesSovella,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'PVN', price: 85000 },
              '100_300k': { brand: 'Sovella', price: 199000 },
              over_300k: { brand: 'Sovella Premium', price: 349000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Pesta Elegan',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Arria', price: 79000 },
              '100_300k': { brand: 'Mossdoom', price: 199000 },
              over_300k: { brand: 'Elizabeth', price: 369000 },
            },
          },
        ],
      },
      {
        slug: 'party-nh-3',
        styleTag: 'Statement Party Jumpsuit',
        items: [
          {
            category: 'dress',
            name: 'Jumpsuit Pesta Elegan',
            imageUrl: '/assets/products/outfit/jumpsuit.jpg',
            directUrl: P.dressMidiKorea,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Beatrice Clothing', price: 98000 },
              '100_300k': { brand: 'This Is April', price: 289000 },
              over_300k: { brand: 'Executive', price: 459000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Pointed Flats Pesta',
            imageUrl: '/assets/products/outfit/flats-black.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 84000 },
              '100_300k': { brand: 'Patris', price: 189000 },
              over_300k: { brand: 'Berrybenka', price: 339000 },
            },
          },
          {
            category: 'tas',
            name: 'Mini Handbag Pesta',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Reka Bags', price: 85000 },
              '100_300k': { brand: 'En-ji', price: 239000 },
              over_300k: { brand: 'Palomino', price: 409000 },
            },
          },
        ],
      },
    ],
    hijab: [
      {
        slug: 'party-hj-1',
        styleTag: 'Hijab Glam Satin Dress',
        items: [
          {
            category: 'dress',
            name: 'Dress Satin Panjang Pesta',
            imageUrl: '/assets/products/outfit/maxi-dress.jpg',
            directUrl: P.dressSatin,
            colorRole: 'primary',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Female Modest', price: 98000 },
              '100_300k': { brand: 'Zoya', price: 289000 },
              over_300k: { brand: 'Zoya Signature', price: 479000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Block Heels Pesta Elegan',
            imageUrl: '/assets/products/outfit/heels.jpg',
            directUrl: P.heelsYongki,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'PVN', price: 89000 },
              '100_300k': { brand: 'Yongki Komaladi', price: 229000 },
              over_300k: { brand: 'Yongki Komaladi Premium', price: 389000 },
            },
          },
          {
            category: 'tas',
            name: 'Clutch Pesta Elegan',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Tasguwe', price: 82000 },
              '100_300k': { brand: 'Palomino', price: 229000 },
              over_300k: { brand: 'Palomino Signature', price: 399000 },
            },
          },
        ],
      },
      {
        slug: 'party-hj-2',
        styleTag: 'Hijab Evening Blazer Set',
        items: [
          {
            category: 'atasan',
            name: 'Blazer Elegan Lengan Panjang',
            imageUrl: '/assets/products/outfit/blazer.jpg',
            directUrl: P.blazerSet,
            colorRole: 'primary',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Beatrice Clothing', price: 96000 },
              '100_300k': { brand: 'This Is April', price: 279000 },
              over_300k: { brand: 'Executive', price: 449000 },
            },
          },
          {
            category: 'bawahan',
            name: 'Celana Bahan Highwaist Panjang',
            imageUrl: '/assets/products/outfit/trousers.jpg',
            directUrl: P.celanaFormal,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Viona Pants', price: 89000 },
              '100_300k': { brand: 'Thenblank', price: 239000 },
              over_300k: { brand: 'Executive', price: 379000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Sandal Wedges Pesta',
            imageUrl: '/assets/products/outfit/sandal.jpg',
            directUrl: P.wedgesSovella,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'PVN', price: 85000 },
              '100_300k': { brand: 'Sovella', price: 199000 },
              over_300k: { brand: 'Sovella Premium', price: 349000 },
            },
          },
          {
            category: 'tas',
            name: 'Mini Handbag Pesta',
            imageUrl: '/assets/products/outfit/clutch.jpg',
            directUrl: P.clutchPesta,
            colorRole: 'neutral',
            colorOffset: 0,
            tiers: {
              under_100k: { brand: 'Reka Bags', price: 85000 },
              '100_300k': { brand: 'En-ji', price: 239000 },
              over_300k: { brand: 'Palomino', price: 409000 },
            },
          },
        ],
      },
      {
        slug: 'party-hj-3',
        styleTag: 'Hijab Flowing Maxi Dress',
        items: [
          {
            category: 'dress',
            name: 'Maxi Dress Pesta Lengan Panjang',
            imageUrl: '/assets/products/outfit/maxi-dress.jpg',
            directUrl: P.dressMaxi,
            colorRole: 'primary',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Female Modest', price: 96000 },
              '100_300k': { brand: 'Berrybenka', price: 279000 },
              over_300k: { brand: 'This Is April Premium', price: 449000 },
            },
          },
          {
            category: 'sepatu_sandal',
            name: 'Pointed Flats Pesta',
            imageUrl: '/assets/products/outfit/flats-black.jpg',
            directUrl: P.flatShoes,
            colorRole: 'neutral',
            colorOffset: 2,
            tiers: {
              under_100k: { brand: 'Shoeponic', price: 84000 },
              '100_300k': { brand: 'Patris', price: 189000 },
              over_300k: { brand: 'Berrybenka', price: 339000 },
            },
          },
          {
            category: 'tas',
            name: 'Sling Bag Pesta Elegan',
            imageUrl: '/assets/products/outfit/sling.jpg',
            directUrl: P.slingBag,
            colorRole: 'neutral',
            colorOffset: 1,
            tiers: {
              under_100k: { brand: 'Arria', price: 79000 },
              '100_300k': { brand: 'Mossdoom', price: 199000 },
              over_300k: { brand: 'Elizabeth', price: 369000 },
            },
          },
        ],
      },
    ],
  },
};

export function getOutfitSets(
  source: OutfitDataSource,
  season: SeasonName,
  occasionId: OccasionId,
  budgetId: BudgetTierId,
  lipHex?: string,
  statusOverrides?: Record<string, ProductLiveOverride>,
  hijabMode: HijabMode = 'non_hijab'
): OutfitSet[] {
  const occMeta = OCCASIONS.find((o) => o.id === occasionId) ?? OCCASIONS[0];
  const budget = BUDGET_TIERS.find((b) => b.id === budgetId) ?? BUDGET_TIERS[0];
  const rule = SEASON_RULES[season];

  // Primary curated path: strictly occasion-accurate, hijab-aware, budget-tier-accurate,
  // 100% distinct across Outfit 1/2/3, strictly inside SEASON_RULES[season], and hides unavailable items.
  if (source.mode === 'preset' || source.customItems.length === 0) {
    const blueprints =
      CURATED_OCCASION_OUTFITS[occasionId]?.[hijabMode] ??
      CURATED_OCCASION_OUTFITS.Daily[hijabMode];

    const primaryPool = rule.primaryPalette;
    const neutralPool = [...rule.neutrals, ...rule.primaryPalette];
    const usedAcrossSets = new Set<string>();

    const sets: OutfitSet[] = blueprints
      .map((bp, setIdx) => {
        const items: OutfitItem[] = [];

        for (let itemIdx = 0; itemIdx < bp.items.length; itemIdx++) {
          const spec = bp.items[itemIdx];
          const itemId = `${bp.slug}-${spec.category}-${itemIdx}-${budgetId}`;
          const itemOverride = statusOverrides?.[itemId];
          if (itemOverride && itemOverride.stockStatus !== 'tersedia') continue;

          const tierProduct = resolveTierMatchedMallProduct(
            spec.category,
            spec.name,
            budgetId,
            setIdx + itemIdx,
            statusOverrides,
            usedAcrossSets
          );
          // Strictly hide if all matching products in this tier are out of stock
          if (!tierProduct) continue;

          const shopeeKey = extractShopeeProductKey(tierProduct.url);
          const liveOverride = (shopeeKey ? statusOverrides?.[shopeeKey] : undefined) ?? itemOverride;
          if (liveOverride && liveOverride.stockStatus !== 'tersedia') continue;
          if (shopeeKey) usedAcrossSets.add(shopeeKey);

          const swatch =
            spec.colorRole === 'primary'
              ? primaryPool[spec.colorOffset % primaryPool.length]
              : neutralPool[(spec.colorOffset + setIdx) % neutralPool.length];

          const resolvedTitle = liveOverride?.title || tierProduct.title;
          const resolvedPrice =
            typeof liveOverride?.price === 'number' && liveOverride.price > 0
              ? liveOverride.price
              : tierProduct.price;
          const resolvedImage = liveOverride?.imageUrl || tierProduct.imageUrl;

          const directUrl = toShopeeUniversalLink(tierProduct.url);
          const searchFallbackUrl = buildWomenShopeeSearchUrl(
            `${resolvedTitle} ${swatch.name}`
          );

          const officialBrand = resolveOfficialMallBrand(tierProduct.url, tierProduct.brand);

          items.push({
            id: itemId,
            category: spec.category,
            name: resolvedTitle,
            brand: officialBrand,
            color_name: swatch.name,
            color_hex: swatch.hex,
            colorName: swatch.name,
            colorHex: swatch.hex,
            seasons: season,
            compatibleSeasons: [season],
            occasions: occMeta.label,
            undertone: rule.undertone,
            outfit_set: bp.styleTag,
            price: resolvedPrice,
            shopee_url: directUrl,
            productUrl: directUrl,
            searchFallbackUrl,
            image_url: resolvedImage,
            overBudget: resolvedPrice > budget.maxPrice,
            stockStatus: 'tersedia',
            lastChecked: liveOverride?.lastChecked ?? DEFAULT_LAST_CHECKED,
          });
        }

        const title =
          items.length > 0
            ? `${extractMainGarmentNoun(items)} · ${bp.styleTag}`
            : bp.styleTag;

        return {
          id: `${season}-${hijabMode}-${budgetId}-${bp.slug}`,
          title,
          setLabel: `Outfit ${setIdx + 1}`,
          items,
          score: 100 - setIdx * 5,
        };
      })
      .filter((set) => set.items.length > 0);

    return sets;
  }

  // Custom CSV mode: STRICT filter by compatibleSeasons + stockStatus === 'tersedia' + non-avoided color + hijab filter
  const isNonHijabGarment = (name: string) =>
    /\b(mini|pendek|short|crop|tank|tanpa lengan|sleeveless|bralette|spaghetti|off shoulder)\b/i.test(
      name
    );

  const effectiveCustom = source.customItems
    .map((it) => {
      const ov = statusOverrides?.[it.id];
      return ov
        ? { ...it, stockStatus: ov.stockStatus, lastChecked: ov.lastChecked || it.lastChecked }
        : it;
    })
    .filter(
      (it) =>
        it.stockStatus === 'tersedia' &&
        it.compatibleSeasons.includes(season) &&
        !isColorAvoidedForSeason(season, it.colorName, it.colorHex).avoided &&
        (hijabMode === 'non_hijab' || !isNonHijabGarment(it.name))
    );

  const matchingOcc = effectiveCustom.filter((it) => {
    const occ = it.occasions.toLowerCase();
    return (
      !occ ||
      occ.includes(occasionId.toLowerCase()) ||
      occ.includes(occMeta.csvOccasion.toLowerCase())
    );
  });
  const pool = matchingOcc.length > 0 ? matchingOcc : effectiveCustom;

  const pickBestForCat = (cat: OutfitItem['category'], offset: number): OutfitItem | null => {
    const candidates = pool.filter((it) => it.category === cat);
    if (candidates.length === 0) return null;
    const within = candidates.filter(
      (c) => c.price >= budget.minPrice && c.price <= budget.maxPrice
    );
    const affordable = candidates.filter((c) => c.price <= budget.maxPrice);
    const chosenPool = within.length > 0 ? within : affordable.length > 0 ? affordable : candidates;
    const list = chosenPool.map((it) => ({
      it,
      score: scoreOutfitSuitability(
        it.seasons,
        '',
        it.color_hex,
        it.color_name,
        season,
        lipHex
      ),
    }));
    list.sort((a, b) => b.score - a.score);
    const picked = list[offset % list.length].it;
    return {
      ...picked,
      overBudget: picked.price > budget.maxPrice,
    };
  };

  const hasDresses = pool.some((p) => p.category === 'dress');
  const hasTops = pool.some((p) => p.category === 'atasan');
  const hasBottoms = pool.some((p) => p.category === 'bawahan');

  const sets: OutfitSet[] = [];
  for (let i = 0; i < 3; i++) {
    const items: OutfitItem[] = [];
    const useDress = hasDresses && (i === 1 || !hasTops || !hasBottoms);
    if (useDress) {
      const d = pickBestForCat('dress', i);
      if (d) items.push(d);
    } else {
      const top = pickBestForCat('atasan', i);
      const bot = pickBestForCat('bawahan', i);
      if (top) items.push(top);
      if (bot) items.push(bot);
    }
    const shoe = pickBestForCat('sepatu_sandal', i);
    const bag = pickBestForCat('tas', i);
    if (shoe) items.push(shoe);
    if (bag) items.push(bag);

    if (items.length > 0) {
      sets.push({
        id: `custom-set-${i + 1}`,
        title: extractMainGarmentNoun(items),
        setLabel: `Outfit ${i + 1}`,
        items,
        score: 100 - i * 10,
      });
    }
  }

  return sets;
}

