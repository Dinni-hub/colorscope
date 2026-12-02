import {
  BudgetTierId,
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
  getSeasonReplacementColor,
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
    if (n.includes('satin') || n.includes('blouse') || n.includes('blus')) {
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
    if (n.includes('beige') || n.includes('krem') || n.includes('cream') || n.includes('camel') || n.includes('olive') || n.includes('taupe') || n.includes('off-white')) {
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
    if (n.includes('clutch') || n.includes('top handle')) {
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
  if (n.includes('hitam') || n.includes('black')) {
    return '/assets/products/outfit/flats-black.jpg';
  }
  return '/assets/products/outfit/flats.jpg';
}

export function buildWomenShopeeSearchUrl(query: string): string {
  const clean = (query || '').trim();
  const q = /\b(wanita|cewek|perempuan)\b/i.test(clean) ? clean : `${clean} wanita`;
  return `https://shopee.co.id/search?keyword=${encodeURIComponent(q.trim())}`;
}

function ensureWomenShopeeUrl(rawUrl: string, fallbackName: string): string {
  const url = (rawUrl || '').trim();
  if (!url) {
    return buildWomenShopeeSearchUrl(fallbackName);
  }
  if (url.includes('shopee.co.id/search')) {
    try {
      const parsed = new URL(url);
      const kw = parsed.searchParams.get('keyword') || fallbackName;
      if (!/\b(wanita|cewek|perempuan)\b/i.test(kw)) {
        parsed.searchParams.set('keyword', `${kw} wanita`.trim());
        return parsed.toString();
      }
    } catch {
      return url;
    }
  }
  return url;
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

  // Standard 9+ column custom CSV:
  // category, name, color_name, color_hex, seasons, occasions, price, shopee_url, image_url, [stock_status, last_checked]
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
    const directUrl = isDirectProductUrl(rawUrl) ? rawUrl.trim() : '';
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
      shopee_url: directUrl || searchUrl,
      productUrl: directUrl,
      searchFallbackUrl: searchUrl,
      image_url: get('image_url') || resolveOutfitImageUrl(cat, name, colorName),
      stockStatus: parseStockStatus(get('stock_status') || get('stockstatus')),
      lastChecked: get('last_checked') || get('lastchecked') || DEFAULT_LAST_CHECKED,
    });
  }
  return { mode: 'custom', presetRows: [], customItems };
}

function sanitizeGarmentName(rawName: string, newColorName: string, season: SeasonName): string {
  const rule = SEASON_RULES[season];
  let name = rawName;
  if (rule.disallowPureBlack && /\b(hitam|black)\b/i.test(name)) {
    name = name.replace(/\b(hitam|black)\b/gi, newColorName).replace(/\s{2,}/g, ' ').trim();
  }
  return name;
}

function extractMainGarmentNoun(items: OutfitItem[]): string {
  const primary =
    items.find((it) => it.category === 'dress') ||
    items.find((it) => it.category === 'atasan') ||
    items[0];
  if (!primary) return 'Set';
  const n = primary.name.toLowerCase();
  if (n.includes('cardigan')) return 'Cardigan Set';
  if (n.includes('blazer')) return 'Blazer Look';
  if (n.includes('kemeja')) return 'Kemeja Set';
  if (n.includes('kebaya')) return 'Kebaya Look';
  if (n.includes('wrap dress')) return 'Wrap Dress';
  if (n.includes('maxi dress')) return 'Maxi Dress';
  if (n.includes('mini dress')) return 'Mini Dress';
  if (n.includes('dress')) return 'Dress Look';
  if (n.includes('blouse') || n.includes('blus')) return 'Blouse Set';
  if (n.includes('jaket') || n.includes('outer')) return 'Outer Layers';
  if (n.includes('baby tee') || n.includes('kaos')) return 'Casual Tee Set';
  return 'Set';
}

