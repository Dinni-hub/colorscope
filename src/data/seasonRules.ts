import {
  ColorSwatchNamed,
  SeasonName,
  SkinToneId,
  Undertone,
} from '../types';

export type MakeupIntensity = 'soft' | 'medium' | 'bold';

export type ColorVerdict = 'Cocok' | 'Kurang cocok' | 'Hindari';

export interface SeasonMakeupGuidance {
  brows: string;
  eyeliner: string;
  blushLip: string;
  summary: string;
  linerHex: string;
  linerOpacity: number;
  shadowOpacity: number;
  blushOpacity: number;
  lipOpacity: number;
}

export interface SeasonRule {
  season: SeasonName;
  family: 'Spring' | 'Summer' | 'Autumn' | 'Winter';
  undertone: Undertone;
  shortLine: string;
  relatedSeasons: SeasonName[];
  primaryPalette: ColorSwatchNamed[];
  neutrals: ColorSwatchNamed[];
  avoidColors: ColorSwatchNamed[];
  avoidKeywords: string[];
  disallowPureBlack: boolean;
  disallowPureWhite: boolean;
  disallowNeon: boolean;
  metals: string;
  makeupIntensity: MakeupIntensity;
  makeupGuidance: SeasonMakeupGuidance;
}

export interface ColorAvoidanceCheck {
  avoided: boolean;
  reason: string;
}

export interface ColorSeasonEvaluation {
  verdict: ColorVerdict;
  score: number;
  reason: string;
  closestSwatch: ColorSwatchNamed;
}

