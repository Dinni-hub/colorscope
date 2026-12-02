import { SEASON_EXTENDED_DATA } from '../data/colorScopeProfiles';
import {
  FacialLandmarksNormalized,
  MatchedMakeupProduct,
  SeasonName,
} from '../types';
import { detectFaceLandmarks68, NormalizedPoint } from './faceLandmarksClient';

export interface VirtualMakeupPalette {
  baseHex: string;
  eyeLinerHex: string;
  eyeshadowHex: string;
  blushHex: string;
  lipHex: string;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || '').replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  return { r: 208, g: 112, b: 122 };
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export function getVirtualMakeupPalette(
  makeupMatches: MatchedMakeupProduct[],
  season: SeasonName
): VirtualMakeupPalette {
  const seasonColors = SEASON_EXTENDED_DATA[season]?.bestPalette8 ?? [];
  const baseProd = makeupMatches.find((m) => m.sectionKey === 'wajah')?.product;
  const eyeProd = makeupMatches.find((m) => m.sectionKey === 'mata')?.product;
  const blushProd = makeupMatches.find((m) => m.sectionKey === 'pipi')?.product;
  const lipProd = makeupMatches.find((m) => m.sectionKey === 'bibir')?.product;

  const eyeHexRaw = eyeProd?.shade_hex || '#2E2220';
  const isVeryDarkLiner = getLuminance(eyeHexRaw) < 70;
  // Pick a soft season-harmonized muted eyeshadow tone rather than smearing black eyeliner as eyeshadow
  const eyeshadowHex = isVeryDarkLiner
    ? seasonColors[2]?.hex || seasonColors[3]?.hex || '#8D6E68'
    : eyeHexRaw;

  return {
    baseHex: baseProd?.shade_hex || '#E8C5AE',
    eyeLinerHex: eyeHexRaw,
    eyeshadowHex,
    blushHex: blushProd?.shade_hex || seasonColors[1]?.hex || '#DF8C88',
    lipHex: lipProd?.shade_hex || seasonColors[0]?.hex || '#C85C6E',
  };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function traceSmoothClosedLoop(
  ctx: CanvasRenderingContext2D,
  pts: Array<{ x: number; y: number }>
) {
  if (pts.length < 3) return;
  const n = pts.length;
  const startMidX = (pts[n - 1].x + pts[0].x) / 2;
  const startMidY = (pts[n - 1].y + pts[0].y) / 2;
  ctx.moveTo(startMidX, startMidY);
  for (let i = 0; i < n; i++) {
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    const midX = (cur.x + next.x) / 2;
    const midY = (cur.y + next.y) / 2;
    ctx.quadraticCurveTo(cur.x, cur.y, midX, midY);
  }
  ctx.closePath();
}

function buildFaceOvalPoints(
  pts: NormalizedPoint[],
  w: number,
  h: number
): Array<{ x: number; y: number }> {
  const px = (i: number) => ({ x: pts[i].x * w, y: pts[i].y * h });
  const jaw = Array.from({ length: 17 }, (_, i) => px(i));
  // Estimate forehead arch smoothly above eyebrows (17..26) using eye-to-chin height
  const browMidY = ((pts[19].y + pts[24].y) / 2) * h;
  const chinY = pts[8].y * h;
  const foreheadHeight = (chinY - browMidY) * 0.42;
  const leftTemple = px(0);
  const rightTemple = px(16);
  const browRight = { x: pts[24].x * w, y: browMidY - foreheadHeight * 0.88 };
  const topCenter = {
    x: ((pts[21].x + pts[22].x) / 2) * w,
    y: browMidY - foreheadHeight,
  };
  const browLeft = { x: pts[19].x * w, y: browMidY - foreheadHeight * 0.88 };

  return [
    ...jaw,
    { x: rightTemple.x, y: (rightTemple.y + browRight.y) / 2 },
    browRight,
    topCenter,
    browLeft,
    { x: leftTemple.x, y: (leftTemple.y + browLeft.y) / 2 },
  ];
}

function drawEyeMakeup68(
  ctx: CanvasRenderingContext2D,
  upperEyePts: Array<{ x: number; y: number }>,
  browPts: Array<{ x: number; y: number }>,
  isLeftEye: boolean,
  eyeshadowHex: string,
  eyeLinerHex: string
) {
  if (upperEyePts.length < 4 || browPts.length < 5) return;
  const outer = isLeftEye ? upperEyePts[0] : upperEyePts[3];
  const inner = isLeftEye ? upperEyePts[3] : upperEyePts[0];
  const eyeCenterX = (outer.x + inner.x) / 2;
  const eyeCenterY = (upperEyePts[1].y + upperEyePts[2].y) / 2;
  const eyeW = Math.hypot(outer.x - inner.x, outer.y - inner.y);
  const browCenterY = browPts.reduce((s, p) => s + p.y, 0) / browPts.length;
  const lidSpace = Math.max(4, eyeCenterY - browCenterY);

  // 1. Very subtle eyeshadow tint tucked close to upper lash crease
  ctx.save();
  const shadowCx = eyeCenterX;
  const shadowCy = eyeCenterY - lidSpace * 0.14;
  const rx = eyeW * 0.52;
  const ry = Math.min(eyeW * 0.2, lidSpace * 0.34);
  ctx.translate(shadowCx, shadowCy);
  ctx.scale(1, ry / Math.max(1, rx));
  const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
  grad.addColorStop(0, rgba(eyeshadowHex, 0.18));
  grad.addColorStop(0.65, rgba(eyeshadowHex, 0.08));
  grad.addColorStop(1, rgba(eyeshadowHex, 0));
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Clean tightline along upper lash points only (no protruding wing)
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.strokeStyle = rgba(eyeLinerHex, 0.42);
  ctx.lineWidth = Math.max(1.0, Math.min(2.2, eyeW * 0.042));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(upperEyePts[0].x, upperEyePts[0].y);
  ctx.quadraticCurveTo(
    upperEyePts[1].x,
    upperEyePts[1].y,
    (upperEyePts[1].x + upperEyePts[2].x) / 2,
    (upperEyePts[1].y + upperEyePts[2].y) / 2
  );
  ctx.quadraticCurveTo(upperEyePts[2].x, upperEyePts[2].y, upperEyePts[3].x, upperEyePts[3].y);
  ctx.stroke();
  ctx.restore();
}

function drawBlush68(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  tilt: number,
  blushHex: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.scale(1.15, 0.82);

  const g1 = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
  g1.addColorStop(0, rgba(blushHex, 0.18));
  g1.addColorStop(0.55, rgba(blushHex, 0.08));
  g1.addColorStop(1, rgba(blushHex, 0));

  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = g1;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  const g2 = ctx.createRadialGradient(0, 0, r * 0.05, 0, 0, r * 0.8);
  g2.addColorStop(0, rgba(blushHex, 0.12));
  g2.addColorStop(1, rgba(blushHex, 0));
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = g2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function traceLipContourWithCorners(
  ctx: CanvasRenderingContext2D,
  pts: Array<{ x: number; y: number }>,
  cornerBIdx: number
) {
  if (pts.length < 6) return;
  ctx.moveTo(pts[0].x, pts[0].y);
  // Upper curve: 0 -> cornerBIdx
  for (let i = 1; i < cornerBIdx; i++) {
    const cur = pts[i];
    const next = pts[i + 1];
    if (i === cornerBIdx - 1) {
      ctx.quadraticCurveTo(cur.x, cur.y, next.x, next.y);
    } else {
      ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) / 2, (cur.y + next.y) / 2);
    }
  }
  // Lower curve: cornerBIdx -> 0
  for (let i = cornerBIdx + 1; i < pts.length; i++) {
    const cur = pts[i];
    const next = i === pts.length - 1 ? pts[0] : pts[i + 1];
    if (i === pts.length - 1) {
      ctx.quadraticCurveTo(cur.x, cur.y, next.x, next.y);
    } else {
      ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) / 2, (cur.y + next.y) / 2);
    }
  }
  ctx.closePath();
}