function buildTruthfulSetTitle(
  rawSetTitle: string,
  items: OutfitItem[],
  season: SeasonName,
  wasHarmonized: boolean
): string {
  const cleanRaw = rawSetTitle.replace(/^.*?-\s*/, '').trim();
  const primary =
    items.find((it) => it.category === 'dress') ||
    items.find((it) => it.category === 'atasan') ||
    items[0];
  const primaryColor = primary?.colorName || SEASON_RULES[season].primaryPalette[0].name;
  const garmentNoun = extractMainGarmentNoun(items);

  // Fix known contradiction: "Muted Mauve Hoodie" actually contains "Cardigan Rajut"
  if (!wasHarmonized) {
    let fixed = cleanRaw;
    if (/hoodie/i.test(fixed) && items.some((it) => /cardigan/i.test(it.name))) {
      fixed = fixed.replace(/hoodie/gi, 'Cardigan');
    }
    // Never leave a conflicting season name (like "Autumn", "Tropical Orange", "Mustard", "Ruby") in a different season
    const conflictingTitleToken =
      /autumn|spring|winter|summer|orange|mustard|terracotta|ruby|cherry|coral|forest|navy|butter|lavender|raspberry|camel|salmon/i.test(
        fixed
      );
    if (conflictingTitleToken) {
      return `${primaryColor} ${garmentNoun}`;
    }
    return fixed;
  }

  // Harmonized set gets an exact, truthful title combining its real in-palette color + real garment noun
  return `${primaryColor} ${garmentNoun}`;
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

export function getOutfitSets(
  source: OutfitDataSource,
  season: SeasonName,
  occasionId: OccasionId,
  budgetId: BudgetTierId,
  lipHex?: string,
  statusOverrides?: Record<string, { stockStatus: ProductStockStatus; lastChecked?: string }>
): OutfitSet[] {
  const occMeta = OCCASIONS.find((o) => o.id === occasionId) ?? OCCASIONS[0];
  const budget = BUDGET_TIERS.find((b) => b.id === budgetId) ?? BUDGET_TIERS[0];
  const rule = SEASON_RULES[season];

  if (source.mode === 'preset') {
    const occasionRows = source.presetRows.filter(
      (r) => r.occasion.toLowerCase() === occMeta.csvOccasion.toLowerCase()
    );

    const setMap = new Map<string, RawPresetOutfitRow[]>();
    for (const row of occasionRows) {
      const list = setMap.get(row.outfit_set) || [];
      list.push(row);
      setMap.set(row.outfit_set, list);
    }

    const useBudgetVariant = budgetId === 'under_100k';
    const rawEntries = Array.from(setMap.entries());

    // Pre-rank so the naturally closest preset set becomes Outfit 1
    rawEntries.sort(([, rowsA], [, rowsB]) => {
      const scoreRows = (rows: RawPresetOutfitRow[]) =>
        rows.reduce(
          (sum, r) =>
            sum +
            scoreOutfitSuitability(
              r.season,
              r.undertone,
              r.color_hex,
              r.color_name,
              season,
              lipHex
            ),
          0
        ) / Math.max(1, rows.length);
      return scoreRows(rowsB) - scoreRows(rowsA);
    });

    const sets: OutfitSet[] = rawEntries.slice(0, 3).map(([setTitle, rows], setIdx) => {
      let setWasHarmonized = false;

      const items: OutfitItem[] = rows.map((r, itemIdx) => {
        const price = useBudgetVariant ? r.price_budget : r.price_standard;
        const rawName = useBudgetVariant ? r.budget_name : r.product_name;
        const brand = useBudgetVariant ? r.budget_brand : r.brand;
        const rawShopeeUrl = useBudgetVariant ? r.shopee_url_budget : r.shopee_url_standard;

        // Check whether this preset item's color strictly matches SEASON_RULES[season]
        const colorEval = evaluateColorAgainstSeason(season, r.color_hex, r.color_name);
        const seasonDirectMatch = r.season.toLowerCase().includes(season.toLowerCase());
        const isColorValidForSeason =
          colorEval.verdict === 'Cocok' &&
          !isColorAvoidedForSeason(season, r.color_name, r.color_hex).avoided &&
          (seasonDirectMatch ||
            rule.relatedSeasons.some((rs) => r.season.toLowerCase().includes(rs.toLowerCase())));

        let finalColorName = r.color_name;
        let finalColorHex = r.color_hex;
        let colorReplaced = false;

        if (!isColorValidForSeason) {
          colorReplaced = true;
          setWasHarmonized = true;
          const isStatementPiece = r.item_type === 'atasan' || r.item_type === 'dress';
          if (isStatementPiece) {
            const swatch =
              rule.primaryPalette[(setIdx * 2 + itemIdx) % rule.primaryPalette.length];
            finalColorName = swatch.name;
            finalColorHex = swatch.hex;
          } else {
            const replacement = getSeasonReplacementColor(
              season,
              r.color_name,
              r.color_hex,
              'neutral',
              setIdx + itemIdx
            );
            finalColorName = replacement.name;
            finalColorHex = replacement.hex;
          }
        }

        const finalName = sanitizeGarmentName(rawName, finalColorName, season);
        const itemId = `${r.id}-${useBudgetVariant ? 'b' : 's'}`;
        const override = statusOverrides?.[itemId];
        const stockStatus: ProductStockStatus = override?.stockStatus ?? 'tersedia';
        const lastChecked = override?.lastChecked ?? DEFAULT_LAST_CHECKED;

        // Direct product URL is ONLY valid if original URL was a direct product page AND color was not swapped
        // AND stockStatus is 'tersedia' (never send Soft Summer to an "All Black" direct shoe listing!)
        const rawIsDirect = isDirectProductUrl(rawShopeeUrl);
        const directUrlValid =
          rawIsDirect && !colorReplaced && stockStatus === 'tersedia';
        const productUrl = directUrlValid ? rawShopeeUrl.trim() : '';
        const searchFallbackUrl = buildWomenShopeeSearchUrl(
          `${finalName} ${finalColorName}`
        );
        const effectiveShopeeUrl = productUrl || searchFallbackUrl;

        return {
          id: itemId,
          category: r.item_type,
          name: finalName,
          brand,
          color_name: finalColorName,
          color_hex: finalColorHex,
          colorName: finalColorName,
          colorHex: finalColorHex,
          seasons: season,
          compatibleSeasons: [season],
          occasions: r.occasion,
          undertone: rule.undertone,
          outfit_set: r.outfit_set,
          price,
          shopee_url: effectiveShopeeUrl,
          productUrl,
          searchFallbackUrl,
          image_url: resolveOutfitImageUrl(r.item_type, finalName, finalColorName),
          overBudget: price > budget.maxPrice,
          stockStatus: directUrlValid ? stockStatus : 'tersedia',
          lastChecked,
          replacedFromName:
            rawIsDirect && stockStatus !== 'tersedia'
              ? `${brand} ${finalName} (tautan lama tidak tersedia)`
              : undefined,
        };
      });

      const orderRank: Record<OutfitItem['category'], number> = {
        dress: 1,
        atasan: 1,
        bawahan: 2,
        sepatu_sandal: 3,
        tas: 4,
      };
      items.sort((a, b) => orderRank[a.category] - orderRank[b.category]);

      const truthfulTitle = buildTruthfulSetTitle(
        setTitle,
        items,
        season,
        setWasHarmonized
      );

      return {
        id: `${season}-${setTitle}`,
        title: truthfulTitle,
        setLabel: `Outfit ${setIdx + 1}`,
        items,
        score: 100 - setIdx * 5,
      };
    });

    return sets;
  }

  // Custom CSV mode: STRICT filter by compatibleSeasons + stockStatus === 'tersedia' + non-avoided color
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
        !isColorAvoidedForSeason(season, it.colorName, it.colorHex).avoided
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
    const within = candidates.filter((c) => c.price <= budget.maxPrice);
    const list = (within.length > 0 ? within : candidates).map((it) => ({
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
        title: `${items[0].colorName} ${extractMainGarmentNoun(items)}`,
        setLabel: `Outfit ${i + 1}`,
        items,
        score: 100 - i * 10,
      });
    }
  }

  return sets;
}

