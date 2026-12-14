import { ColorSwatchNamed, FaceShape, OccasionId, SeasonName } from '../types';
import { MakeupIntensity, SEASON_RULES } from './seasonRules';
import { SEASON_LIST } from './seasons';
import hairSoftWaveImg from '../assets/images/hair_soft_wave_natural_1797137112732.jpg';
import hairSleekLowBunImg from '../assets/images/hair_sleek_low_bun_1797137113322.jpg';
import hairLongLayerVolumeImg from '../assets/images/hair_long_layer_volume_1797137113516.jpg';
import hairShoulderSoftWavesImg from '../assets/images/hair_shoulder_soft_waves_1797137115838.jpg';
import hairCurtainBangsLayerImg from '../assets/images/hair_curtain_bangs_layer_1797137120043.jpg';
import hairMediumWavyBobImg from '../assets/images/hair_medium_wavy_bob_1797137116364.jpg';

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
): { name: string; reason: string; imageUrl: string } {
  const isFormal = occasion === 'Wedding' || occasion === 'Party';
  const isWork = occasion === 'Professional';

  switch (faceShape) {
    case 'Bulat':
      return {
        name: isFormal ? 'Half-Up Bervolume dengan Belahan Samping' : 'Long Layer Ramping Bervolume Atas',
        reason:
          'Volume ringan di mahkota kepala dan layer memanjang membantu menyeimbangkan proporsi pipi pada wajah bulat.',
        imageUrl: hairLongLayerVolumeImg,
      };
    case 'Persegi':
      return {
        name: isWork ? 'Blow Out Lembut Sebahu' : 'Soft Waves dengan Belahan Samping',
        reason:
          'Gelombang halus di sekitar garis rahang melembutkan sudut wajah persegi sehingga tampak lebih proporsional.',
        imageUrl: hairShoulderSoftWavesImg,
      };
    case 'Hati':
      return {
        name: isFormal ? 'Low Chignon dengan Sisi Bervolume' : 'Curtain Bangs & Layer Bawah Bervolume',
        reason:
          'Poni tirai dan tekstur penuh di ujung rambut menyeimbangkan dahi yang lebih lebar dengan area dagu.',
        imageUrl: isFormal ? hairSleekLowBunImg : hairCurtainBangsLayerImg,
      };
    case 'Lonjong':
      return {
        name: 'Medium Wavy Bob dengan Volume Samping',
        reason:
          'Tekstur gelombang di sisi kiri dan kanan memberi dimensi lebar alami bagi proporsi wajah lonjong.',
        imageUrl: hairMediumWavyBobImg,
      };
    case 'Oval':
    default:
      return {
        name: isFormal ? 'Sleek Low Bun Modern' : isWork ? 'Blow Lurus Rapi' : 'Soft Wave Natural',
        reason:
          'Siluet seimbang mengikuti kontur wajah oval secara alami sehingga fitur wajah tetap terlihat harmonis.',
        imageUrl: isFormal ? hairSleekLowBunImg : hairSoftWaveImg,
      };
  }
}
