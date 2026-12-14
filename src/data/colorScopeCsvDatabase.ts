import { HijabMode, OccasionId, SeasonName, SkinDepth, SkinToneId, Undertone } from '../types';
import { splitCsvLine } from './makeupDatabase';
import {
  adaptMakeupTextForSeason,
  evaluateColorAgainstSeason,
  getSeasonReplacementColor,
  isColorAvoidedForSeason,
  SEASON_RULES,
} from './seasonRules';

export type MakeupLookStyle = 'Korean' | 'Chinese' | 'Arabian';
export type CsvOutfitOccasion = 'Daily' | 'Ngampus' | 'Party' | 'Wedding' | 'Professional';

export interface SkinToneMeta {
  id: SkinToneId;
  label: string;
  shortLabel: string;
  guidanceLabel: string;
  skinDepth: SkinDepth;
  sampleHex: string;
  rank: number;
}

export const SKIN_TONE_ORDER: SkinToneId[] = [
  'very_fair',
  'fair',
  'light',
  'light_medium',
  'medium',
  'wheatish_tan',
  'dusky',
  'deep',
  'very_deep',
];

export const SKIN_TONE_META: Record<SkinToneId, SkinToneMeta> = {
  very_fair: {
    id: 'very_fair',
    label: 'Sangat Putih (Very Fair)',
    shortLabel: 'Very Fair',
    guidanceLabel: 'Sangat putih',
    skinDepth: 'Kuning langsat',
    sampleHex: '#F7DFD2',
    rank: 0,
  },
  fair: {
    id: 'fair',
    label: 'Putih / Cerah (Fair)',
    shortLabel: 'Fair',
    guidanceLabel: 'Putih / cerah',
    skinDepth: 'Kuning langsat',
    sampleHex: '#F1D0BE',
    rank: 1,
  },
  light: {
    id: 'light',
    label: 'Kuning Langsat Cerah (Light)',
    shortLabel: 'Light',
    guidanceLabel: 'Kuning langsat',
    skinDepth: 'Kuning langsat',
    sampleHex: '#E8C1A8',
    rank: 2,
  },
  light_medium: {
    id: 'light_medium',
    label: 'Kuning Langsat (Light Medium)',
    shortLabel: 'Light Medium',
    guidanceLabel: 'Kuning langsat',
    skinDepth: 'Kuning langsat',
    sampleHex: '#DFB193',
    rank: 3,
  },
  medium: {
    id: 'medium',
    label: 'Sawo Matang Terang (Medium)',
    shortLabel: 'Medium',
    guidanceLabel: 'Sawo matang terang',
    skinDepth: 'Sawo matang',
    sampleHex: '#D09C7C',
    rank: 4,
  },
  wheatish_tan: {
    id: 'wheatish_tan',
    label: 'Sawo Matang (Wheatish / Tan)',
    shortLabel: 'Wheatish / Tan',
    guidanceLabel: 'Sawo matang',
    skinDepth: 'Sawo matang',
    sampleHex: '#BE8763',
    rank: 5,
  },
  dusky: {
    id: 'dusky',
    label: 'Sawo Matang Gelap (Dusky)',
    shortLabel: 'Dusky',
    guidanceLabel: 'Sawo matang gelap',
    skinDepth: 'Gelap',
    sampleHex: '#A26B4B',
    rank: 6,
  },
  deep: {
    id: 'deep',
    label: 'Gelap (Deep)',
    shortLabel: 'Deep',
    guidanceLabel: 'Gelap',
    skinDepth: 'Gelap',
    sampleHex: '#845036',
    rank: 7,
  },
  very_deep: {
    id: 'very_deep',
    label: 'Sangat Gelap (Very Deep)',
    shortLabel: 'Very Deep',
    guidanceLabel: 'Sangat gelap',
    skinDepth: 'Gelap',
    sampleHex: '#633824',
    rank: 8,
  },
};

export function mapSkinToneToDepth(toneId: SkinToneId): SkinDepth {
  return SKIN_TONE_META[toneId].skinDepth;
}

