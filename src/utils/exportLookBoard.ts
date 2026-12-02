import { formatRupiah } from '../data/seasons';
import {
  MatchedMakeupProduct,
  OutfitItem,
  OutfitSet,
  SeasonName,
  Undertone,
} from '../types';

export interface ExportLookBoardParams {
  photoUrl: string;
  occasionLabel: string;
  season: SeasonName;
  undertone: Undertone;
  budgetLabel: string;
  makeupMatches: MatchedMakeupProduct[];
  activeOutfit: OutfitSet | null;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawRoundedImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.clip();

  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 1 && ctx.measureText(truncated + '…').width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return truncated + '…';
}

function drawSoftArrow(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.fillStyle = '#F1E8FF';
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#8860BB';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy);
  ctx.lineTo(cx + 7, cy);
  ctx.moveTo(cx + 2, cy - 5);
  ctx.lineTo(cx + 7, cy);
  ctx.lineTo(cx + 2, cy + 5);
  ctx.stroke();
  ctx.restore();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.quadraticCurveTo(cx + size * 0.2, cy - size * 0.2, cx + size, cy);
  ctx.quadraticCurveTo(cx + size * 0.2, cy + size * 0.2, cx, cy + size);
  ctx.quadraticCurveTo(cx - size * 0.2, cy + size * 0.2, cx - size, cy);
  ctx.quadraticCurveTo(cx - size * 0.2, cy - size * 0.2, cx, cy - size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFlatGarment(
  ctx: CanvasRenderingContext2D,
  category: OutfitItem['category'],
  colorHex: string,
  x: number,
  y: number,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = colorHex;
  ctx.strokeStyle = 'rgba(79, 29, 101, 0.30)';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (category === 'dress') {
    ctx.beginPath();
    ctx.moveTo(35, 10);
    ctx.lineTo(50, 18);
    ctx.lineTo(65, 10);
    ctx.lineTo(74, 34);
    ctx.lineTo(62, 46);
    ctx.lineTo(84, 108);
    ctx.lineTo(16, 108);
    ctx.lineTo(38, 46);
    ctx.lineTo(26, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (category === 'atasan') {
    ctx.beginPath();
    ctx.moveTo(34, 10);
    ctx.lineTo(50, 18);
    ctx.lineTo(66, 10);
    ctx.lineTo(90, 26);
    ctx.lineTo(80, 44);
    ctx.lineTo(70, 38);
    ctx.lineTo(70, 76);
    ctx.lineTo(30, 76);
    ctx.lineTo(30, 38);
    ctx.lineTo(20, 44);
    ctx.lineTo(10, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (category === 'bawahan') {
    ctx.beginPath();
    ctx.moveTo(26, 8);
    ctx.lineTo(74, 8);
    ctx.lineTo(82, 86);
    ctx.lineTo(58, 86);
    ctx.lineTo(50, 40);
    ctx.lineTo(42, 86);
    ctx.lineTo(18, 86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (category === 'sepatu_sandal') {
    ctx.beginPath();
    ctx.moveTo(10, 46);
    ctx.lineTo(10, 20);
    ctx.lineTo(30, 18);
    ctx.lineTo(42, 34);
    ctx.lineTo(72, 34);
    ctx.quadraticCurveTo(84, 34, 84, 46);
    ctx.lineTo(84, 54);
    ctx.lineTo(10, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // tas
    ctx.beginPath();
    ctx.arc(38, 26, 14, Math.PI, 0, false);
    ctx.stroke();
    roundRectPath(ctx, 14, 26, 48, 38, 9);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export async function renderLookMuLandscapePng(
  params: ExportLookBoardParams
): Promise<Blob> {
  // Ensure fonts are ready if available
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness errors
    }
  }

  const W = 1200;
  const H = 800;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia');
  }

  // Load images in parallel (tolerate non-fatal failures on decorative mascot/logo)
  const [userPhoto, logoImg, mascotImg] = await Promise.all([
    params.photoUrl ? loadImg(params.photoUrl).catch(() => null) : Promise.resolve(null),
    loadImg('/assets/aistudio/logo_wordmark_asli_7e9b94f4.png').catch(() => null),
    loadImg('/assets/aistudio/mascot_heart_b0f48cc4.png').catch(() => null),
  ]);

  // 1. Background gradient #F7F1FF to #FFE3EA
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#F7F1FF');
  bgGrad.addColorStop(1, '#FFE3EA');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative ambient circles
  ctx.save();
  ctx.fillStyle = 'rgba(214, 176, 248, 0.16)';
  ctx.beginPath();
  ctx.arc(1060, 120, 140, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(254, 171, 188, 0.18)';
  ctx.beginPath();
  ctx.arc(140, 680, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Top-left logo_wordmark_asli & top-right summary chips
  if (logoImg) {
    const targetH = 44;
    const targetW = ((logoImg.naturalWidth || 300) / (logoImg.naturalHeight || 80)) * targetH;
    ctx.drawImage(logoImg, 48, 32, targetW, targetH);
  } else {
    ctx.fillStyle = '#4F1D65';
    ctx.font = '700 28px Fredoka, Outfit, sans-serif';
    ctx.fillText('Colorscope', 48, 64);
  }

  // Chips on top-right
  const chips = [
    params.occasionLabel,
    params.season,
    params.undertone,
    params.budgetLabel,
  ];
  ctx.font = '700 14px Nunito, Plus Jakarta Sans, sans-serif';
  let chipX = W - 48;
  for (let i = chips.length - 1; i >= 0; i--) {
    const label = chips[i];
    const tw = ctx.measureText(label).width;
    const cw = tw + 26;
    const ch = 32;
    chipX -= cw;
    ctx.fillStyle = i === 0 ? '#F1E8FF' : i === 3 ? '#FFF3D9' : '#FFFBF9';
    roundRectPath(ctx, chipX, 38, cw, ch, 16);
    ctx.fill();
    ctx.strokeStyle = '#D6B0F8';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#4F1D65';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, chipX + 13, 38 + ch / 2 + 1);
    chipX -= 10;
  }

  // Main 3-column layout: y = 104 .. 684 (height = 580)
  const colY = 104;
  const colH = 580;

  // --- LEFT COLUMN: BEFORE ("Kamu") ---
  const leftX = 48;
  const leftW = 280;
  ctx.fillStyle = '#FFFBF9';
  roundRectPath(ctx, leftX, colY, leftW, colH, 28);
  ctx.fill();
  ctx.strokeStyle = '#D6B0F8';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#8860BB';
  ctx.font = '700 13px Nunito, Plus Jakarta Sans, sans-serif';
  ctx.fillText('BEFORE', leftX + 24, colY + 38);

  ctx.fillStyle = '#4F1D65';
  ctx.font = '600 26px Fredoka, Outfit, sans-serif';
  ctx.fillText('Kamu', leftX + 24, colY + 68);

  const photoX = leftX + 24;
  const photoY = colY + 88;
  const photoW = leftW - 48;
  const photoH = colH - 114;

  ctx.fillStyle = '#F1E8FF';
  roundRectPath(ctx, photoX, photoY, photoW, photoH, 22);
  ctx.fill();

  if (userPhoto) {
    drawRoundedImageCover(ctx, userPhoto, photoX, photoY, photoW, photoH, 22);
  }
  ctx.strokeStyle = '#D6B0F8';
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, photoX, photoY, photoW, photoH, 22);
  ctx.stroke();

  // Arrow 1
  drawSoftArrow(ctx, 353, colY + colH / 2);

  // --- CENTER COLUMN: White rounded panel titled "Rekomendasi Colorscope" ---
  const midX = 378;
  const midW = 444;
  ctx.fillStyle = '#FFFFFF';
  roundRectPath(ctx, midX, colY, midW, colH, 28);
  ctx.fill();
  ctx.strokeStyle = '#D6B0F8';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#4F1D65';
  ctx.font = '600 24px Fredoka, Outfit, sans-serif';
  ctx.fillText('Rekomendasi Colorscope', midX + 26, colY + 46);

  // Subtle divider
  ctx.strokeStyle = '#F1E8FF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(midX + 26, colY + 64);
  ctx.lineTo(midX + midW - 26, colY + 64);
  ctx.stroke();

  // Prepare Makeup rows (Wajah, Mata, Pipi, Bibir)
  const wajahItem = params.makeupMatches.find((m) => m.sectionKey === 'wajah') ?? null;
  const mataItem = params.makeupMatches.find((m) => m.sectionKey === 'mata') ?? null;
  const pipiItem = params.makeupMatches.find((m) => m.sectionKey === 'pipi') ?? null;
  const bibirItem = params.makeupMatches.find((m) => m.sectionKey === 'bibir') ?? null;

  const makeupList = [
    { label: 'Wajah', match: wajahItem },
    { label: 'Mata', match: mataItem },
    { label: 'Pipi', match: pipiItem },
    { label: 'Bibir', match: bibirItem },
  ].filter((r): r is { label: string; match: MatchedMakeupProduct } => r.match !== null);

  let curY = colY + 94;
  ctx.fillStyle = '#8860BB';
  ctx.font = '700 13px Nunito, Plus Jakarta Sans, sans-serif';
  ctx.fillText('MAKEUP', midX + 26, curY);
  curY += 16;

  for (const row of makeupList) {
    // Row container
    ctx.fillStyle = '#FFFBF9';
    roundRectPath(ctx, midX + 24, curY, midW - 48, 46, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(214, 176, 248, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Color dot
    ctx.fillStyle = row.match.product.shade_hex || '#D6B0F8';
    ctx.beginPath();
    ctx.arc(midX + 46, curY + 23, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Category + Shade + Brand/Product
    ctx.fillStyle = '#4F1D65';
    ctx.font = '700 14px Nunito, Plus Jakarta Sans, sans-serif';
    const primaryText = truncateText(
      ctx,
      `${row.label}: ${row.match.product.shade_name}`,
      230
    );
    ctx.fillText(primaryText, midX + 68, curY + 20);

    ctx.fillStyle = '#6B5A80';
    ctx.font = '600 12px Nunito, Plus Jakarta Sans, sans-serif';
    const subText = truncateText(
      ctx,
      `${row.match.product.brand} ${row.match.product.product_name}`,
      280
    );
    ctx.fillText(subText, midX + 68, curY + 37);

    curY += 54;
  }

  // OUTFIT block
  curY += 12;
  ctx.fillStyle = '#8860BB';
  ctx.font = '700 13px Nunito, Plus Jakarta Sans, sans-serif';
  ctx.fillText('OUTFIT', midX + 26, curY);
  curY += 16;

  const outfitItems = params.activeOutfit?.items ?? [];
  const dressItem = outfitItems.find((i) => i.category === 'dress');
  const topItem = outfitItems.find((i) => i.category === 'atasan');
  const bottomItem = outfitItems.find((i) => i.category === 'bawahan');
  const shoeItem = outfitItems.find((i) => i.category === 'sepatu_sandal');
  const bagItem = outfitItems.find((i) => i.category === 'tas');

  const outfitRows: Array<{ label: string; item: OutfitItem }> = [];
  if (dressItem) {
    outfitRows.push({ label: 'Dress', item: dressItem });
  } else {
    if (topItem) outfitRows.push({ label: 'Atasan', item: topItem });
    if (bottomItem) outfitRows.push({ label: 'Bawahan', item: bottomItem });
  }
  if (shoeItem) outfitRows.push({ label: 'Sepatu', item: shoeItem });
  if (bagItem) outfitRows.push({ label: 'Tas', item: bagItem });

  for (const row of outfitRows) {
    ctx.fillStyle = '#FFFBF9';
    roundRectPath(ctx, midX + 24, curY, midW - 48, 46, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(214, 176, 248, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Swatch square
    ctx.fillStyle = row.item.color_hex || '#D6B0F8';
    roundRectPath(ctx, midX + 36, curY + 12, 22, 22, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(79, 29, 101, 0.18)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Item name + shade/color name
    ctx.fillStyle = '#4F1D65';
    ctx.font = '700 14px Nunito, Plus Jakarta Sans, sans-serif';
    const itemText = truncateText(ctx, `${row.label}: ${row.item.name}`, 250);
    ctx.fillText(itemText, midX + 68, curY + 20);

    ctx.fillStyle = '#8860BB';
    ctx.font = '600 12px Nunito, Plus Jakarta Sans, sans-serif';
    ctx.fillText(truncateText(ctx, row.item.color_name, 250), midX + 68, curY + 37);

    curY += 54;
  }

  // Arrow 2
  drawSoftArrow(ctx, 847, colY + colH / 2);

  // --- RIGHT COLUMN: AFTER ("Look-mu") ---
  const rightX = 872;
  const rightW = 280;
  const rightGrad = ctx.createLinearGradient(rightX, colY, rightX + rightW, colY + colH);
  rightGrad.addColorStop(0, '#EFE0FF');
  rightGrad.addColorStop(0.5, '#F8EAFF');
  rightGrad.addColorStop(1, '#FFE2EA');
  ctx.fillStyle = rightGrad;
  roundRectPath(ctx, rightX, colY, rightW, colH, 28);
  ctx.fill();
  ctx.strokeStyle = '#D6B0F8';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#8860BB';
  ctx.font = '700 13px Nunito, Plus Jakarta Sans, sans-serif';
  ctx.fillText('AFTER', rightX + 24, colY + 38);

  ctx.fillStyle = '#4F1D65';
  ctx.font = '600 26px Fredoka, Outfit, sans-serif';
  ctx.fillText('Look-mu', rightX + 24, colY + 68);

  // Top of board: lip & blush shade circles + tiny sparkle
  const lipHex = bibirItem?.product.shade_hex ?? '#FEABBC';
  const blushHex = pipiItem?.product.shade_hex ?? '#FED798';
  const swatchCenterX = rightX + rightW / 2;
  const swatchY = colY + 132;

  ctx.fillStyle = lipHex;
  ctx.beginPath();
  ctx.arc(swatchCenterX - 26, swatchY, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.fillStyle = blushHex;
  ctx.beginPath();
  ctx.arc(swatchCenterX + 26, swatchY, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  drawSparkle(ctx, swatchCenterX + 58, swatchY - 22, 11, '#8860BB');

  // Flat-lay garment shapes below
  const boardCenterX = rightX + rightW / 2;
  const flatTopY = colY + 210;

  if (dressItem) {
    drawFlatGarment(ctx, 'dress', dressItem.color_hex, boardCenterX - 95, flatTopY, 1.5);
    if (bagItem) {
      drawFlatGarment(ctx, 'tas', bagItem.color_hex, boardCenterX + 25, flatTopY + 12, 1.05);
    }
    if (shoeItem) {
      drawFlatGarment(
        ctx,
        'sepatu_sandal',
        shoeItem.color_hex,
        boardCenterX + 18,
        flatTopY + 106,
        1.05
      );
    }
  } else {
    if (topItem) {
      drawFlatGarment(ctx, 'atasan', topItem.color_hex, boardCenterX - 102, flatTopY - 6, 1.35);
    }
    if (bottomItem) {
      drawFlatGarment(
        ctx,
        'bawahan',
        bottomItem.color_hex,
        boardCenterX - 102,
        flatTopY + 106,
        1.35
      );
    }
    if (bagItem) {
      drawFlatGarment(ctx, 'tas', bagItem.color_hex, boardCenterX + 28, flatTopY + 16, 1.05);
    }
    if (shoeItem) {
      drawFlatGarment(
        ctx,
        'sepatu_sandal',
        shoeItem.color_hex,
        boardCenterX + 22,
        flatTopY + 120,
        1.05
      );
    }
  }

  // Total badge inside AFTER panel bottom
  const makeupTotal = makeupList.reduce((s, r) => s + (r.match.product.price || 0), 0);
  const outfitTotal = outfitItems.reduce((s, it) => s + (it.price || 0), 0);
  const totalPillText = `Total ≈ ${formatRupiah(makeupTotal + outfitTotal)}`;
  ctx.font = '700 14px Nunito, Plus Jakarta Sans, sans-serif';
  const tpw = ctx.measureText(totalPillText).width + 28;
  ctx.fillStyle = '#FFFBF9';
  roundRectPath(ctx, boardCenterX - tpw / 2, colY + colH - 64, tpw, 36, 18);
  ctx.fill();
  ctx.strokeStyle = '#D6B0F8';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#4F1D65';
  ctx.textBaseline = 'middle';
  ctx.fillText(totalPillText, boardCenterX - tpw / 2 + 14, colY + colH - 45);

  // 4. Bottom strip
  const stripY = 708;
  const stripH = 60;
  ctx.fillStyle = '#F1E8FF';
  roundRectPath(ctx, 48, stripY, W - 96, stripH, 22);
  ctx.fill();

  ctx.fillStyle = '#4F1D65';
  ctx.font = '600 16px Nunito, Plus Jakarta Sans, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('Simulasi warna, hasil di kulit bisa berbeda', 74, stripY + stripH / 2 + 1);

  if (mascotImg) {
    ctx.drawImage(mascotImg, W - 118, stripY + 4, 52, 52);
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Gagal membuat gambar PNG'));
      },
      'image/png',
      1
    );
  });
}

export function triggerPngDownload(blob: Blob, filename = 'colorscope-look-mu.png') {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
