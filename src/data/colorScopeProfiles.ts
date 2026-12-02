import { ColorSwatchNamed, FaceShape, OccasionId, SeasonName } from '../types';
import { MakeupIntensity, SEASON_RULES } from './seasonRules';
import { SEASON_LIST } from './seasons';

export interface SeasonExtendedColorData {
  bestPalette8: ColorSwatchNamed[];
  neutrals: ColorSwatchNamed[];
  avoidColors4: ColorSwatchNamed[];
  metals: string;
  makeupIntensity: MakeupIntensity;
}

export const SEASON_EXTENDED_DATA: Record<SeasonName, SeasonExtendedColorData> = Object.fromEntries(
  SEASON_LIST.map((seasonName) => {
    const rule = SEASON_RULES[seasonName];
    return [
      seasonName,
      {
        bestPalette8: rule.primaryPalette,
        neutrals: rule.neutrals,
        avoidColors4: rule.avoidColors,
        metals: rule.metals,
        makeupIntensity: rule.makeupIntensity,
      } satisfies SeasonExtendedColorData,
    ];
  })
) as Record<SeasonName, SeasonExtendedColorData>;

export function getRecommendedHairDetails(
  faceShape: FaceShape,
  occasion: OccasionId
): { name: string; reason: string } {
  const isFormal = occasion === 'Wedding' || occasion === 'Party';
  const isWork = occasion === 'Professional';

  switch (faceShape) {
    case 'Bulat':
      return {
        name: isFormal ? 'Half-Up Bervolume dengan Belahan Samping' : 'Long Layer Ramping Bervolume Atas',
        reason:
          'Volume ringan di mahkota kepala dan layer memanjang membantu menyeimbangkan proporsi pipi pada wajah bulat.',
      };
    case 'Persegi':
      return {
        name: isWork ? 'Blow Out Lembut Sebahu' : 'Soft Waves dengan Belahan Samping',
        reason:
          'Gelombang halus di sekitar garis rahang melembutkan sudut wajah persegi sehingga tampak lebih proporsional.',
      };
    case 'Hati':
      return {
        name: isFormal ? 'Low Chignon dengan Sisi Bervolume' : 'Curtain Bangs & Layer Bawah Bervolume',
        reason:
          'Poni tirai dan tekstur penuh di ujung rambut menyeimbangkan dahi yang lebih lebar dengan area dagu.',
      };
    case 'Lonjong':
      return {
        name: 'Medium Wavy Bob dengan Volume Samping',
        reason:
          'Tekstur gelombang di sisi kiri dan kanan memberi dimensi lebar alami bagi proporsi wajah lonjong.',
      };
    case 'Oval':
    default:
      return {
        name: isFormal ? 'Sleek Low Bun Modern' : isWork ? 'Blow Lurus Rapi' : 'Soft Wave Natural',
        reason:
          'Siluet seimbang mengikuti kontur wajah oval secara alami sehingga fitur wajah tetap terlihat harmonis.',
      };
  }
}