function getHexLuminance(hex: string): number {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return 160;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export function inferSkinToneId(skinDepth: SkinDepth, skinHex?: string): SkinToneId {
  const lum = skinHex ? getHexLuminance(skinHex) : null;
  if (skinDepth === 'Kuning langsat') {
    if (lum !== null) {
      if (lum >= 218) return 'very_fair';
      if (lum >= 202) return 'fair';
      if (lum >= 184) return 'light';
    }
    return 'light_medium';
  }
  if (skinDepth === 'Sawo matang') {
    if (lum !== null && lum >= 168) return 'medium';
    return 'wheatish_tan';
  }
  // Gelap
  if (lum !== null) {
    if (lum >= 122) return 'dusky';
    if (lum < 88) return 'very_deep';
  }
  return 'deep';
}

// Raw CSV row types
export interface ShadeGuideRow {
  id: string;
  kategori: 'Foundation' | 'Foundation Bermerek' | 'Blush' | 'Lipstik' | 'Eyeshadow' | string;
  skinToneId: SkinToneId;
  skinToneLabel: string;
  shade: string;
  merek: string;
  namaProduk: string;
  peringkat: number | null;
  sumberGambar: string;
  catatan: string;
  keywordShopee: string;
  linkShopee: string;
}

export interface OutfitColorGuideRow {
  id: string;
  tipePanduan: 'Per Skin Tone' | 'Per Undertone' | string;
  kelompok: string;
  keterangan: string;
  targetIds: string[];
  no: number;
  warna: string;
  hexPerkiraan: string;
  keywordShopee: string;
  linkShopee: string;
  sumberGambar: string;
}

export interface OutfitInspirationItemRow {
  lookId: string;
  occasion: CsvOutfitOccasion | string;
  namaLook: string;
  gaya: string;
  tingkatFormalitas: number;
  relevansiIndonesia: 'tinggi' | 'rendah' | string;
  undertoneLookDraft: string;
  itemId: string;
  urutan: number;
  kategori: string;
  namaItem: string;
  detail: string;
  warna: string;
  hexPerkiraan: string;
  undertoneTagDraft: string;
  statusData: string;
  kataKunciShopee: string;
  linkCariShopee: string;
}

export interface MakeupLookRow {
  style: MakeupLookStyle;
  idLook: string;
  namaLook: string;
  sumberGambar: string;
  vibe: string;
  mata: string;
  alisBuluMata: string;
  pipi: string;
  bibir: string;
  base: string;
  aksesoriBusana: string;
  cocokUntuk: string;
  saranSkinToneIds: SkinToneId[];
  adaptasiSawoMatang: string;
}

export interface MakeupLookProductRow {
  style: MakeupLookStyle;
  id: string;
  idLook: string;
  namaLook: string;
  komponen: string;
  spesifikasi: string;
  keywordShopee: string;
  linkShopee: string;
}

export interface ColorScopeCsvDatabase {
  loaded: boolean;
  shadeGuides: ShadeGuideRow[];
  outfitColors: OutfitColorGuideRow[];
  outfitInspirations: OutfitInspirationItemRow[];
  makeupLooks: MakeupLookRow[];
  makeupLookProducts: MakeupLookProductRow[];
}

export const EMPTY_CSV_DATABASE: ColorScopeCsvDatabase = {
  loaded: false,
  shadeGuides: [],
  outfitColors: [],
  outfitInspirations: [],
  makeupLooks: [],
  makeupLookProducts: [],
};

function parseCsvRowsWithHeaders(csvText: string): Array<Record<string, string>> {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.replace(/^\uFEFF/, '').trim());
  const rows: Array<Record<string, string>> = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.length < 2) continue;
    const record: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      record[headers[j]] = cols[j] !== undefined ? cols[j].trim() : '';
    }
    rows.push(record);
  }
  return rows;
}

function normalizeSkinToneId(raw: string): SkinToneId | null {
  const clean = raw.toLowerCase().trim();
  if ((SKIN_TONE_ORDER as string[]).includes(clean)) {
    return clean as SkinToneId;
  }
  return null;
}

function parseShadeGuidesCsv(csvText: string): ShadeGuideRow[] {
  const rows = parseCsvRowsWithHeaders(csvText);
  const out: ShadeGuideRow[] = [];
  for (const r of rows) {
    const toneId = normalizeSkinToneId(r['ID Skin Tone'] || '');
    if (!toneId || !r['Shade']) continue;
    const rankNum = Number(r['Peringkat']);
    out.push({
      id: r['ID'] || `SG-${out.length + 1}`,
      kategori: r['Kategori'] || 'Foundation',
      skinToneId: toneId,
      skinToneLabel: r['Skin Tone'] || SKIN_TONE_META[toneId].label,
      shade: r['Shade'],
      merek: r['Merek'] || '',
      namaProduk: r['Nama Produk'] || '',
      peringkat: Number.isFinite(rankNum) && rankNum > 0 ? rankNum : null,
      sumberGambar: r['Sumber Gambar'] || '',
      catatan: r['Catatan'] || '',
      keywordShopee: r['Keyword Shopee'] || '',
      linkShopee:
        r['Link Shopee'] ||
        `https://shopee.co.id/search?keyword=${encodeURIComponent(r['Keyword Shopee'] || r['Shade'])}`,
    });
  }
  return out;
}

function parseOutfitWarnaCsv(csvText: string): OutfitColorGuideRow[] {
  const rows = parseCsvRowsWithHeaders(csvText);
  const out: OutfitColorGuideRow[] = [];
  for (const r of rows) {
    if (!r['Warna']) continue;
    const targetIds = (r['ID Skin Tone / Undertone'] || '')
      .split(',')
      .map((s) => s.toLowerCase().trim())
      .filter(Boolean);
    const noNum = Number(r['No']);
    out.push({
      id: r['ID'] || `OC-${out.length + 1}`,
      tipePanduan: r['Tipe Panduan'] || 'Per Skin Tone',
      kelompok: r['Kelompok'] || '',
      keterangan: r['Keterangan'] || '',
      targetIds,
      no: Number.isFinite(noNum) ? noNum : out.length + 1,
      warna: r['Warna'],
      hexPerkiraan: /^#[0-9a-fA-F]{6}$/.test(r['Kode HEX (perkiraan)'] || '')
        ? r['Kode HEX (perkiraan)']
        : '#B8A8CC',
      keywordShopee: r['Keyword Shopee'] || '',
      linkShopee:
        r['Link Shopee'] ||
        `https://shopee.co.id/search?keyword=${encodeURIComponent(r['Keyword Shopee'] || r['Warna'])}`,
      sumberGambar: r['Sumber Gambar'] || '',
    });
  }
  return out;
}