function drawLipColor68(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  outerPts: Array<{ x: number; y: number }>,
  innerPts: Array<{ x: number; y: number }>,
  lipHex: string
) {
  if (outerPts.length < 12) return;
  const lipWidth = Math.hypot(outerPts[6].x - outerPts[0].x, outerPts[6].y - outerPts[0].y);

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = canvasW;
  maskCanvas.height = canvasH;
  const mctx = maskCanvas.getContext('2d');
  if (!mctx) return;

  mctx.save();
  if ('filter' in mctx) {
    mctx.filter = `blur(${Math.max(0.7, lipWidth * 0.012)}px)`;
  }
  mctx.fillStyle = lipHex;
  mctx.beginPath();
  // Outer lips: corner 0 (48) .. corner 6 (54) .. 11 (59)
  traceLipContourWithCorners(mctx, outerPts, 6);
  // Inner mouth opening: corner 0 (60) .. corner 4 (64) .. 7 (67)
  if (innerPts.length >= 8) {
    traceLipContourWithCorners(mctx, innerPts, 4);
  }
  mctx.fill('evenodd');
  mctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.28;
  ctx.drawImage(maskCanvas, 0, 0);

  ctx.globalCompositeOperation = 'color';
  ctx.globalAlpha = 0.36;
  ctx.drawImage(maskCanvas, 0, 0);

  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha = 0.14;
  ctx.drawImage(maskCanvas, 0, 0);

  // Subtle natural satin highlight on lower lip center
  const lowerCenter = outerPts[9];
  const innerLower = innerPts.length >= 7 ? innerPts[6] : outerPts[9];
  const sheenX = (lowerCenter.x + innerLower.x) / 2;
  const sheenY = (lowerCenter.y + innerLower.y) / 2;
  const sheenRx = Math.max(4, lipWidth * 0.16);
  const sheenRy = Math.max(2, lipWidth * 0.045);

  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 1;
  const sheen = ctx.createRadialGradient(sheenX, sheenY, 1, sheenX, sheenY, sheenRx);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(sheenX, sheenY, sheenRx, sheenRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export async function renderVirtualMakeupLook(params: {
  photoUrl: string;
  makeupMatches: MatchedMakeupProduct[];
  season: SeasonName;
  landmarks?: FacialLandmarksNormalized;
}): Promise<string | null> {
  const [img, lm68] = await Promise.all([
    loadImage(params.photoUrl),
    detectFaceLandmarks68(params.photoUrl),
  ]);

  if (!img) return null;

  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const maxSide = 768;
  const scale = Math.min(1, maxSide / Math.max(iw, ih));
  const w = Math.max(120, Math.round(iw * scale));
  const h = Math.max(120, Math.round(ih * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, w, h);

  const palette = getVirtualMakeupPalette(params.makeupMatches, params.season);

  // Prefer exact 68-point neural landmarks so makeup hugs the real eyes, cheeks, and lips!
  if (lm68 && lm68.points.length >= 68) {
    const pts = lm68.points;
    const toPx = (i: number) => ({ x: pts[i].x * w, y: pts[i].y * h });

    const facePolygon = buildFaceOvalPoints(pts, w, h);
    const leftEyeCenter = {
      x: ((pts[36].x + pts[39].x) / 2) * w,
      y: ((pts[37].y + pts[40].y) / 2) * h,
    };
    const rightEyeCenter = {
      x: ((pts[42].x + pts[45].x) / 2) * w,
      y: ((pts[43].y + pts[46].y) / 2) * h,
    };
    const interEyeDist = Math.hypot(
      rightEyeCenter.x - leftEyeCenter.x,
      rightEyeCenter.y - leftEyeCenter.y
    );

    // 1. Complexion & Blush clipped strictly inside actual face boundary
    ctx.save();
    ctx.beginPath();
    traceSmoothClosedLoop(ctx, facePolygon);
    ctx.clip();

    // Subtle complexion evening veil (Wajah / Base)
    const noseBridge = toPx(28);
    const faceR = Math.max(40, interEyeDist * 1.55);
    const faceGlow = ctx.createRadialGradient(
      noseBridge.x,
      noseBridge.y,
      faceR * 0.15,
      noseBridge.x,
      noseBridge.y,
      faceR
    );
    faceGlow.addColorStop(0, rgba(palette.baseHex, 0.08));
    faceGlow.addColorStop(0.7, rgba(palette.baseHex, 0.04));
    faceGlow.addColorStop(1, rgba(palette.baseHex, 0));
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle = faceGlow;
    ctx.fillRect(0, 0, w, h);

    // Cheekbone Blush (Pipi) centered cleanly on cheekbone apple (away from under-eye)
    const p2 = toPx(2);
    const p31 = toPx(31);
    const p41 = toPx(41);
    const leftCheek = {
      x: p2.x * 0.46 + p31.x * 0.2 + p41.x * 0.34,
      y: p2.y * 0.44 + p31.y * 0.24 + p41.y * 0.32 + interEyeDist * 0.05,
    };

    const p14 = toPx(14);
    const p35 = toPx(35);
    const p46 = toPx(46);
    const rightCheek = {
      x: p14.x * 0.46 + p35.x * 0.2 + p46.x * 0.34,
      y: p14.y * 0.44 + p35.y * 0.24 + p46.y * 0.32 + interEyeDist * 0.05,
    };

    const blushRadius = Math.max(16, interEyeDist * 0.3);
    drawBlush68(ctx, leftCheek.x, leftCheek.y, blushRadius, -0.26, palette.blushHex);
    drawBlush68(ctx, rightCheek.x, rightCheek.y, blushRadius, 0.26, palette.blushHex);
    ctx.restore();

    // 2. Eye Makeup (upper lid eyeshadow + fine upper lash-line liner)
    drawEyeMakeup68(
      ctx,
      [36, 37, 38, 39].map(toPx),
      [17, 18, 19, 20, 21].map(toPx),
      true,
      palette.eyeshadowHex,
      palette.eyeLinerHex
    );
    drawEyeMakeup68(
      ctx,
      [42, 43, 44, 45].map(toPx),
      [22, 23, 24, 25, 26].map(toPx),
      false,
      palette.eyeshadowHex,
      palette.eyeLinerHex
    );

    // 3. Exact Lip Color (outer 48..59 minus inner mouth opening 60..67)
    drawLipColor68(
      ctx,
      w,
      h,
      Array.from({ length: 12 }, (_, k) => toPx(48 + k)),
      Array.from({ length: 8 }, (_, k) => toPx(60 + k)),
      palette.lipHex
    );

    return canvas.toDataURL('image/jpeg', 0.92);
  }

  // Only if explicit server landmarks were provided (no blind hardcoded guesses onto clothes!)
  if (params.landmarks) {
    const lm = params.landmarks;
    const toX = (n: number) => (n / 1000) * w;
    const toY = (n: number) => (n / 1000) * h;

    drawBlush68(
      ctx,
      toX(lm.left_cheek.cx),
      toY(lm.left_cheek.cy),
      toX(lm.left_cheek.r),
      -0.25,
      palette.blushHex
    );
    drawBlush68(
      ctx,
      toX(lm.right_cheek.cx),
      toY(lm.right_cheek.cy),
      toX(lm.right_cheek.r),
      0.25,
      palette.blushHex
    );
    return canvas.toDataURL('image/jpeg', 0.92);
  }

  // Never draw misplaced makeup if no face could be detected
  return null;
}
