import { BudgetTierId, OccasionId, SeasonName, SeasonProfile, SkinDepth } from '../types';
import { SEASON_RULES } from './seasonRules';

export const SEASON_LIST: SeasonName[] = [
  'Light Spring',
  'True Spring',
  'Warm Spring',
  'Light Summer',
  'True Summer',
  'Soft Summer',
  'Soft Autumn',
  'True Autumn',
  'Deep Autumn',
  'True Winter',
  'Deep Winter',
  'Bright Winter',
];

export const SKIN_DEPTH_LIST: SkinDepth[] = [
  'Kuning langsat',
  'Sawo matang',
  'Gelap',
];

// Derived directly from SEASON_RULES (single source of truth)
export const SEASON_PROFILES: Record<SeasonName, SeasonProfile> = Object.fromEntries(
  SEASON_LIST.map((seasonName) => {
    const rule = SEASON_RULES[seasonName];
    return [
      seasonName,
      {
        name: rule.season,
        family: rule.family,
        undertone: rule.undertone,
        shortLine: rule.shortLine,
        swatches: rule.primaryPalette.slice(0, 6).map((s) => s.hex),
        relatedSeasons: rule.relatedSeasons,
      } satisfies SeasonProfile,
    ];
  })
) as Record<SeasonName, SeasonProfile>;

export interface OccasionMeta {
  id: OccasionId;
  label: string;
  csvOccasion: string;
  subtitle: string;
}

export const OCCASIONS: OccasionMeta[] = [
  { id: 'Daily', label: 'Daily', csvOccasion: 'Daily', subtitle: 'Santai & effortless' },
  { id: 'Ngampus', label: 'Ngampus', csvOccasion: 'Kampus', subtitle: 'Segar seharian' },
  { id: 'Professional', label: 'Professional', csvOccasion: 'Profesional', subtitle: 'Rapi & percaya diri' },
  { id: 'Date night', label: 'Date night', csvOccasion: 'Date Night', subtitle: 'Romantis & manis' },
  { id: 'Vacation', label: 'Vacation', csvOccasion: 'Staycation', subtitle: 'Ringan & photogenic' },
  { id: 'Wedding', label: 'Wedding', csvOccasion: 'Wedding', subtitle: 'Anggun & berkesan' },
  { id: 'Party', label: 'Party', csvOccasion: 'Party', subtitle: 'Standout & glam' },
];

export interface BudgetMeta {
  id: BudgetTierId;
  label: string;
  maxPrice: number;
  minPrice: number;
  description: string;
}

export const BUDGET_TIERS: BudgetMeta[] = [
  {
    id: 'under_100k',
    label: '< Rp100rb',
    minPrice: 0,
    maxPrice: 100000,
    description: 'Hemat & ramah kantong',
  },
  {
    id: '100_300k',
    label: 'Rp100-300rb',
    minPrice: 100000,
    maxPrice: 300000,
    description: 'Kualitas seimbang',
  },
  {
    id: 'over_300k',
    label: '> Rp300rb',
    minPrice: 300000,
    maxPrice: Infinity,
    description: 'Pilihan premium',
  },
];

export function formatRupiah(amount: number): string {
  return 'Rp' + Math.round(amount).toLocaleString('id-ID');
}