function ensureWomenSearchLink(rawUrl: string, fallbackQuery: string): string {
  const url = (rawUrl || '').trim();
  if (!url) {
    const q = /\b(wanita|cewek|perempuan)\b/i.test(fallbackQuery)
      ? fallbackQuery
      : `${fallbackQuery} wanita`;
    return `https://shopee.co.id/search?keyword=${encodeURIComponent(q)}`;
  }
  if (url.includes('shopee.co.id/search')) {
    try {
      const parsed = new URL(url);
      const kw = parsed.searchParams.get('keyword') || fallbackQuery;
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

function parseOutfitInspirasiCsv(csvText: string): OutfitInspirationItemRow[] {
  const rows = parseCsvRowsWithHeaders(csvText);
  const out: OutfitInspirationItemRow[] = [];
  for (const r of rows) {
    if (!r['look_id'] || !r['nama_item']) continue;
    const orderNum = Number(r['urutan']);
    const formalNum = Number(r['tingkat_formalitas_draft']);
    const fallbackKw = r['kata_kunci_shopee'] || r['nama_item'];
    out.push({
      lookId: r['look_id'],
      occasion: r['occasion'] || 'Daily',
      namaLook: r['nama_look'] || r['look_id'],
      gaya: r['gaya'] || '',
      tingkatFormalitas: Number.isFinite(formalNum) ? formalNum : 3,
      relevansiIndonesia: (r['relevansi_indonesia'] || 'tinggi').toLowerCase(),
      undertoneLookDraft: (r['undertone_look_draft'] || 'neutral').toLowerCase(),
      itemId: r['item_id'] || `${r['look_id']}-${out.length + 1}`,
      urutan: Number.isFinite(orderNum) ? orderNum : out.length + 1,
      kategori: r['kategori'] || 'atasan',
      namaItem: r['nama_item'],
      detail: r['detail'] || '',
      warna: r['warna'] || '',
      hexPerkiraan: /^#[0-9a-fA-F]{6}$/.test(r['hex_perkiraan'] || '')
        ? r['hex_perkiraan']
        : '#D8D0E5',
      undertoneTagDraft: (r['undertone_tag_draft'] || 'neutral').toLowerCase(),
      statusData: (r['status_data'] || 'tertulis di gambar').toLowerCase(),
      kataKunciShopee: r['kata_kunci_shopee'] || '',
      linkCariShopee: ensureWomenSearchLink(r['link_cari_shopee'] || '', fallbackKw),
    });
  }
  return out;
}

function parseMakeupLooksCsv(csvText: string, style: MakeupLookStyle): MakeupLookRow[] {
  const rows = parseCsvRowsWithHeaders(csvText);
  const out: MakeupLookRow[] = [];
  for (const r of rows) {
    const idLook = r['ID Look'];
    if (!idLook) continue;
    const saranIds = (r['ID Skin Tone (saran)'] || '')
      .split(',')
      .map((s) => normalizeSkinToneId(s))
      .filter((x): x is SkinToneId => x !== null);
    out.push({
      style,
      idLook,
      namaLook: r['Nama Look'] || idLook,
      sumberGambar: r['Sumber Gambar'] || '',
      vibe: r['Vibe'] || '',
      mata: r['Mata'] || '',
      alisBuluMata: r['Alis & Bulu Mata'] || '',
      pipi: r['Pipi'] || r['Pipi & Contour'] || '',
      bibir: r['Bibir'] || '',
      base: r['Base'] || '',
      aksesoriBusana: r['Aksesori / Busana'] || '',
      cocokUntuk: r['Cocok Untuk'] || '',
      saranSkinToneIds: saranIds,
      adaptasiSawoMatang: r['Adaptasi Kulit Sawo Matang (saran)'] || '',
    });
  }
  return out;
}

function parseMakeupLookProdukCsv(
  csvText: string,
  style: MakeupLookStyle
): MakeupLookProductRow[] {
  const rows = parseCsvRowsWithHeaders(csvText);
  const out: MakeupLookProductRow[] = [];
  for (const r of rows) {
    if (!r['ID Look'] || !r['Komponen']) continue;
    out.push({
      style,
      id: r['ID'] || `${style}-${out.length + 1}`,
      idLook: r['ID Look'],
      namaLook: r['Nama Look'] || '',
      komponen: r['Komponen'],
      spesifikasi: r['Spesifikasi dari Gambar'] || '',
      keywordShopee: r['Keyword Shopee'] || '',
      linkShopee:
        r['Link Shopee'] ||
        `https://shopee.co.id/search?keyword=${encodeURIComponent(r['Keyword Shopee'] || r['Spesifikasi dari Gambar'])}`,
    });
  }
  return out;
}

export async function loadColorScopeCsvDatabase(): Promise<ColorScopeCsvDatabase> {
  const urls = {
    rekomendasi: '/assets/aistudio/color_scope_rekomendasi_56816f70.csv',
    outfitWarna: '/assets/aistudio/color_scope_outfit_warna_c047dd4d.csv',
    outfitInspirasi: '/assets/aistudio/colorscope_outfit_inspirasi_a333a313.csv',
    arabianLooks: '/assets/aistudio/color_scope_arabian_looks_71b7a42d.csv',
    arabianProduk: '/assets/aistudio/color_scope_arabian_produk_c50cdff4.csv',
    chineseLooks: '/assets/aistudio/color_scope_chinese_looks_a4f716bf.csv',
    chineseProduk: '/assets/aistudio/color_scope_chinese_produk_d6cdd4e9.csv',
    koreanLooks: '/assets/aistudio/color_scope_korean_looks_1203cd66.csv',
    koreanProduk: '/assets/aistudio/color_scope_korean_produk_a3faddbe.csv',
  };

  const entries = await Promise.all(
    Object.entries(urls).map(async ([key, url]) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return [key, ''] as const;
        const text = await res.text();
        return [key, text] as const;
      } catch {
        return [key, ''] as const;
      }
    })
  );

  const map = Object.fromEntries(entries) as Record<keyof typeof urls, string>;

  return {
    loaded: true,
    shadeGuides: parseShadeGuidesCsv(map.rekomendasi),
    outfitColors: parseOutfitWarnaCsv(map.outfitWarna),
    outfitInspirations: parseOutfitInspirasiCsv(map.outfitInspirasi),
    makeupLooks: [
      ...parseMakeupLooksCsv(map.koreanLooks, 'Korean'),
      ...parseMakeupLooksCsv(map.chineseLooks, 'Chinese'),
      ...parseMakeupLooksCsv(map.arabianLooks, 'Arabian'),
    ],
    makeupLookProducts: [
      ...parseMakeupLookProdukCsv(map.koreanProduk, 'Korean'),
      ...parseMakeupLookProdukCsv(map.chineseProduk, 'Chinese'),
      ...parseMakeupLookProdukCsv(map.arabianProduk, 'Arabian'),
    ],
  };
}

// =========================================================================
// Query helpers adhering to Color Scope domain rules (LANGKAH 2A - 2D)
// =========================================================================

export interface ShadeGuideCategoryGroup {
  kategori: string;
  items: ShadeGuideRow[];
  fallbackFromTone?: SkinToneId;
  fallbackNote?: string;
}

const ORDERED_SHADE_CATEGORIES = [
  'Foundation',
  'Foundation Bermerek',
  'Blush',
  'Lipstik',
  'Eyeshadow',
] as const;

export function getMakeupShadeGuides(
  db: ColorScopeCsvDatabase,
  toneId: SkinToneId
): ShadeGuideCategoryGroup[] {
  const targetRank = SKIN_TONE_META[toneId].rank;
  const groups: ShadeGuideCategoryGroup[] = [];

  for (const kategori of ORDERED_SHADE_CATEGORIES) {
    const forCat = db.shadeGuides.filter((r) => r.kategori === kategori);
    if (forCat.length === 0) continue;

    let matching = forCat.filter((r) => r.skinToneId === toneId);
    let fallbackFromTone: SkinToneId | undefined;
    let fallbackNote: string | undefined;

    if (matching.length === 0) {
      // Find nearest SkinToneId that has entries for this category
      const availableTones = Array.from(new Set(forCat.map((r) => r.skinToneId)));
      availableTones.sort(
        (a, b) =>
          Math.abs(SKIN_TONE_META[a].rank - targetRank) -
          Math.abs(SKIN_TONE_META[b].rank - targetRank)
      );
      if (availableTones.length > 0) {
        fallbackFromTone = availableTones[0];
        matching = forCat.filter((r) => r.skinToneId === fallbackFromTone);
        fallbackNote = `Data ${kategori} khusus untuk ${SKIN_TONE_META[toneId].shortLabel} belum tersedia di database, menampilkan padanan terdekat (${SKIN_TONE_META[fallbackFromTone].shortLabel}).`;
      }
    }

    // Deduplicate by brand + product + shade, prioritize lower peringkat (1.0, 2.0, 3.0)
    const sorted = [...matching].sort((a, b) => {
      if (a.peringkat !== null && b.peringkat !== null) return a.peringkat - b.peringkat;
      if (a.peringkat !== null) return -1;
      if (b.peringkat !== null) return 1;
      return 0;
    });

    const deduped: ShadeGuideRow[] = [];
    const seen = new Set<string>();
    for (const item of sorted) {
      const key = `${item.merek.toLowerCase()}|${item.namaProduk.toLowerCase()}|${item.shade.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(item);
      if (deduped.length >= 3) break; // Max 3 per category per LANGKAH 2A
    }

    if (deduped.length > 0) {
      groups.push({
        kategori,
        items: deduped,
        fallbackFromTone,
        fallbackNote,
      });
    }
  }

  return groups;
}

export interface MergedClothingColor {
  warna: string;
  hex: string;
  keywordShopee: string;
  linkShopee: string;
  fromSkinTone: boolean;
  fromUndertone: boolean;
  isDualMatch: boolean;
  sourceLabel: string;
}

export function getRecommendedClothingColors(
  db: ColorScopeCsvDatabase,
  toneId: SkinToneId,
  undertone: Undertone,
  season?: SeasonName
): {
  primary: MergedClothingColor[];
  all: MergedClothingColor[];
} {
  const buildSearch = (name: string) =>
    `https://shopee.co.id/search?keyword=${encodeURIComponent(`baju wanita warna ${name}`)}`;

  const mergedMap = new Map<string, MergedClothingColor>();
  const normColorKey = (name: string) => name.toLowerCase().trim();

  // 1. If a season is provided, SEASON_RULES[season] is the mandatory single source of truth
  if (season) {
    const rule = SEASON_RULES[season];
    for (const sw of rule.primaryPalette) {
      const key = normColorKey(sw.name);
      if (!mergedMap.has(key)) {
        mergedMap.set(key, {
          warna: sw.name,
          hex: sw.hex,
          keywordShopee: `baju wanita warna ${sw.name}`,
          linkShopee: buildSearch(sw.name),
          fromSkinTone: true,
          fromUndertone: true,
          isDualMatch: true,
          sourceLabel: `Palet Utama ${season}`,
        });
      }
    }
    for (const sw of rule.neutrals) {
      const key = normColorKey(sw.name);
      if (!mergedMap.has(key)) {
        mergedMap.set(key, {
          warna: sw.name,
          hex: sw.hex,
          keywordShopee: `baju wanita warna ${sw.name}`,
          linkShopee: buildSearch(sw.name),
          fromSkinTone: false,
          fromUndertone: true,
          isDualMatch: false,
          sourceLabel: `Netral ${season}`,
        });
      }
    }
  }

  const skinToneRows = db.outfitColors.filter(
    (r) => r.tipePanduan === 'Per Skin Tone' && r.targetIds.includes(toneId)
  );

  const utKey = undertone.toLowerCase();
  const isDeepTone = toneId === 'dusky' || toneId === 'deep' || toneId === 'very_deep';
  const undertoneKeys = isDeepTone && utKey === 'warm' ? [utKey, 'deep_warm'] : [utKey];

  const undertoneRows = db.outfitColors.filter(
    (r) =>
      r.tipePanduan === 'Per Undertone' &&
      r.targetIds.some((t) => undertoneKeys.includes(t))
  );

  const allowColorForSeason = (warna: string, hex: string): boolean => {
    if (!season) return true;
    if (isColorAvoidedForSeason(season, warna, hex).avoided) return false;
    return evaluateColorAgainstSeason(season, hex, warna).verdict === 'Cocok';
  };

  for (const row of skinToneRows) {
    if (!allowColorForSeason(row.warna, row.hexPerkiraan)) continue;
    const key = normColorKey(row.warna);
    const existing = mergedMap.get(key);
    if (!existing) {
      mergedMap.set(key, {
        warna: row.warna,
        hex: row.hexPerkiraan,
        keywordShopee: row.keywordShopee,
        linkShopee: row.linkShopee,
        fromSkinTone: true,
        fromUndertone: false,
        isDualMatch: false,
        sourceLabel: season ? `Selaras ${season}` : 'Cocok untuk Skin Tone',
      });
    }
  }

  for (const row of undertoneRows) {
    if (!allowColorForSeason(row.warna, row.hexPerkiraan)) continue;
    const key = normColorKey(row.warna);
    const existing = mergedMap.get(key);
    if (existing) {
      existing.fromUndertone = true;
      existing.isDualMatch = true;
      if (!season) existing.sourceLabel = 'Cocok di Skin Tone & Undertone';
    } else {
      mergedMap.set(key, {
        warna: row.warna,
        hex: row.hexPerkiraan,
        keywordShopee: row.keywordShopee,
        linkShopee: row.linkShopee,
        fromSkinTone: false,
        fromUndertone: true,
        isDualMatch: false,
        sourceLabel: season ? `Selaras ${season}` : `Cocok untuk Undertone ${undertone}`,
      });
    }
  }

  const all = Array.from(mergedMap.values()).sort((a, b) => {
    if (a.isDualMatch !== b.isDualMatch) return a.isDualMatch ? -1 : 1;
    if (a.fromSkinTone !== b.fromSkinTone) return a.fromSkinTone ? -1 : 1;
    return 0;
  });

  return {
    primary: all.slice(0, 6),
    all,
  };
}

function hexDistance(hexA: string, hexB: string): number {
  const parse = (h: string) => {
    const c = h.replace('#', '').trim();
    if (!/^[0-9a-fA-F]{6}$/.test(c)) return null;
    return [
      parseInt(c.slice(0, 2), 16),
      parseInt(c.slice(2, 4), 16),
      parseInt(c.slice(4, 6), 16),
    ] as const;
  };
  const a = parse(hexA);
  const b = parse(hexB);
  if (!a || !b) return 999;
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
}

export function mapAppOccasionToCsvOccasion(occasion: OccasionId): {
  csvOccasion: CsvOutfitOccasion;
  isExactMatch: boolean;
} {
  if (
    occasion === 'Daily' ||
    occasion === 'Ngampus' ||
    occasion === 'Party' ||
    occasion === 'Wedding' ||
    occasion === 'Professional'
  ) {
    return { csvOccasion: occasion, isExactMatch: true };
  }
  if (occasion === 'Date night') {
    return { csvOccasion: 'Party', isExactMatch: false };
  }
  return { csvOccasion: 'Daily', isExactMatch: false };
}

export interface InspoItemEnriched extends OutfitInspirationItemRow {
  isInferredFromPhoto: boolean;
  matchesRecommendedPalette: boolean;
  adjustmentSuggestion?: {
    recommendedColor: string;
    recommendedHex: string;
    reason: string;
  };
}

export interface OutfitInspirationLook {
  lookId: string;
  occasion: CsvOutfitOccasion | string;
  namaLook: string;
  gaya: string;
  tingkatFormalitas: number;
  relevansiIndonesia: string;
  undertoneLookDraft: string;
  items: InspoItemEnriched[];
  score: number;
  matchedItemCount: number;
}

function adaptItemForHijab(
  namaItem: string,
  detail: string
): { namaItem: string; detail: string; adapted: boolean } {
  const combined = `${namaItem} ${detail}`;
  const isNonHijab =
    /\b(mini|pendek|short|crop|tank\s*top|tanktop|tanpa lengan|sleeveless|bralette|spaghetti|off[\s-]?shoulder|slip\s*dress|tali tipis|kemben)\b/i.test(
      combined
    );
  if (!isNonHijab) {
    return { namaItem, detail, adapted: false };
  }

  let nextName = namaItem;
  if (/mini\s*dress|slip\s*dress/i.test(nextName)) {
    nextName = nextName.replace(/mini\s*dress|slip\s*dress/gi, 'Maxi Dress Lengan Panjang');
  } else if (/rok\s*mini|mini\s*skirt/i.test(nextName)) {
    nextName = nextName.replace(/rok\s*mini|mini\s*skirt/gi, 'Rok Panjang A-Line');
  } else if (/celana\s*pendek|shorts?/i.test(nextName)) {
    nextName = nextName.replace(/celana\s*pendek|shorts?/gi, 'Celana Kulot Panjang');
  } else if (/tank\s*top|tanktop|bralette|crop\s*top|atasan tanpa lengan/i.test(nextName)) {
    nextName = 'Blouse Lengan Panjang';
  } else if (/crop/i.test(nextName)) {
    nextName = nextName.replace(/\bcrop\b/gi, 'Lengan Panjang');
  } else if (/pendek|mini|tanpa lengan|sleeveless|off[\s-]?shoulder/i.test(nextName)) {
    nextName = nextName.replace(
      /\b(pendek|mini|tanpa lengan|sleeveless|off[\s-]?shoulder)\b/gi,
      'Panjang'
    );
  }

  // Strip any leftover sleeveless/mini/short words so labels never contradict hijab styling
  nextName = nextName
    .replace(/\b(tanpa lengan|sleeveless|tali tipis|off[\s-]?shoulder|pendek|mini|short|crop)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const nextDetail = detail
    .replace(/\b(mini|pendek|short|crop|tanpa lengan|sleeveless|tali tipis|off[\s-]?shoulder)\b/gi, 'lengan panjang / tertutup')
    .replace(/(lengan panjang \/ tertutup)(\s+lengan panjang \/ tertutup)+/gi, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return { namaItem: nextName, detail: nextDetail, adapted: true };
}

export function getOutfitInspirations(
  db: ColorScopeCsvDatabase,
  csvOccasion: CsvOutfitOccasion,
  undertone: Undertone,
  recommendedColors: MergedClothingColor[],
  includeTraditional = false,
  season?: SeasonName,
  hijabMode: HijabMode = 'non_hijab'
): OutfitInspirationLook[] {
  const byLook = new Map<string, OutfitInspirationItemRow[]>();
  for (const row of db.outfitInspirations) {
    if (row.occasion !== csvOccasion) continue;
    if (!includeTraditional && row.relevansiIndonesia === 'rendah') continue;
    const list = byLook.get(row.lookId);
    if (list) list.push(row);
    else byLook.set(row.lookId, [row]);
  }

  const utLower = undertone.toLowerCase();
  const primaryPalette = recommendedColors.slice(0, 10);

  const looks: OutfitInspirationLook[] = [];
  for (const [lookId, rawItems] of byLook.entries()) {
    const itemsSorted = [...rawItems].sort((a, b) => a.urutan - b.urutan);
    const first = itemsSorted[0];
    if (!first) continue;

    let matchedItemCount = 0;
    const enrichedItems: InspoItemEnriched[] = itemsSorted.map((item, idx) => {
      const isInferredFromPhoto = item.statusData === 'terlihat di foto';

      let effectiveWarna = item.warna;
      let effectiveHex = item.hexPerkiraan;
      const hijabAdjusted =
        hijabMode === 'hijab'
          ? adaptItemForHijab(item.namaItem, item.detail)
          : { namaItem: item.namaItem, detail: item.detail, adapted: false };
      let effectiveNamaItem = hijabAdjusted.namaItem;
      const effectiveDetail = hijabAdjusted.detail;
      let effectiveLink = item.linkCariShopee;
      let wasReplacedForSeason = false;

      if (season && isColorAvoidedForSeason(season, item.warna, item.hexPerkiraan).avoided) {
        const isMain = ['atasan', 'dress', 'outer'].includes(item.kategori.toLowerCase());
        const replacement = getSeasonReplacementColor(
          season,
          item.warna,
          item.hexPerkiraan,
          isMain ? 'primary' : 'neutral',
          idx
        );
        effectiveWarna = replacement.name;
        effectiveHex = replacement.hex;
        effectiveNamaItem = item.namaItem.replace(/\b(hitam|black|putih terang)\b/gi, replacement.name);
        effectiveLink = `https://shopee.co.id/search?keyword=${encodeURIComponent(
          `${effectiveNamaItem} ${replacement.name} wanita`
        )}`;
        wasReplacedForSeason = true;
      }

      const itemColorLower = effectiveWarna.toLowerCase();
      const matchedColor = primaryPalette.find(
        (c) =>
          itemColorLower.includes(c.warna.toLowerCase()) ||
          hexDistance(effectiveHex, c.hex) <= 72
      );

      const isNeutralEssential =
        !season &&
        ['putih', 'white', 'hitam', 'black', 'nude', 'krem', 'cream', 'gading', 'ivory'].some(
          (n) => itemColorLower.includes(n)
        ) &&
        (item.kategori === 'tas' || item.kategori === 'sepatu_sandal' || item.kategori === 'aksesori');

      const matchesRecommendedPalette =
        wasReplacedForSeason || Boolean(matchedColor) || isNeutralEssential;
      if (matchesRecommendedPalette) matchedItemCount++;

      let adjustmentSuggestion: InspoItemEnriched['adjustmentSuggestion'];
      const isMainGarment = ['atasan', 'bawahan', 'dress', 'outer'].includes(
        item.kategori.toLowerCase()
      );
      if (!matchesRecommendedPalette && isMainGarment && primaryPalette.length > 0) {
        const bestAlt = primaryPalette[idx % primaryPalette.length];
        adjustmentSuggestion = {
          recommendedColor: bestAlt.warna,
          recommendedHex: bestAlt.hex,
          reason: `Saran penyesuaian: ${effectiveNamaItem} dapat diganti ke nuansa ${bestAlt.warna} agar selaras dengan palet ${season ?? 'rekomendasimu'}.`,
        };
      }

      return {
        ...item,
        namaItem: effectiveNamaItem,
        detail: effectiveDetail,
        warna: effectiveWarna,
        hexPerkiraan: effectiveHex,
        linkCariShopee: effectiveLink,
        isInferredFromPhoto,
        matchesRecommendedPalette,
        adjustmentSuggestion,
      };
    });

    const lookUt = first.undertoneLookDraft.toLowerCase();
    let score = 0;
    if (first.relevansiIndonesia === 'tinggi') score += 50;
    if (lookUt === utLower) score += 35;
    else if (lookUt === 'neutral' || lookUt === 'campuran' || utLower === 'neutral') score += 22;
    score += matchedItemCount * 10;

    looks.push({
      lookId,
      occasion: first.occasion,
      namaLook: first.namaLook,
      gaya: first.gaya,
      tingkatFormalitas: first.tingkatFormalitas,
      relevansiIndonesia: first.relevansiIndonesia,
      undertoneLookDraft: first.undertoneLookDraft,
      items: enrichedItems,
      score,
      matchedItemCount,
    });
  }

  looks.sort((a, b) => b.score - a.score);
  return looks;
}

export interface MakeupLookWithProducts extends MakeupLookRow {
  products: MakeupLookProductRow[];
  isDirectToneMatch: boolean;
  needsTanAdaptation: boolean;
  matchScore: number;
}

export function getMakeupLooksByStyle(
  db: ColorScopeCsvDatabase,
  style: MakeupLookStyle,
  toneId: SkinToneId
): MakeupLookWithProducts[] {
  const targetRank = SKIN_TONE_META[toneId].rank;
  const isMediumOrDeeper = targetRank >= SKIN_TONE_META.medium.rank;

  const looks = db.makeupLooks.filter((l) => l.style === style);

  const enriched: MakeupLookWithProducts[] = looks.map((look) => {
    const products = db.makeupLookProducts.filter(
      (p) => p.style === style && p.idLook === look.idLook
    );
    const isDirectToneMatch = look.saranSkinToneIds.includes(toneId);
    const maxSuggestedRank =
      look.saranSkinToneIds.length > 0
        ? Math.max(...look.saranSkinToneIds.map((id) => SKIN_TONE_META[id].rank))
        : 2;
    const minDistance =
      look.saranSkinToneIds.length > 0
        ? Math.min(...look.saranSkinToneIds.map((id) => Math.abs(SKIN_TONE_META[id].rank - targetRank)))
        : 3;

    const needsTanAdaptation =
      Boolean(look.adaptasiSawoMatang) && (isMediumOrDeeper || targetRank > maxSuggestedRank);

    const matchScore = (isDirectToneMatch ? 100 : 0) - minDistance * 15;

    return {
      ...look,
      products,
      isDirectToneMatch,
      needsTanAdaptation,
      matchScore,
    };
  });

  enriched.sort((a, b) => b.matchScore - a.matchScore);
  return enriched;
}

export function getBestMakeupLookRecommendation(
  db: ColorScopeCsvDatabase,
  toneId: SkinToneId,
  undertone: Undertone,
  occasion: OccasionId,
  season?: SeasonName
): MakeupLookWithProducts | null {
  if (!db.loaded || db.makeupLooks.length === 0) return null;

  const targetRank = SKIN_TONE_META[toneId].rank;
  const isMediumOrDeeper = targetRank >= SKIN_TONE_META.medium.rank;
  const seasonRule = season ? SEASON_RULES[season] : null;

  const occTokensMap: Record<OccasionId, string[]> = {
    Daily: ['sehari', 'daily', 'santai', 'kuliah', 'hangout'],
    Ngampus: ['kuliah', 'sehari', 'natural', 'hangout'],
    Professional: ['kerja', 'formal', 'clean', 'elegan', 'kuliah'],
    'Date night': ['kencan', 'date', 'dinner', 'romantis', 'malam'],
    Party: ['pesta', 'malam', 'glam', 'hangout', 'selfie'],
    Vacation: ['sehari', 'foto', 'santai', 'hangout'],
    Wedding: ['pernikahan', 'kondangan', 'bridal', 'akad', 'formal', 'lamaran'],
  };
  const occTokens = occTokensMap[occasion] ?? ['sehari'];

  const scored: MakeupLookWithProducts[] = db.makeupLooks.map((look) => {
    const isDirectToneMatch = look.saranSkinToneIds.includes(toneId);
    const maxSuggestedRank =
      look.saranSkinToneIds.length > 0
        ? Math.max(...look.saranSkinToneIds.map((id) => SKIN_TONE_META[id].rank))
        : 2;
    const minDistance =
      look.saranSkinToneIds.length > 0
        ? Math.min(
            ...look.saranSkinToneIds.map((id) =>
              Math.abs(SKIN_TONE_META[id].rank - targetRank)
            )
          )
        : 3;

    const needsTanAdaptation =
      Boolean(look.adaptasiSawoMatang) &&
      (isMediumOrDeeper || targetRank > maxSuggestedRank);

    const cocokLower = `${look.cocokUntuk} ${look.vibe}`.toLowerCase();
    const occMatchCount = occTokens.filter((t) => cocokLower.includes(t)).length;

    let styleBias = 0;
    if (seasonRule?.makeupIntensity === 'soft') {
      if (look.style === 'Korean') styleBias += 26;
      else if (look.style === 'Chinese') styleBias += 6;
      else if (look.style === 'Arabian') styleBias -= 22;
    } else if (occasion === 'Wedding' || occasion === 'Party') {
      if (look.style === 'Arabian') styleBias += 18;
      else if (look.style === 'Chinese') styleBias += 8;
    } else if (occasion === 'Daily' || occasion === 'Ngampus' || occasion === 'Professional') {
      if (look.style === 'Korean') styleBias += 18;
      else if (look.style === 'Chinese') styleBias += 10;
    } else if (occasion === 'Date night') {
      if (look.style === 'Korean' || look.style === 'Chinese') styleBias += 14;
    }

    const vibeAndLipText = `${look.vibe} ${look.mata} ${look.pipi} ${look.bibir}`.toLowerCase();
    let undertoneBonus = 0;
    if (undertone === 'Warm') {
      if (/peach|coral|bronze|emas|gold|caramel|terracotta|latte|brown/.test(vibeAndLipText)) {
        undertoneBonus += 16;
      }
    } else if (undertone === 'Cool') {
      if (/rose|pink|berry|mauve|rosy|porcelain/.test(vibeAndLipText)) {
        undertoneBonus += 16;
      }
    } else {
      if (/natural|nude|rose|peach|soft/.test(vibeAndLipText)) {
        undertoneBonus += 12;
      }
    }

    const matchScore =
      (isDirectToneMatch ? 100 : 0) -
      minDistance * 15 +
      occMatchCount * 16 +
      styleBias +
      undertoneBonus;

    return {
      ...look,
      mata: season ? adaptMakeupTextForSeason(look.mata, 'mata', season) : look.mata,
      pipi: season ? adaptMakeupTextForSeason(look.pipi, 'pipi', season) : look.pipi,
      bibir: season ? adaptMakeupTextForSeason(look.bibir, 'bibir', season) : look.bibir,
      products: [],
      isDirectToneMatch,
      needsTanAdaptation,
      matchScore,
    };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);
  return scored[0] ?? null;
}

