import { SEASON_EXTENDED_DATA } from '../data/colorScopeProfiles';
import {
  FaceShape,
  MatchedMakeupProduct,
  OccasionId,
  OutfitItem,
  SeasonName,
  Undertone,
} from '../types';

export interface ColorScopeVerticalExportParams {
  photoUrl: string;
  afterPhotoUrl: string | null;
  afterError: string | null;
  occasion: OccasionId;
  occasionLabel: string;
  season: SeasonName;
  undertone: Undertone;
  faceShape: FaceShape;
  faceConfidence: number;
  contrastLevel: string;
  outfitTier: 'standar' | 'hemat';
  hairName: string;
  hairReason: string;
  makeupSteps: string[];
  analysisText: string;
  closeupUrls: { mata?: string; pipi?: string; bibir?: string };
  flatlayUrls: Record<string, string>;
  makeupMatches: MatchedMakeupProduct[];
  outfitItems: OutfitItem[];
  outfitReasons: Record<string, string>;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

function drawGrayPlaceholder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  label = 'Foto belum tersedia'
) {
  ctx.save();
  ctx.fillStyle = '#F3F4F6';
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = '#D1D5DB';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#6B7280';
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = wrapText(ctx, label, w - 20);
  const startY = y + h / 2 - ((lines.length - 1) * 16) / 2;
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, x + w / 2, startY + idx * 16);
  });
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = (text || '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function renderColorScopeVerticalPng(
  params: ColorScopeVerticalExportParams
): Promise<Blob> {
  const W = 900;
  const PAD = 36;
  const INNER_W = W - PAD * 2;

  const [logoImg, beforeImg, afterImg, cuMata, cuPipi, cuBibir] = await Promise.all([
    loadImg('/assets/aistudio/logo_wordmark_asli_7e9b94f4.png'),
    loadImg(params.photoUrl),
    params.afterPhotoUrl ? loadImg(params.afterPhotoUrl) : Promise.resolve(null),
    params.closeupUrls.mata ? loadImg(params.closeupUrls.mata) : Promise.resolve(null),
    params.closeupUrls.pipi ? loadImg(params.closeupUrls.pipi) : Promise.resolve(null),
    params.closeupUrls.bibir ? loadImg(params.closeupUrls.bibir) : Promise.resolve(null),
  ]);

  const productImages = new Map<string, HTMLImageElement | null>();
  await Promise.all([
    ...params.makeupMatches.map(async (m) => {
      const url = m.product.image_url || params.flatlayUrls[m.product.id] || '';
      productImages.set(m.product.id, await loadImg(url));
    }),
    ...params.outfitItems.map(async (it) => {
      const url = it.image_url || params.flatlayUrls[it.id] || '';
      productImages.set(it.id, await loadImg(url));
    }),
  ]);

  const H =
    40 + // top margin
    118 + // A Header
    20 +
    460 + // B Sebelum / Sesudah (3:4 frames)
    20 +
    318 + // C Profil warna (8 best + 4 avoid + metals)
    20 +
    74 + // G Footer
    36;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia');

  // Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FDFBFF');
  bg.addColorStop(0.5, '#F9F3FF');
  bg.addColorStop(1, '#FFF4F7');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  let y = 36;

  // --- A. HEADER ---
  ctx.fillStyle = '#FFFBF9';
  roundRect(ctx, PAD, y, INNER_W, 118, 24);
  ctx.fill();
  ctx.strokeStyle = '#E8D9FB';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (logoImg) {
    const lh = 34;
    const lw = (logoImg.width / Math.max(1, logoImg.height)) * lh;
    ctx.drawImage(logoImg, PAD + 22, y + 20, lw, lh);
  } else {
    ctx.fillStyle = '#4F1D65';
    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Color Scope', PAD + 22, y + 42);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9B30F0';
  ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Acara: ${params.occasionLabel}`, W - PAD - 22, y + 40);
  ctx.textAlign = 'left';

  // Badges row
  const badges = [
    params.season,
    `Undertone ${params.undertone}`,
    `Terdeteksi: Wajah ${params.faceShape} (${params.faceConfidence}%)`,
    `Kontras ${params.contrastLevel}`,
  ];
  let bx = PAD + 22;
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  badges.forEach((b) => {
    const bw = ctx.measureText(b).width + 22;
    ctx.fillStyle = '#F3E8FF';
    roundRect(ctx, bx, y + 70, bw, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#4F1D65';
    ctx.fillText(b, bx + 11, y + 89);
    bx += bw + 8;
  });

  y += 118 + 20;

  // --- B. SEBELUM / SESUDAH ---
  ctx.fillStyle = '#FFFBF9';
  roundRect(ctx, PAD, y, INNER_W, 460, 24);
  ctx.fill();
  ctx.strokeStyle = '#E8D9FB';
  ctx.stroke();

  const colW = (INNER_W - 60) / 2;
  const imgH = 380;

  ctx.fillStyle = '#4F1D65';
  ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SEBELUM (Foto Asli)', PAD + 20, y + 32);
  ctx.fillText('SESUDAH (Color Scope Look)', PAD + 40 + colW, y + 32);

  if (beforeImg) {
    drawImageCover(ctx, beforeImg, PAD + 20, y + 50, colW, imgH, 18);
  } else {
    drawGrayPlaceholder(ctx, PAD + 20, y + 50, colW, imgH, 18);
  }

  if (afterImg) {
    drawImageCover(ctx, afterImg, PAD + 40 + colW, y + 50, colW, imgH, 18);
  } else {
    drawGrayPlaceholder(
      ctx,
      PAD + 40 + colW,
      y + 50,
      colW,
      imgH,
      18,
      params.afterError || 'Pembuatan foto Sesudah gagal. Tekan Coba lagi di aplikasi.'
    );
  }

  y += 460 + 20;

  // --- C. PROFIL WARNA ---
  const ext = SEASON_EXTENDED_DATA[params.season];
  ctx.fillStyle = '#FFFBF9';
  roundRect(ctx, PAD, y, INNER_W, 318, 24);
  ctx.fill();
  ctx.strokeStyle = '#E8D9FB';
  ctx.stroke();

  ctx.fillStyle = '#4F1D65';
  ctx.font = '800 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Profil Warna — ${params.season}`, PAD + 22, y + 32);

  ctx.fillStyle = '#5E4878';
  ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('8 Warna Terbaikmu', PAD + 22, y + 58);

  const swW = (INNER_W - 44 - 7 * 10) / 8;
  ext.bestPalette8.forEach((sw, idx) => {
    const sx = PAD + 22 + idx * (swW + 10);
    ctx.fillStyle = sw.hex;
    roundRect(ctx, sx, y + 70, swW, 56, 12);
    ctx.fill();
    ctx.strokeStyle = '#E8D9FB';
    ctx.stroke();

    ctx.fillStyle = '#2D1645';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(sw.name.slice(0, 14), sx, y + 142);
    ctx.fillStyle = '#6B5488';
    ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(sw.hex, sx, y + 156);
  });

  ctx.fillStyle = '#5E4878';
  ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('4 Warna yang Dihindari', PAD + 22, y + 190);

  const avW = (INNER_W - 44 - 3 * 14) / 4;
  ext.avoidColors4.forEach((sw, idx) => {
    const sx = PAD + 22 + idx * (avW + 14);
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, sx, y + 202, avW, 52, 12);
    ctx.fill();
    ctx.strokeStyle = '#FECDD3';
    ctx.stroke();

    ctx.fillStyle = sw.hex;
    roundRect(ctx, sx + 10, y + 212, 32, 32, 8);
    ctx.fill();

    ctx.fillStyle = '#2D1645';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(sw.name, sx + 50, y + 225);
    ctx.fillStyle = '#6B5488';
    ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(sw.hex, sx + 50, y + 240);
  });

  ctx.fillStyle = '#4F1D65';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Aksesoris yang Cocok: ${ext.metals}`, PAD + 22, y + 288);

  y += 318 + 20;

  // --- G. FOOTER ---
  ctx.fillStyle = '#4F1D65';
  ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Color Scope', PAD + 8, y + 26);

  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6B5488';
  ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${dateStr} · Harga dapat berubah`, W - PAD - 8, y + 26);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Gagal membuat PNG kartu Color Scope.'));
      },
      'image/png',
      1
    );
  });
}
