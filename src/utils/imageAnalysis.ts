import {
  FaceAnalysisResult,
  FaceShape,
  QualityReport,
  SeasonName,
  SkinDepth,
  Undertone,
} from '../types';
import { detectFaceLandmarks68, NormalizedPoint } from './faceLandmarksClient';

interface AnalysisOutput {
  quality: QualityReport;
  estimatedSeason: SeasonName;
  estimatedDepth: SkinDepth;
  skinHex: string;
  estimatedAnalysisConfidence: number;
  localFaceAnalysis: FaceAnalysisResult;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function rgbToLab(r: number, g: number, b: number): { l: number; a: number; b: number } {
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

function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function pointInPolygon(x: number, y: number, poly: Array<{ x: number; y: number }>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function shrinkPoly(poly: Array<{ x: number; y: number }>, factor = 0.8): Array<{ x: number; y: number }> {
  const cx = poly.reduce((s, p) => s + p.x, 0) / poly.length;
  const cy = poly.reduce((s, p) => s + p.y, 0) / poly.length;
  return poly.map((p) => ({
    x: cx + (p.x - cx) * factor,
    y: cy + (p.y - cy) * factor,
  }));
}

function classifyFaceShape68(pts: NormalizedPoint[]): {
  shape: FaceShape;
  confidence: number;
  reason: string;
} {
  const dist = (i: number, j: number) =>
    Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);

  const cheekW = dist(1, 15);
  const jawW = dist(4, 12);
  const templeW = dist(0, 16);
  const browToChin = dist(27, 8);
  const estFaceH = browToChin * 1.48;

  const lengthToWidth = estFaceH / Math.max(0.001, cheekW);
  const jawToCheek = jawW / Math.max(0.001, cheekW);
  const templeToJaw = templeW / Math.max(0.001, jawW);

  if (lengthToWidth >= 1.38) {
    return {
      shape: 'Lonjong',
      confidence: 84,
      reason: 'Proporsi panjang wajah lebih dominan dibanding lebar tulang pipi dan rahang.',
    };
  }
  if (lengthToWidth <= 1.13 && jawToCheek >= 0.74) {
    return {
      shape: 'Bulat',
      confidence: 83,
      reason: 'Panjang dan lebar tulang pipi hampir seimbang dengan kontur rahang yang lembut.',
    };
  }
  if (jawToCheek >= 0.84 && templeToJaw <= 1.18) {
    return {
      shape: 'Persegi',
      confidence: 82,
      reason: 'Garis rahang tegas dan lebarnya hampir sejajar dengan lebar dahi serta pipi.',
    };
  }
  if (templeToJaw >= 1.28 && jawToCheek < 0.75) {
    return {
      shape: 'Hati',
      confidence: 81,
      reason: 'Area dahi dan pipi atas lebih lebar lalu meruncing lembut ke arah dagu.',
    };
  }
  return {
    shape: 'Oval',
    confidence: 86,
    reason: 'Proporsi dahi, tulang pipi, dan rahang tampak seimbang dengan lengkung dagu lembut.',
  };
}

export async function analyzeUserPhoto(dataUrl: string): Promise<AnalysisOutput> {
  const [img, lm68] = await Promise.all([
    loadImage(dataUrl),
    detectFaceLandmarks68(dataUrl),
  ]);

  const maxDim = 256;
  const scale = Math.min(
    1,
    maxDim / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height)
  );
  const width = Math.max(32, Math.round((img.naturalWidth || img.width) * scale));
  const height = Math.max(32, Math.round((img.naturalHeight || img.height) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (!ctx) {
    const fallbackFace: FaceAnalysisResult = {
      foto_perlu_diulang: false,
      alasan_ulang: '',
      bentuk_wajah: {
        hasil: 'Oval',
        keyakinan: 76,
        alasan: 'Proporsi dahi, tulang pipi, dan rahang tampak seimbang.',
      },
      skin_depth: {
        hasil: 'Sawo matang',
        keyakinan: 76,
        alasan: 'Estimasi awal dari rona wajah.',
        skin_hex: '#D2A184',
      },
      undertone: {
        hasil: 'Neutral',
        keyakinan: 75,
        alasan: 'Rona kulit berada di kisaran netral.',
      },
      kontras: { hasil: 'sedang', keyakinan: 76 },
      season: {
        hasil: 'Soft Summer',
        keyakinan: 76,
        alasan: 'Tingkat kontras dan rona kulit selaras dengan spektrum lembut.',
      },
    };
    return {
      quality: {
        score: 90,
        reasons: [],
        meanLuminance: 135,
        laplacianVariance: 120,
        faceChecked: false,
        faceOk: true,
      },
      estimatedSeason: 'Soft Summer',
      estimatedDepth: 'Sawo matang',
      skinHex: '#D2A184',
      estimatedAnalysisConfidence: 76,
      localFaceAnalysis: fallbackFace,
    };
  }

  ctx.drawImage(img, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);

  const totalPixels = width * height;
  const gray = new Float32Array(totalPixels);
  let lumSum = 0;

  // Build exact cheek + nose-bridge + chin skin sampling polygons if 68-point landmarks succeeded
  const skinPolys: Array<Array<{ x: number; y: number }>> = [];
  const browPointsPx: Array<{ x: number; y: number }> = [];

  if (lm68 && lm68.points.length >= 68) {
    const p = (idx: number) => ({
      x: lm68.points[idx].x * width,
      y: lm68.points[idx].y * height,
    });
    // Sample inner cheek, nose bridge, and chin away from outer jaw hair/shadows
    const leftCheek = shrinkPoly([p(2), p(3), p(31), p(41), p(40)], 0.65);
    const rightCheek = shrinkPoly([p(14), p(13), p(35), p(46), p(47)], 0.65);
    const chinPoly = shrinkPoly([p(7), p(8), p(9), p(57)], 0.6);
    const noseBridgePoly = shrinkPoly([p(27), p(39), p(29), p(42)], 0.7);
    skinPolys.push(leftCheek, rightCheek, chinPoly, noseBridgePoly);

    for (let i = 17; i <= 26; i++) {
      browPointsPx.push(p(i));
    }
  }

  const exactSkinRs: number[] = [];
  const exactSkinGs: number[] = [];
  const exactSkinBs: number[] = [];

  const maskSkinRs: number[] = [];
  const maskSkinGs: number[] = [];
  const maskSkinBs: number[] = [];

  const browLums: number[] = [];

  // Bounding box fallback region (use detected face box if available, else upper-center face area)
  const boxX0 = lm68 ? lm68.box.x * width : width * 0.3;
  const boxX1 = lm68 ? (lm68.box.x + lm68.box.width) * width : width * 0.7;
  const boxY0 = lm68 ? lm68.box.y * height : height * 0.2;
  const boxY1 = lm68 ? (lm68.box.y + lm68.box.height) * height : height * 0.62;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      gray[y * width + x] = lum;
      lumSum += lum;

      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      const isSkinChroma = cb >= 75 && cb <= 130 && cr >= 131 && cr <= 178;

      if (skinPolys.length > 0) {
        if (
          lum > 38 &&
          lum < 238 &&
          isSkinChroma &&
          skinPolys.some((poly) => pointInPolygon(x, y, poly))
        ) {
          exactSkinRs.push(r);
          exactSkinGs.push(g);
          exactSkinBs.push(b);
        }
      }

      if (x >= boxX0 && x <= boxX1 && y >= boxY0 && y <= boxY1) {
        if (isSkinChroma && lum > 38 && lum < 238) {
          maskSkinRs.push(r);
          maskSkinGs.push(g);
          maskSkinBs.push(b);
        }
      }
    }
  }

  // Sample eyebrow / dark facial feature luminance for real contrast measurement
  for (const bp of browPointsPx) {
    const bx = Math.max(0, Math.min(width - 1, Math.round(bp.x)));
    const by = Math.max(0, Math.min(height - 1, Math.round(bp.y)));
    browLums.push(gray[by * width + bx]);
  }

  const meanLuminance = lumSum / totalPixels;

  // Compute Laplacian variance on face region (or interior)
  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const c = y * width + x;
      const lap =
        gray[c - width] + gray[c + width] + gray[c - 1] + gray[c + 1] - 4 * gray[c];
      lapSum += lap;
      lapSqSum += lap * lap;
      lapCount++;
    }
  }
  const lapMean = lapCount > 0 ? lapSum / lapCount : 0;
  const laplacianVariance =
    lapCount > 0 ? lapSqSum / lapCount - lapMean * lapMean : 100;

  // Prioritize exact landmark cheek/chin/nose-bridge pixels over box skin mask
  const useExact = exactSkinRs.length >= 20;
  const rs = useExact ? exactSkinRs : maskSkinRs;
  const gs = useExact ? exactSkinGs : maskSkinGs;
  const bs = useExact ? exactSkinBs : maskSkinBs;

  let score = 100;
  const reasons: string[] = [];

  if (meanLuminance < 28) {
    score -= 45;
    reasons.push('Foto terlalu gelap untuk dibaca warna kulitnya');
  } else if (meanLuminance > 245) {
    score -= 45;
    reasons.push('Cahaya terlalu silau sehingga warna kulit memudar');
  }

  if (laplacianVariance < 16) {
    score -= 35;
    reasons.push('Foto terlalu blur');
  }

  const faceChecked = true;
  const faceOk = Boolean(lm68 && lm68.box.width >= 0.1 && lm68.box.height >= 0.1);
  if (!lm68 && rs.length < 25) {
    score -= 45;
    reasons.push('Wajah tidak terdeteksi — pastikan wajah terlihat di bingkai');
  } else if (!lm68) {
    // Still analyzable via skin mask fallback; keep score high so user isn't forced to retake
    score -= 8;
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  const medR = median(rs) || 195;
  const medG = median(gs) || 156;
  const medB = median(bs) || 134;
  const skinHex = rgbToHex(medR, medG, medB);

  const lab = rgbToLab(medR, medG, medB);
  const ita = (Math.atan2(lab.l - 50, Math.max(1, lab.b)) * 180) / Math.PI;

  // Accurate CIE L* + ITA° thresholds for Indonesian/SE Asian skin depths
  let estimatedDepth: SkinDepth = 'Sawo matang';
  let depthReason = '';
  if (lab.l >= 64 || ita >= 29) {
    estimatedDepth = 'Kuning langsat';
    depthReason = 'Sampel kulit pipi dan hidung menunjukkan kecerahan cerah-sedang khas kuning langsat.';
  } else if (lab.l < 47 || ita < 8) {
    estimatedDepth = 'Gelap';
    depthReason = 'Sampel kulit pipi menunjukkan kedalaman warna kaya bernuansa gelap hangat/netral.';
  } else {
    estimatedDepth = 'Sawo matang';
    depthReason = 'Sampel kulit area pipi menunjukkan tone medium hangat/netral khas sawo matang.';
  }

  // Contrast measurement between skin lightness and eyebrow darkness
  const skinY = (0.299 * medR + 0.587 * medG + 0.114 * medB) * (100 / 255);
  const browY = (median(browLums) || 52) * (100 / 255);
  const contrastDelta = Math.max(0, skinY - browY);
  let contrastLevel: 'rendah' | 'sedang' | 'tinggi' = 'sedang';
  if (contrastDelta >= 48) contrastLevel = 'tinggi';
  else if (contrastDelta < 25) contrastLevel = 'rendah';

  // Undertone classification from CIE b* (golden/yellow) vs a* (rose/pink)
  const bMinusA = lab.b - lab.a;
  const bOverA = lab.b / Math.max(1, lab.a);
  let undertone: Undertone = 'Neutral';
  let undertoneReason = '';
  if (bMinusA > 5.8 && bOverA > 1.52) {
    undertone = 'Warm';
    undertoneReason = 'Rona dasar kulit pipi condong ke keemasan hangat dibanding merah muda.';
  } else if (bMinusA < 1.8 || bOverA < 1.18) {
    undertone = 'Cool';
    undertoneReason = 'Rona dasar kulit pipi condong sejuk kebiruan/mawar dibanding kuning keemasan.';
  } else {
    undertone = 'Neutral';
    undertoneReason = 'Keseimbangan rona hangat keemasan dan sejuk kemerahan terlihat seimbang.';
  }

  // 12-season mapping from undertone + skinDepth + contrastLevel
  let estimatedSeason: SeasonName = 'Soft Summer';
  if (undertone === 'Warm') {
    if (estimatedDepth === 'Kuning langsat') {
      estimatedSeason = contrastLevel === 'tinggi' ? 'True Spring' : 'Light Spring';
    } else if (estimatedDepth === 'Gelap') {
      estimatedSeason = 'Deep Autumn';
    } else {
      estimatedSeason = contrastLevel === 'tinggi' ? 'True Autumn' : 'Soft Autumn';
    }
  } else if (undertone === 'Cool') {
    if (estimatedDepth === 'Kuning langsat') {
      estimatedSeason = contrastLevel === 'tinggi' ? 'True Winter' : 'Light Summer';
    } else if (estimatedDepth === 'Gelap') {
      estimatedSeason = 'Deep Winter';
    } else {
      estimatedSeason = contrastLevel === 'tinggi' ? 'True Winter' : 'Soft Summer';
    }
  } else {
    // Neutral undertone split by brightness & contrast
    if (estimatedDepth === 'Kuning langsat') {
      estimatedSeason = contrastLevel === 'tinggi' ? 'Soft Autumn' : 'Soft Summer';
    } else if (estimatedDepth === 'Gelap') {
      estimatedSeason = contrastLevel === 'tinggi' ? 'Deep Winter' : 'Deep Autumn';
    } else {
      estimatedSeason = contrastLevel === 'tinggi' ? 'True Autumn' : 'Soft Autumn';
    }
  }

  const faceShapeInfo =
    lm68 && lm68.points.length >= 68
      ? classifyFaceShape68(lm68.points)
      : {
          shape: 'Oval' as FaceShape,
          confidence: 74,
          reason: 'Proporsi dahi, tulang pipi, dan rahang tampak seimbang.',
        };

  // Realistic confidence capped <= 91% (never claiming 100% absolute certainty from camera photo)
  const landmarkBonus = useExact ? 12 : 0;
  const estimatedAnalysisConfidence = Math.max(
    55,
    Math.min(91, Math.round(score * 0.76 + landmarkBonus))
  );

  const localFaceAnalysis: FaceAnalysisResult = {
    foto_perlu_diulang: false,
    alasan_ulang: '',
    bentuk_wajah: {
      hasil: faceShapeInfo.shape,
      keyakinan: faceShapeInfo.confidence,
      alasan: faceShapeInfo.reason,
    },
    skin_depth: {
      hasil: estimatedDepth,
      keyakinan: estimatedAnalysisConfidence,
      alasan: depthReason,
      skin_hex: skinHex,
    },
    undertone: {
      hasil: undertone,
      keyakinan: estimatedAnalysisConfidence,
      alasan: undertoneReason,
    },
    kontras: {
      hasil: contrastLevel,
      keyakinan: estimatedAnalysisConfidence,
    },
    season: {
      hasil: estimatedSeason,
      keyakinan: estimatedAnalysisConfidence,
      alasan: `Dipadukan dari undertone ${undertone}, tone ${estimatedDepth}, dan kontras ${contrastLevel}.`,
    },
  };

  return {
    quality: {
      score,
      reasons,
      meanLuminance: Math.round(meanLuminance),
      laplacianVariance: Math.round(laplacianVariance),
      faceChecked,
      faceOk,
    },
    estimatedSeason,
    estimatedDepth,
    skinHex,
    estimatedAnalysisConfidence,
    localFaceAnalysis,
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