// =========================================================================
// SINGLE SOURCE OF TRUTH: 12-SEASON RULES
// =========================================================================
export const SEASON_RULES: Record<SeasonName, SeasonRule> = {
  'Light Spring': {
    season: 'Light Spring',
    family: 'Spring',
    undertone: 'Warm',
    shortLine: 'Hangat, cerah, dan segar dengan nuansa pastel keemasan yang ringan.',
    relatedSeasons: ['True Spring', 'Warm Spring', 'Light Summer'],
    primaryPalette: [
      { name: 'Peach Lembut', hex: '#F7B89A' },
      { name: 'Kuning Mentega', hex: '#F6E7A6' },
      { name: 'Mint Segar', hex: '#A8E0C0' },
      { name: 'Coral Muda', hex: '#FF9F8E' },
      { name: 'Biru Langit', hex: '#8FC9E8' },
      { name: 'Krem Hangat', hex: '#E9C69F' },
      { name: 'Aprikot Pucat', hex: '#FAC898' },
      { name: 'Ivory Gading', hex: '#FDF5E6' },
    ],
    neutrals: [
      { name: 'Ivory Gading', hex: '#FDF5E6' },
      { name: 'Krem Hangat', hex: '#E9C69F' },
      { name: 'Camel Muda', hex: '#D6B089' },
      { name: 'Taupe Hangat', hex: '#B49E89' },
      { name: 'Navy Hangat Lembut', hex: '#4B5B78' },
    ],
    avoidColors: [
      { name: 'Hitam Pekat', hex: '#141414' },
      { name: 'Burgundy Gelap', hex: '#58182C' },
      { name: 'Abu Arang', hex: '#43464B' },
      { name: 'Magenta Neon', hex: '#D90166' },
    ],
    avoidKeywords: [
      'hitam',
      'black',
      'jet black',
      'onyx',
      'burgundy',
      'maroon',
      'wine',
      'charcoal',
      'abu arang',
      'magenta',
      'fuchsia',
      'neon',
      'dark brown',
      'espresso',
      'putih optik',
      'pure white',
    ],
    disallowPureBlack: true,
    disallowPureWhite: true,
    disallowNeon: true,
    metals: 'Emas Muda, Champagne Gold, Rose Gold Hangat',
    makeupIntensity: 'soft',
    makeupGuidance: {
      brows: 'cokelat muda hangat yang rapi dan ringan',
      eyeliner: 'cokelat hangat tipis di garis bulu mata',
      blushLip: 'peach muda, coral lembut, atau aprikot segar',
      summary: 'Intensitas makeup lembut & cerah ringan (hindari garis hitam tajam atau smokey pekat).',
      linerHex: '#6E5142',
      linerOpacity: 0.28,
      shadowOpacity: 0.14,
      blushOpacity: 0.16,
      lipOpacity: 0.32,
    },
  },
  'True Spring': {
    season: 'True Spring',
    family: 'Spring',
    undertone: 'Warm',
    shortLine: 'Hangat dan jernih dengan rona coral, peach, dan emas yang hidup.',
    relatedSeasons: ['Light Spring', 'Warm Spring', 'True Autumn'],
    primaryPalette: [
      { name: 'Coral Cerah', hex: '#F2745A' },
      { name: 'Emas Matahari', hex: '#F7C95E' },
      { name: 'Hijau Daun', hex: '#67C48B' },
      { name: 'Salmon Hangat', hex: '#FF8E6E' },
      { name: 'Turquoise Jernih', hex: '#4AB3C2' },
      { name: 'Karamel Muda', hex: '#D89A6C' },
      { name: 'Persik Segar', hex: '#FFA77B' },
      { name: 'Krem Susu', hex: '#FAF0DC' },
    ],
    neutrals: [
      { name: 'Krem Susu', hex: '#FAF0DC' },
      { name: 'Karamel Muda', hex: '#D89A6C' },
      { name: 'Warm Beige', hex: '#E3C9A5' },
      { name: 'Cokelat Susu Hangat', hex: '#A57551' },
      { name: 'Marine Navy', hex: '#2F486E' },
    ],
    avoidColors: [
      { name: 'Hitam Pekat', hex: '#121212' },
      { name: 'Abu Dingin', hex: '#8C929C' },
      { name: 'Plum Tua', hex: '#4B1E47' },
      { name: 'Putih Optik', hex: '#FFFFFF' },
    ],
    avoidKeywords: [
      'hitam',
      'black',
      'jet black',
      'abu dingin',
      'cool grey',
      'silver',
      'plum',
      'fuchsia',
      'magenta',
      'putih optik',
      'pure white',
      'putih salju',
      'icy blue',
      'lavender',
      'mauve',
    ],
    disallowPureBlack: true,
    disallowPureWhite: true,
    disallowNeon: true,
    metals: 'Emas Kuning Mengkilap, Rose Gold',
    makeupIntensity: 'medium',
    makeupGuidance: {
      brows: 'cokelat hangat medium yang natural dan terdefinisi',
      eyeliner: 'cokelat espresso hangat atau bronze lembut',
      blushLip: 'coral segar, peach hangat, atau warm rose cerah',
      summary: 'Intensitas makeup sedang-cerah dengan rona hangat jernih.',
      linerHex: '#593A2B',
      linerOpacity: 0.34,
      shadowOpacity: 0.16,
      blushOpacity: 0.18,
      lipOpacity: 0.36,
    },
  },
  'Warm Spring': {
    season: 'Warm Spring',
    family: 'Spring',
    undertone: 'Warm',
    shortLine: 'Hangat berbinar dengan warna aprikot, golden amber, dan coral cerah.',
    relatedSeasons: ['True Spring', 'Light Spring', 'True Autumn'],
    primaryPalette: [
      { name: 'Aprikot Hangat', hex: '#E8845F' },
      { name: 'Golden Amber', hex: '#F3B44B' },
      { name: 'Hijau Apel', hex: '#7BBF6A' },
      { name: 'Terracotta Cerah', hex: '#E6674C' },
      { name: 'Teal Hangat', hex: '#3AA69B' },
      { name: 'Cokelat Madu', hex: '#C98B56' },
      { name: 'Oranye Mandarin', hex: '#F07D42' },
      { name: 'Krem Gading', hex: '#F7EBD3' },
    ],
    neutrals: [
      { name: 'Krem Gading', hex: '#F7EBD3' },
      { name: 'Sand Hangat', hex: '#D9C3A0' },
      { name: 'Cokelat Madu', hex: '#C98B56' },
      { name: 'Golden Tan', hex: '#D4A056' },
      { name: 'Cokelat Karamel', hex: '#9A633C' },
    ],
    avoidColors: [
      { name: 'Biru Es', hex: '#D4E9F7' },
      { name: 'Fuchsia Dingin', hex: '#C71585' },
      { name: 'Abu Baja', hex: '#708090' },
      { name: 'Hitam Pekat', hex: '#141414' },
    ],
    avoidKeywords: [
      'hitam',
      'black',
      'biru es',
      'icy blue',
      'fuchsia',
      'magenta',
      'abu baja',
      'cool grey',
      'silver',
      'lavender',
      'putih optik',
      'pure white',
      'plum',
    ],
    disallowPureBlack: true,
    disallowPureWhite: true,
    disallowNeon: true,
    metals: 'Emas Kuning, Brass, Copper Halus',
    makeupIntensity: 'medium',
    makeupGuidance: {
      brows: 'cokelat hangat keemasan yang terdefinisi lembut',
      eyeliner: 'cokelat tua hangat atau bronze',
      blushLip: 'peach keemasan, coral hangat, atau terracotta cerah',
      summary: 'Intensitas makeup sedang dengan nuansa hangat keemasan.',
      linerHex: '#563928',
      linerOpacity: 0.34,
      shadowOpacity: 0.16,
      blushOpacity: 0.18,
      lipOpacity: 0.36,
    },
  },
  'Light Summer': {
    season: 'Light Summer',
    family: 'Summer',
    undertone: 'Cool',
    shortLine: 'Sejuk dan lembut dalam spektrum pastel rose, lavender, dan biru kabut.',
    relatedSeasons: ['True Summer', 'Soft Summer', 'Light Spring'],
    primaryPalette: [
      { name: 'Rose Pastel', hex: '#E7A1B5' },
      { name: 'Lavender Kabut', hex: '#C8B8DE' },
      { name: 'Biru Powder', hex: '#B9CCE3' },
      { name: 'Pink Kelopak', hex: '#F0B6C2' },
      { name: 'Aqua Lembut', hex: '#95C4C9' },
      { name: 'Abu Perak', hex: '#D6D4DE' },
      { name: 'Periwinkle', hex: '#A5B2DE' },
      { name: 'Putih Lembut', hex: '#F8F7FB' },
    ],
    neutrals: [
      { name: 'Putih Lembut', hex: '#F8F7FB' },
      { name: 'Abu Perak', hex: '#D6D4DE' },
      { name: 'Dove Grey', hex: '#B9BDC7' },
      { name: 'Taupe Sejuk', hex: '#A89CA5' },
      { name: 'Slate Blue Lembut', hex: '#687C99' },
    ],
    avoidColors: [
      { name: 'Oranye Bata', hex: '#C6532D' },
      { name: 'Mustard', hex: '#C9962E' },
      { name: 'Hitam Pekat', hex: '#111111' },
      { name: 'Cokelat Tua', hex: '#4A2C1D' },
    ],
    avoidKeywords: [
      'hitam',
      'black',
      'jet black',
      'oranye',
      'orange',
      'terracotta',
      'terakota',
      'mustard',
      'kunyit',
      'cokelat tua',
      'dark brown',
      'rust',
      'karat',
      'olive',
      'camel',
      'neon',
      'gold',
      'emas',
    ],
    disallowPureBlack: true,
    disallowPureWhite: false,
    disallowNeon: true,
    metals: 'Perak, Emas Putih, Platinum',
    makeupIntensity: 'soft',
    makeupGuidance: {
      brows: 'abu-cokelat lembut (ash brown/taupe) tanpa sudut tajam',
      eyeliner: 'abu taupe atau cokelat sejuk tipis di garis bulu mata',
      blushLip: 'rose pastel, baby pink sejuk, atau soft berry tipis',
      summary: 'Intensitas makeup lembut & ringan dengan rona sejuk pastel (hindari hitam pekat dan oranye hangat).',
      linerHex: '#5C545E',
      linerOpacity: 0.26,
      shadowOpacity: 0.13,
      blushOpacity: 0.15,
      lipOpacity: 0.3,
    },
  },
  'True Summer': {
    season: 'True Summer',
    family: 'Summer',
    undertone: 'Cool',
    shortLine: 'Sejuk dan halus dengan rona rose, raspberry lembut, dan biru dingin.',
    relatedSeasons: ['Light Summer', 'Soft Summer', 'True Winter'],
    primaryPalette: [
      { name: 'Rose Berry', hex: '#C7607F' },
      { name: 'Biru Denim', hex: '#8FA5BF' },
      { name: 'Mauve Sejuk', hex: '#9E88B8' },
      { name: 'Dusty Pink', hex: '#E08CA0' },
      { name: 'Slate Teal', hex: '#6B999E' },
      { name: 'Abu Mutiara', hex: '#B7BAC7' },
      { name: 'Plum Lembut', hex: '#8F5878' },
      { name: 'Putih Kapas', hex: '#F4F6FA' },
    ],
    neutrals: [
      { name: 'Putih Kapas', hex: '#F4F6FA' },
      { name: 'Abu Mutiara', hex: '#B7BAC7' },
      { name: 'Slate Grey', hex: '#6E7585' },
      { name: 'Soft Navy', hex: '#3B4D6B' },
      { name: 'Cool Taupe', hex: '#8E848E' },
    ],
    avoidColors: [
      { name: 'Kuning Kunyit', hex: '#D49B27' },
      { name: 'Oranye Terang', hex: '#E8612D' },
      { name: 'Cokelat Karamel', hex: '#A86532' },
      { name: 'Hitam Pekat', hex: '#141414' },
    ],
    avoidKeywords: [
      'hitam',
      'black',
      'jet black',
      'kunyit',
      'mustard',
      'oranye',
      'orange',
      'terracotta',
      'terakota',
      'karamel',
      'caramel',
      'camel',
      'rust',
      'olive',
      'lumut',
      'neon',
      'gold',
    ],
    disallowPureBlack: true,
    disallowPureWhite: false,
    disallowNeon: true,
    metals: 'Perak, Emas Putih, Pewter Lembut',
    makeupIntensity: 'medium',
    makeupGuidance: {
      brows: 'ash brown atau abu-cokelat dingin yang rapi',
      eyeliner: 'charcoal lembut, plum gelap, atau cokelat dingin',
      blushLip: 'cool rose, raspberry lembut, atau mauve berry',
      summary: 'Intensitas makeup sedang-halus dengan nuansa sejuk tanpa rona oranye/kuning hangat.',
      linerHex: '#4C4654',
      linerOpacity: 0.32,
      shadowOpacity: 0.16,
      blushOpacity: 0.17,
      lipOpacity: 0.35,
    },
  },
  'Soft Summer': {
    season: 'Soft Summer',
    family: 'Summer',
    undertone: 'Neutral',
    shortLine: 'Netral-sejuk yang lembut, muted, dan kontras rendah dengan dusty rose, mauve, dan taupe.',
    relatedSeasons: ['True Summer', 'Light Summer', 'Soft Autumn'],
    primaryPalette: [
      { name: 'Dusty Rose', hex: '#A9667C' },
      { name: 'Mauve Pucat', hex: '#B58C9A' },
      { name: 'Biru Kabut', hex: '#7F8C99' },
      { name: 'Blush Muted', hex: '#C293A3' },
      { name: 'Sage Sejuk', hex: '#7E9E99' },
      { name: 'Taupe Mawar', hex: '#A8949B' },
      { name: 'Lavender Abu', hex: '#9B8AA6' },
      { name: 'Off-White Lembut', hex: '#F3EFF4' },
    ],
    neutrals: [
      { name: 'Off-White Lembut', hex: '#F3EFF4' },
      { name: 'Abu Mutiara', hex: '#B5B8C2' },
      { name: 'Taupe Mawar', hex: '#A8949B' },
      { name: 'Soft Charcoal', hex: '#4E525B' },
      { name: 'Muted Navy', hex: '#3F4D63' },
    ],
    avoidColors: [
      { name: 'Hitam Pekat', hex: '#141414' },
      { name: 'Putih Optik', hex: '#FFFFFF' },
      { name: 'Kuning Neon', hex: '#ECE634' },
      { name: 'Oranye Cerah', hex: '#F26322' },
    ],
    avoidKeywords: [
      'hitam',
      'black',
      'jet black',
      'onyx',
      'putih optik',
      'pure white',
      'putih bersih',
      'putih salju',
      'putih terang',
      'neon',
      'oranye',
      'orange',
      'terracotta',
      'terakota',
      'mustard',
      'kunyit',
      'rust',
      'karat',
      'merah cabai',
      'cherry red',
      'olive khaki',
      'cognac',
      'camel',
      'gold',
      'emas',
      'fuchsia',
      'magenta',
      'cobalt',
      'royal blue',
      'kuning cerah',
    ],
    disallowPureBlack: true,
    disallowPureWhite: true,
    disallowNeon: true,
    metals: 'Brushed Silver, Rose Gold Lembut, Pewter',
    makeupIntensity: 'soft',
    makeupGuidance: {
      brows: 'cokelat abu (ash brown) atau taupe lembut dengan gradasi natural, bukan hitam tegas',
      eyeliner: 'cokelat abu muted, charcoal lembut, atau taupe tipis yang dibaur halus',
      blushLip: 'dusty rose, mauve lembut, atau rose muted berkontras rendah',
      summary: 'Intensitas makeup lembut & muted (kontras rendah): gunakan cokelat/abu muted, mauve, dan rose; hindari alis hitam tegas dan eyeliner hitam tajam.',
      linerHex: '#595058',
      linerOpacity: 0.25,
      shadowOpacity: 0.13,
      blushOpacity: 0.15,
      lipOpacity: 0.3,
    },
  },
  'Soft Autumn': {
    season: 'Soft Autumn',
    family: 'Autumn',
    undertone: 'Neutral',
    shortLine: 'Netral-hangat yang membumi dengan salmon muted, camel lembut, dan olive pucat.',
    relatedSeasons: ['True Autumn', 'Soft Summer', 'Deep Autumn'],
    primaryPalette: [
      { name: 'Salmon Muted', hex: '#C98F78' },
      { name: 'Camel Lembut', hex: '#C19A6B' },
      { name: 'Olive Pucat', hex: '#8E8567' },
      { name: 'Rosewood', hex: '#B98068' },
      { name: 'Sage Hangat', hex: '#7D917A' },
      { name: 'Sandstone', hex: '#C9A48A' },
      { name: 'Mocha Lembut', hex: '#9C7864' },
      { name: 'Krem Oatmeal', hex: '#EFE5D5' },
    ],
    neutrals: [
      { name: 'Krem Oatmeal', hex: '#EFE5D5' },
      { name: 'Sandstone', hex: '#C9A48A' },
      { name: 'Taupe Hangat', hex: '#A58B7A' },
      { name: 'Mocha Lembut', hex: '#9C7864' },
      { name: 'Cokelat Sogan Lembut', hex: '#6F5746' },
    ],
    avoidColors: [
      { name: 'Biru Elektrik', hex: '#1C57E8' },
      { name: 'Magenta Neon', hex: '#E11584' },
      { name: 'Putih Optik', hex: '#FFFFFF' },
      { name: 'Hitam Pekat', hex: '#121212' },
    ],
    avoidKeywords: [
      'hitam',
      'black',
      'jet black',
      'putih optik',
      'pure white',
      'putih terang',
      'biru elektrik',
      'cobalt',
      'royal blue',
      'magenta',
      'fuchsia',
      'neon',
      'icy blue',
      'biru es',
      'silver',
      'perak',
    ],
    disallowPureBlack: true,
    disallowPureWhite: true,
    disallowNeon: true,
    metals: 'Antique Gold, Champagne Gold, Rose Gold Redup',
    makeupIntensity: 'soft',
    makeupGuidance: {
      brows: 'cokelat hangat lembut (soft warm brown) yang dibaur natural',
      eyeliner: 'cokelat mocha atau taupe hangat yang dibaur halus',
      blushLip: 'muted peach, rosewood, terracotta lembut, atau nude karamel',
      summary: 'Intensitas makeup lembut & membumi (hindari hitam pekat, neon, dan pink dingin).',
      linerHex: '#5E493E',
      linerOpacity: 0.26,
      shadowOpacity: 0.14,
      blushOpacity: 0.16,
      lipOpacity: 0.31,
    },
  },
  'True Autumn': {
    season: 'True Autumn',
    family: 'Autumn',
    undertone: 'Warm',
    shortLine: 'Hangat dan kaya warna bumi seperti terakota, mustard hangat, dan cokelat kayu manis.',
    relatedSeasons: ['Soft Autumn', 'Deep Autumn', 'Warm Spring'],
    primaryPalette: [
      { name: 'Terakota', hex: '#A9473A' },
      { name: 'Mustard Hangat', hex: '#C9962E' },
      { name: 'Olive Tua', hex: '#7D7A3C' },
      { name: 'Labu Hangat', hex: '#D66D45' },
      { name: 'Kayu Manis', hex: '#9A5B34' },
      { name: 'Camel Kaya', hex: '#BA8759' },
      { name: 'Hijau Moss', hex: '#556B45' },
      { name: 'Krem Hangat', hex: '#F2E5CE' },
    ],
    neutrals: [
      { name: 'Krem Hangat', hex: '#F2E5CE' },
      { name: 'Camel Kaya', hex: '#BA8759' },
      { name: 'Olive Khaki', hex: '#7D7A3C' },
      { name: 'Cognac Brown', hex: '#9A5B34' },
      { name: 'Cokelat Espresso Hangat', hex: '#5D3A26' },
    ],
    avoidColors: [
      { name: 'Pink Pastel', hex: '#F7C6D7' },
      { name: 'Biru Es', hex: '#CBE3F5' },
      { name: 'Fuchsia Dingin', hex: '#C92478' },
      { name: 'Hitam Pekat', hex: '#141414' },
    ],
    avoidKeywords: [
      'hitam',
      'black',
      'putih optik',
      'pure white',
      'pink pastel',
      'baby pink',
      'biru es',
      'icy blue',
      'powder blue',
      'fuchsia',
      'magenta',
      'lavender',
      'abu perak',
      'silver',
      'neon',
    ],
    disallowPureBlack: true,
    disallowPureWhite: true,
    disallowNeon: true,
    metals: 'Emas Kuning Hangat, Bronze, Copper',
    makeupIntensity: 'medium',
    makeupGuidance: {
      brows: 'cokelat hangat medium hingga gelap yang rapi',
      eyeliner: 'cokelat tua hangat, bronze, atau olive tua',
      blushLip: 'terakota, brick hangat, bronze peach, atau cinnamon',
      summary: 'Intensitas makeup sedang-hangat bernuansa warna bumi.',
      linerHex: '#523424',
      linerOpacity: 0.34,
      shadowOpacity: 0.17,
      blushOpacity: 0.18,
      lipOpacity: 0.37,
    },
  },
  'Deep Autumn': {
    season: 'Deep Autumn',
    family: 'Autumn',
    undertone: 'Warm',
    shortLine: 'Hangat, dalam, dan intens dengan cokelat espresso, bata dalam, serta hijau hutan.',
    relatedSeasons: ['True Autumn', 'Soft Autumn', 'Deep Winter'],
    primaryPalette: [
      { name: 'Cokelat Espresso', hex: '#7B3B2A' },
      { name: 'Bata Dalam', hex: '#9A4A3C' },
      { name: 'Hijau Hutan', hex: '#2F4A3A' },
      { name: 'Karat Hangat', hex: '#B55B3B' },
      { name: 'Cokelat Kopi', hex: '#A8714F' },
      { name: 'Taupe Tua', hex: '#6B513B' },
      { name: 'Emas Antik', hex: '#B3883E' },
      { name: 'Krem Gading', hex: '#ECE0CE' },
    ],
    neutrals: [
      { name: 'Krem Gading', hex: '#ECE0CE' },
      { name: 'Taupe Tua', hex: '#6B513B' },
      { name: 'Cokelat Kopi', hex: '#A8714F' },
      { name: 'Cokelat Espresso', hex: '#4A2C20' },
      { name: 'Hijau Hutan Gelap', hex: '#2F4A3A' },
    ],
    avoidColors: [
      { name: 'Lavender Pucat', hex: '#DCD0EE' },
      { name: 'Baby Blue', hex: '#B2D7F0' },
      { name: 'Pink Permen', hex: '#F8A8C8' },
      { name: 'Putih Optik', hex: '#FFFFFF' },
    ],
    avoidKeywords: [
      'lavender',
      'baby blue',
      'powder blue',
      'pink pastel',
      'pink permen',
      'abu muda dingin',
      'icy blue',
      'putih optik',
      'pure white',
      'silver',
      'neon',
      'pastel',
    ],
    disallowPureBlack: false,
    disallowPureWhite: true,
    disallowNeon: true,
    metals: 'Emas Tua, Bronze, Rose Gold Hangat',
    makeupIntensity: 'bold',
    makeupGuidance: {
      brows: 'cokelat gelap tegas dan terdefinisi rapi',
      eyeliner: 'cokelat espresso tua atau dark bronze tegas',
      blushLip: 'bata dalam, spiced berry hangat, terracotta deep, atau cokelat kemerahan',
      summary: 'Intensitas makeup tegas & dalam dengan rona hangat kaya.',
      linerHex: '#3B231A',
      linerOpacity: 0.4,
      shadowOpacity: 0.2,
      blushOpacity: 0.19,
      lipOpacity: 0.4,
    },
  },
  'True Winter': {
    season: 'True Winter',
    family: 'Winter',
    undertone: 'Cool',
    shortLine: 'Sejuk dan kontras tinggi dengan merah ruby, biru royal, dan hitam-putih tegas.',
    relatedSeasons: ['Bright Winter', 'Deep Winter', 'True Summer'],
    primaryPalette: [
      { name: 'Merah Ruby', hex: '#B01E3C' },
      { name: 'Biru Royal', hex: '#2043B8' },
      { name: 'Plum Cerah', hex: '#8B266D' },
      { name: 'Merah Cherry', hex: '#DB0121' },
      { name: 'Navy Tegas', hex: '#1F2A44' },
      { name: 'Putih Salju', hex: '#E8ECF4' },
      { name: 'Emerald Dingin', hex: '#0E7C61' },
      { name: 'Hitam Tegas', hex: '#18181E' },
    ],
    neutrals: [
      { name: 'Hitam Tegas', hex: '#18181E' },
      { name: 'Navy Tegas', hex: '#1F2A44' },
      { name: 'Putih Salju', hex: '#F3F5FA' },
      { name: 'Charcoal Dingin', hex: '#3E4452' },
      { name: 'Perak Dingin', hex: '#C6CBD6' },
    ],
    avoidColors: [
      { name: 'Oranye Labu', hex: '#D4682E' },
      { name: 'Krem Kuning', hex: '#EAD7B0' },
      { name: 'Olive Hangat', hex: '#75703A' },
      { name: 'Cokelat Karamel', hex: '#B0703B' },
    ],
    avoidKeywords: [
      'oranye',
      'orange',
      'terracotta',
      'terakota',
      'mustard',
      'kunyit',
      'krem kuning',
      'camel',
      'olive',
      'karamel',
      'caramel',
      'rust',
      'peach',
      'aprikot',
      'beige',
      'gold',
      'emas',
      'cognac',
      'salmon',
    ],
    disallowPureBlack: false,
    disallowPureWhite: false,
    disallowNeon: false,
    metals: 'Perak Mengkilap, Platinum, Emas Putih',
    makeupIntensity: 'bold',
    makeupGuidance: {
      brows: 'hitam lembut atau charcoal gelap yang tegas dan rapi',
      eyeliner: 'hitam tegas atau deep navy dengan garis bersih',
      blushLip: 'merah ruby, berry sejuk, plum cerah, atau cool rose tegas',
      summary: 'Intensitas makeup tegas & kontras tinggi dengan rona sejuk jernih.',
      linerHex: '#1D1D24',
      linerOpacity: 0.42,
      shadowOpacity: 0.19,
      blushOpacity: 0.18,
      lipOpacity: 0.4,
    },
  },
  'Deep Winter': {
    season: 'Deep Winter',
    family: 'Winter',
    undertone: 'Cool',
    shortLine: 'Sejuk, tegas, dan dramatis dengan plum tua, burgundy dingin, serta biru malam.',
    relatedSeasons: ['True Winter', 'Bright Winter', 'Deep Autumn'],
    primaryPalette: [
      { name: 'Plum Tua', hex: '#6E2347' },
      { name: 'Biru Malam', hex: '#1B2340' },
      { name: 'Burgundy Dingin', hex: '#8A2B52' },
      { name: 'Wine Gelap', hex: '#471B36' },
      { name: 'Hitam Onyx', hex: '#15151A' },
      { name: 'Perak Es', hex: '#C9B3C7' },
      { name: 'Pine Gelap', hex: '#184A45' },
      { name: 'Putih Bersih', hex: '#F3F5FA' },
    ],
    neutrals: [
      { name: 'Hitam Onyx', hex: '#15151A' },
      { name: 'Biru Malam', hex: '#1B2340' },
      { name: 'Putih Bersih', hex: '#F3F5FA' },
      { name: 'Charcoal Gelap', hex: '#343844' },
      { name: 'Perak Es', hex: '#C9B3C7' },
    ],
    avoidColors: [
      { name: 'Peach Muda', hex: '#F8C4A4' },
      { name: 'Kuning Mustard', hex: '#C6922C' },
      { name: 'Cokelat Muda', hex: '#C49A74' },
      { name: 'Coral Pucat', hex: '#F2947E' },
    ],
    avoidKeywords: [
      'peach',
      'aprikot',
      'mustard',
      'kunyit',
      'camel',
      'oranye',
      'orange',
      'coral',
      'salmon',
      'beige',
      'krem kuning',
      'olive',
      'terracotta',
      'gold',
      'butter yellow',
    ],
    disallowPureBlack: false,
    disallowPureWhite: false,
    disallowNeon: true,
    metals: 'Platinum, Perak Gelap, Emas Putih',
    makeupIntensity: 'bold',
    makeupGuidance: {
      brows: 'hitam arang atau dark ash yang terdefinisi tajam',
      eyeliner: 'hitam onyx atau plum sangat gelap yang tegas',
      blushLip: 'burgundy dingin, plum tua, berry dalam, atau wine',
      summary: 'Intensitas makeup tegas & dalam dengan kontras sejuk dramatis.',
      linerHex: '#1A1822',
      linerOpacity: 0.44,
      shadowOpacity: 0.2,
      blushOpacity: 0.19,
      lipOpacity: 0.42,
    },
  },
  'Bright Winter': {
    season: 'Bright Winter',
    family: 'Winter',
    undertone: 'Cool',
    shortLine: 'Sejuk dan sangat kontras dengan cherry red, pink cerah, dan biru cobalt.',
    relatedSeasons: ['True Winter', 'Deep Winter', 'True Spring'],
    primaryPalette: [
      { name: 'Cherry Red', hex: '#D42A5B' },
      { name: 'Cobalt Cerah', hex: '#2552E0' },
      { name: 'Turquoise Tegas', hex: '#00A19D' },
      { name: 'Fuchsia Jernih', hex: '#EC407A' },
      { name: 'Hitam Kontras', hex: '#15151A' },
      { name: 'Putih Optik', hex: '#F2F5FA' },
      { name: 'Ungu Violet', hex: '#7B2CBF' },
      { name: 'Lemon Es', hex: '#F4F176' },
    ],
    neutrals: [
      { name: 'Hitam Kontras', hex: '#15151A' },
      { name: 'Putih Optik', hex: '#F2F5FA' },
      { name: 'Navy Gelap', hex: '#1D2948' },
      { name: 'Perak Chrome', hex: '#BFC4CE' },
      { name: 'Charcoal Jernih', hex: '#3B404E' },
    ],
    avoidColors: [
      { name: 'Camel Redup', hex: '#B8956E' },
      { name: 'Olive Kusam', hex: '#73704E' },
      { name: 'Cokelat Susu', hex: '#9E7B64' },
      { name: 'Beige Pucat', hex: '#D9CBB9' },
    ],
    avoidKeywords: [
      'camel',
      'olive',
      'cokelat susu',
      'beige',
      'taupe',
      'sand',
      'oatmeal',
      'mustard',
      'terracotta',
      'rust',
      'sogan',
      'dusty salmon',
      'mocha',
    ],
    disallowPureBlack: false,
    disallowPureWhite: false,
    disallowNeon: false,
    metals: 'Perak Chrome, Platinum, Emas Putih',
    makeupIntensity: 'bold',
    makeupGuidance: {
      brows: 'hitam charcoal tegas yang bersih dan simetris',
      eyeliner: 'hitam tajam atau cobalt gelap dengan garis rapi',
      blushLip: 'cherry red, fuchsia jernih, cool pink cerah, atau berry vivid',
      summary: 'Intensitas makeup tegas & jernih dengan kontras tinggi.',
      linerHex: '#181820',
      linerOpacity: 0.44,
      shadowOpacity: 0.19,
      blushOpacity: 0.19,
      lipOpacity: 0.42,
    },
  },
};

// =========================================================================
// COLOR SCIENCE HELPERS (CIE Lab + HSL)
// =========================================================================

export function parseHexRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = (hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l: l * 100 };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  h = Math.round(h * 60);
  if (h < 0) h += 360;
  return { h, s, l: l * 100 };
}

export function rgbToLabColor(r: number, g: number, b: number): { l: number; a: number; b: number } {
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const rl = lin(r);
  const gl = lin(g);
  const bl = lin(b);
  const x = (rl * 0.4124 + gl * 0.3576 + bl * 0.1805) / 0.95047;
  const y = (rl * 0.2126 + gl * 0.7152 + bl * 0.0722) / 1.0;
  const z = (rl * 0.0193 + gl * 0.1192 + bl * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return {
    l: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

export function hexDeltaE(hexA: string, hexB: string): number {
  const a = parseHexRgb(hexA);
  const b = parseHexRgb(hexB);
  if (!a || !b) return 999;
  const la = rgbToLabColor(a.r, a.g, a.b);
  const lb = rgbToLabColor(b.r, b.g, b.b);
  return Math.sqrt(
    (la.l - lb.l) ** 2 + (la.a - lb.a) ** 2 + (la.b - lb.b) ** 2
  );
}

export function getSeasonAllowedPalette(season: SeasonName): ColorSwatchNamed[] {
  const rule = SEASON_RULES[season];
  const seen = new Set<string>();
  const combined: ColorSwatchNamed[] = [];
  for (const sw of [...rule.primaryPalette, ...rule.neutrals]) {
    const k = sw.hex.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    combined.push(sw);
  }
  return combined;
}

function isSoftWhiteName(nameLower: string): boolean {
  return (
    nameLower.includes('off-white') ||
    nameLower.includes('off white') ||
    nameLower.includes('ivory') ||
    nameLower.includes('gading') ||
    nameLower.includes('cream') ||
    nameLower.includes('krem') ||
    nameLower.includes('oatmeal') ||
    nameLower.includes('cloud') ||
    nameLower.includes('egret') ||
    nameLower.includes('kapas') ||
    nameLower.includes('putih lembut') ||
    nameLower.includes('putih tulang') ||
    nameLower.includes('broken white')
  );
}

function matchesKeywordToken(haystackLower: string, keyword: string): boolean {
  const kw = keyword.toLowerCase().trim();
  if (!kw) return false;
  // Avoid false positives like "off-white" matching "white"
  if ((kw === 'putih' || kw === 'white') && isSoftWhiteName(haystackLower)) {
    return false;
  }
  if (kw.includes(' ')) {
    return haystackLower.includes(kw);
  }
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z])${escaped}($|[^a-z])`, 'i').test(haystackLower);
}

export function isColorAvoidedForSeason(
  season: SeasonName,
  colorName: string,
  colorHex: string
): ColorAvoidanceCheck {
  const rule = SEASON_RULES[season];
  const nameLower = (colorName || '').toLowerCase().trim();
  const rgb = parseHexRgb(colorHex);
  const hsl = rgb ? rgbToHsl(rgb.r, rgb.g, rgb.b) : null;

  const allowedSwatches = getSeasonAllowedPalette(season);
  const exactAllowedMatch = allowedSwatches.some(
    (sw) =>
      sw.hex.toLowerCase() === (colorHex || '').toLowerCase() ||
      (nameLower && sw.name.toLowerCase() === nameLower)
  );
  if (exactAllowedMatch) {
    return { avoided: false, reason: '' };
  }

  // 1. Pure black check
  if (rule.disallowPureBlack) {
    const isBlackName =
      matchesKeywordToken(nameLower, 'hitam') ||
      matchesKeywordToken(nameLower, 'black') ||
      matchesKeywordToken(nameLower, 'jet black') ||
      matchesKeywordToken(nameLower, 'onyx');
    const isPureBlackHex = hsl !== null && hsl.l <= 16 && hsl.s <= 0.25;
    if (isBlackName || isPureBlackHex) {
      return {
        avoided: true,
        reason: `Hitam pekat terlalu kontras untuk ${season}; ganti dengan netral dalam palet seperti ${rule.neutrals[rule.neutrals.length - 1]?.name || 'Soft Charcoal'}.`,
      };
    }
  }

  // 2. Pure optical white check
  if (rule.disallowPureWhite) {
    const isOpticalWhiteName =
      (nameLower === 'putih' ||
        nameLower === 'white' ||
        nameLower.includes('putih optik') ||
        nameLower.includes('pure white') ||
        nameLower.includes('putih terang') ||
        nameLower.includes('putih bersih') ||
        nameLower.includes('putih salju')) &&
      !isSoftWhiteName(nameLower);
    const isOpticalWhiteHex = hsl !== null && hsl.l >= 97.5 && hsl.s <= 0.08 && !isSoftWhiteName(nameLower);
    if (isOpticalWhiteName || isOpticalWhiteHex) {
      return {
        avoided: true,
        reason: `Putih optik terlalu terang untuk ${season}; pilih ${rule.neutrals[0]?.name || 'Off-White Lembut'} agar lebih harmonis.`,
      };
    }
  }

  // 3. Neon / harsh hyper-saturated color check
  if (rule.disallowNeon) {
    const isNeonName = nameLower.includes('neon') || nameLower.includes('stabilo');
    const isNeonHex =
      hsl !== null &&
      hsl.s >= 0.84 &&
      hsl.l >= 38 &&
      hsl.l <= 82 &&
      !allowedSwatches.some((sw) => hexDeltaE(colorHex, sw.hex) <= 18);
    if (isNeonName || isNeonHex) {
      return {
        avoided: true,
        reason: `Warna terlalu terang/neon untuk karakter ${season} yang lebih terkendali.`,
      };
    }
  }

  // 4. Explicit avoidKeywords check
  for (const kw of rule.avoidKeywords) {
    if (matchesKeywordToken(nameLower, kw)) {
      return {
        avoided: true,
        reason: `Nuansa "${colorName}" termasuk warna yang sebaiknya dihindari untuk ${season}.`,
      };
    }
  }

  // 5. Perceptual Lab proximity to avoidColors (unless very close to an allowed palette swatch)
  if (rgb) {
    const minAllowedDist = Math.min(
      ...allowedSwatches.map((sw) => hexDeltaE(colorHex, sw.hex))
    );
    for (const av of rule.avoidColors) {
      const distAvoid = hexDeltaE(colorHex, av.hex);
      if (distAvoid <= 18 && distAvoid < minAllowedDist) {
        return {
          avoided: true,
          reason: `Warna ini sangat dekat dengan ${av.name} yang masuk daftar hindari untuk ${season}.`,
        };
      }
    }
  }

  return { avoided: false, reason: '' };
}

export function evaluateColorAgainstSeason(
  season: SeasonName,
  colorHex: string,
  colorName = ''
): ColorSeasonEvaluation {
  const rule = SEASON_RULES[season];
  const allowedSwatches = getSeasonAllowedPalette(season);

  let closestSwatch = allowedSwatches[0];
  let minDist = Infinity;
  for (const sw of allowedSwatches) {
    const d = hexDeltaE(colorHex, sw.hex);
    if (d < minDist) {
      minDist = d;
      closestSwatch = sw;
    }
  }

  // First enforce hard avoidance rules
  const avoidance = isColorAvoidedForSeason(season, colorName, colorHex);
  if (avoidance.avoided) {
    return {
      verdict: 'Hindari',
      score: Math.max(5, Math.round(35 - minDist * 0.4)),
      reason: avoidance.reason,
      closestSwatch,
    };
  }

  const rgb = parseHexRgb(colorHex);
  if (!rgb) {
    return {
      verdict: 'Kurang cocok',
      score: 55,
      reason: `Kode warna tidak terbaca jelas; cocokkan dengan ${closestSwatch.name} untuk hasil optimal ${season}.`,
      closestSwatch,
    };
  }

  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const lab = rgbToLabColor(rgb.r, rgb.g, rgb.b);

  // Soft seasons must avoid overly saturated/harsh chroma even if hue is adjacent
  const isSoftSeason = season === 'Soft Summer' || season === 'Soft Autumn';
  if (isSoftSeason && hsl.s > 0.68 && hsl.l > 25 && hsl.l < 85 && minDist > 20) {
    return {
      verdict: 'Hindari',
      score: 32,
      reason: `Saturasi warna ini terlalu mencolok untuk ${season} yang lembut dan muted; coba nuansa ${closestSwatch.name}.`,
      closestSwatch,
    };
  }

  // Strong temperature clash check (warm orange/yellow vs cool summer/winter)
  const isWarmChroma = lab.b >= 24 && lab.a >= 8 && hsl.s >= 0.35;
  const isCoolSeason = rule.family === 'Summer' || rule.family === 'Winter';
  if (isCoolSeason && isWarmChroma && minDist > 22) {
    return {
      verdict: 'Hindari',
      score: 28,
      reason: `Nuansa hangat kekuningan/oranye kurang selaras dengan undertone ${rule.undertone} pada ${season}; pilih ${closestSwatch.name}.`,
      closestSwatch,
    };
  }

  // Close match to season's primary palette or neutrals
  if (minDist <= 25) {
    return {
      verdict: 'Cocok',
      score: Math.min(98, Math.round(98 - minDist * 0.7)),
      reason: `Selaras dengan palet ${season} (dekat dengan ${closestSwatch.name}) dan mendukung karakter warna personalmu.`,
      closestSwatch,
    };
  }

  if (minDist <= 38) {
    return {
      verdict: 'Kurang cocok',
      score: Math.max(48, Math.round(80 - minDist * 0.7)),
      reason: `Masih cukup aman sebagai aksen kecil, tetapi kurang optimal untuk ${season}. Alternatif lebih harmonis: ${closestSwatch.name}.`,
      closestSwatch,
    };
  }

  return {
    verdict: 'Hindari',
    score: Math.max(15, Math.round(55 - minDist * 0.5)),
    reason: `Berada di luar spektrum utama ${season}. Ganti dengan ${closestSwatch.name} agar wajah tetap terlihat segar.`,
    closestSwatch,
  };
}

/**
 * Deterministically maps an avoided or out-of-palette color to a valid swatch INSIDE seasonRules[season].
 */
export function getSeasonReplacementColor(
  season: SeasonName,
  originalName: string,
  originalHex: string,
  role: 'primary' | 'neutral' = 'primary',
  seedIndex = 0
): ColorSwatchNamed {
  const rule = SEASON_RULES[season];
  const rgb = parseHexRgb(originalHex);
  const hsl = rgb ? rgbToHsl(rgb.r, rgb.g, rgb.b) : null;
  const lower = (originalName || '').toLowerCase();

  // Dark/Black inputs map to the season's deepest safe neutral (e.g. Soft Charcoal / Muted Navy for Soft Summer)
  const looksDark =
    (hsl !== null && hsl.l <= 24) ||
    /hitam|black|gelap|dark|navy|charcoal|espresso/.test(lower);
  if (looksDark) {
    const darkNeutrals = [...rule.neutrals].sort((a, b) => {
      const ra = parseHexRgb(a.hex);
      const rb = parseHexRgb(b.hex);
      const la = ra ? rgbToHsl(ra.r, ra.g, ra.b).l : 50;
      const lb = rb ? rgbToHsl(rb.r, rb.g, rb.b).l : 50;
      return la - lb;
    });
    return darkNeutrals[seedIndex % Math.min(2, darkNeutrals.length)] ?? rule.neutrals[0];
  }

  // Very light/White inputs map to the season's lightest safe neutral (e.g. Off-White Lembut for Soft Summer)
  const looksLight =
    (hsl !== null && hsl.l >= 86) ||
    /putih|white|ivory|cream|krem|light|pucat/.test(lower);
  if (looksLight) {
    const lightNeutrals = [...rule.neutrals].sort((a, b) => {
      const ra = parseHexRgb(a.hex);
      const rb = parseHexRgb(b.hex);
      const la = ra ? rgbToHsl(ra.r, ra.g, ra.b).l : 50;
      const lb = rb ? rgbToHsl(rb.r, rb.g, rb.b).l : 50;
      return lb - la;
    });
    return lightNeutrals[seedIndex % Math.min(2, lightNeutrals.length)] ?? rule.neutrals[0];
  }

  const pool = role === 'neutral' ? rule.neutrals : rule.primaryPalette;
  if (rgb) {
    // Pick closest non-identical swatch or rotate gently by seedIndex among top 3 closest
    const sorted = [...pool].sort((a, b) => hexDeltaE(originalHex, a.hex) - hexDeltaE(originalHex, b.hex));
    return sorted[seedIndex % Math.min(3, sorted.length)] ?? pool[0];
  }
  return pool[seedIndex % pool.length];
}

/**
 * Skin tone may ONLY adjust depth/brightness ordering WITHIN the already-filtered season palette.
 * It NEVER introduces colors outside the season palette.
 */
export function sortSwatchesBySkinToneDepth<T extends { hex: string }>(
  items: T[],
  skinToneId: SkinToneId
): T[] {
  // Ideal lightness preference inside the season palette based on skin tone depth
  const idealLMap: Record<SkinToneId, number> = {
    very_fair: 74,
    fair: 70,
    light: 66,
    light_medium: 62,
    medium: 56,
    wheatish_tan: 52,
    dusky: 46,
    deep: 42,
    very_deep: 38,
  };
  const idealL = idealLMap[skinToneId] ?? 55;

  return [...items].sort((a, b) => {
    const ra = parseHexRgb(a.hex);
    const rb = parseHexRgb(b.hex);
    const la = ra ? rgbToHsl(ra.r, ra.g, ra.b).l : 55;
    const lb = rb ? rgbToHsl(rb.r, rb.g, rb.b).l : 55;
    return Math.abs(la - idealL) - Math.abs(lb - idealL);
  });
}

/**
 * Adapts makeup look copy (e.g., Korean, Chinese, Arabian Look) so eye/brow/lip intensity
 * always aligns with SEASON_RULES[season].makeupIntensity.
 */
export function adaptMakeupTextForSeason(
  text: string,
  area: 'mata' | 'alisBuluMata' | 'pipi' | 'bibir' | 'vibe',
  season: SeasonName
): string {
  const rule = SEASON_RULES[season];
  if (!text) return text;
  if (rule.makeupIntensity === 'bold') return text;

  let out = text;

  if (rule.makeupIntensity === 'soft') {
    // Soften harsh jet-black / ultra-sharp / neon wording for Soft Summer, Light Summer, Light Spring, Soft Autumn
    out = out
      .replace(/eyeliner\s+hitam\s+(tegas|tajam|pekat|tebal)/gi, `eyeliner ${rule.makeupGuidance.eyeliner}`)
      .replace(/eyeliner\s+hitam/gi, `eyeliner ${rule.makeupGuidance.eyeliner}`)
      .replace(/alis\s+hitam\s+(tegas|tajam|tebal|pekat)/gi, `alis ${rule.makeupGuidance.brows}`)
      .replace(/alis\s+(sangat\s+)?(tegas|tajam|hitam)/gi, `alis ${rule.makeupGuidance.brows}`)
      .replace(/hitam\s+(pekat|tegas|tajam|tebal)/gi, 'cokelat abu / charcoal lembut')
      .replace(/winged\s+tajam|wing\s+tajam/gi, 'wing tipis yang dibaur lembut')
      .replace(/smokey\s+(gelap|hitam|pekat|tebal)/gi, 'soft smokey bernuansa taupe/mauve lembut')
      .replace(/merah\s+(cabai|menyala|terang)/gi, rule.undertone === 'Warm' ? 'coral lembut' : 'dusty rose lembut');

    if (rule.family === 'Summer') {
      out = out
        .replace(/oranye\s+terang|terracotta\s+tajam|mustard/gi, 'dusty rose / mauve lembut')
        .replace(/\boranye\b/gi, 'rose lembut');
    }

    // If Arabian or dramatic look still mentions harsh black in eyes/brows without softness qualifier
    if (area === 'alisBuluMata' && /hitam|tegas|tajam/i.test(out) && !/lembut|natural|taupe|abu/i.test(out)) {
      out = `${out} (Disesuaikan untuk ${season}: gunakan ${rule.makeupGuidance.brows}).`;
    }
    if (area === 'mata' && /hitam|tajam|dramatis|bold/i.test(out) && !/lembut|baur|taupe|muted/i.test(out)) {
      out = `${out} (Disesuaikan untuk ${season}: gunakan ${rule.makeupGuidance.eyeliner}).`;
    }
  } else if (rule.makeupIntensity === 'medium') {
    out = out
      .replace(/hitam\s+pekat/gi, rule.undertone === 'Warm' ? 'cokelat espresso hangat' : 'charcoal dingin lembut')
      .replace(/eyeliner\s+hitam\s+tajam/gi, `eyeliner ${rule.makeupGuidance.eyeliner}`);
  }

  return out;
}

/**
 * Helper to distinguish direct Shopee product pages from search-results URLs.
 * Only direct product pages may be labeled "Beli di Shopee".
 */
export function isDirectProductUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    // Search pages are NEVER direct product pages
    if (parsed.pathname.toLowerCase().includes('/search')) return false;
    if (host === 'id.shp.ee' || host === 'shp.ee') {
      return parsed.pathname.length > 2;
    }
    if (host === 'shopee.co.id' || host === 'www.shopee.co.id') {
      return /-i\.\d+\.\d+/.test(parsed.pathname) || /\/product\/\d+\/\d+/.test(parsed.pathname);
    }
    return false;
  } catch {
    return false;
  }
}
