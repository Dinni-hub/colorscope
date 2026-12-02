import * as faceapi from '@vladmandic/face-api';

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface DetectedFace68 {
  width: number;
  height: number;
  box: { x: number; y: number; width: number; height: number }; // normalized 0..1
  points: NormalizedPoint[]; // 68 normalized points 0..1
}

let modelsPromise: Promise<void> | null = null;
const detectionCache = new Map<string, DetectedFace68 | null>();

export async function preloadFaceModels(): Promise<void> {
  if (!modelsPromise) {
    modelsPromise = Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
      faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
    ])
      .then(async () => {
        // Warm up TensorFlow.js kernels in background so first photo analysis is instant
        try {
          if (typeof document !== 'undefined') {
            const warmupCanvas = document.createElement('canvas');
            warmupCanvas.width = 64;
            warmupCanvas.height = 64;
            await faceapi.detectSingleFace(
              warmupCanvas,
              new faceapi.TinyFaceDetectorOptions({ inputSize: 128, scoreThreshold: 0.9 })
            );
          }
        } catch {
          // Ignore warmup error
        }
      })
      .catch((err) => {
        modelsPromise = null;
        throw err;
      });
  }
  return modelsPromise;
}

async function ensureModelsLoaded(): Promise<void> {
  return preloadFaceModels();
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

export async function detectFaceLandmarks68(
  photoUrl: string
): Promise<DetectedFace68 | null> {
  if (!photoUrl) return null;
  if (detectionCache.has(photoUrl)) {
    return detectionCache.get(photoUrl) ?? null;
  }

  try {
    const detectTask = (async (): Promise<DetectedFace68 | null> => {
      await ensureModelsLoaded();
      const img = await loadImg(photoUrl);
      if (!img) return null;

      const iw = img.naturalWidth || img.width || 1;
      const ih = img.naturalHeight || img.height || 1;

      // Normalize input canvas to max 512px so both close-ups and waist-up portraits detect accurately
      const maxSide = 512;
      const scale = Math.min(1, maxSide / Math.max(iw, ih));
      const cw = Math.max(64, Math.round(iw * scale));
      const ch = Math.max(64, Math.round(ih * scale));

      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, cw, ch);

      // Fast 320px pass first, fallback to 512px for smaller/waist-up faces
      let result = await faceapi
        .detectSingleFace(
          canvas,
          new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.22 })
        )
        .withFaceLandmarks();

      if (!result) {
        result = await faceapi
          .detectSingleFace(
            canvas,
            new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.14 })
          )
          .withFaceLandmarks();
      }

      if (!result) {
        return null;
      }

      const box = result.detection.box;
      const rawPts = result.landmarks.positions;

      return {
        width: iw,
        height: ih,
        box: {
          x: box.x / cw,
          y: box.y / ch,
          width: box.width / cw,
          height: box.height / ch,
        },
        points: rawPts.map((pt) => ({
          x: pt.x / cw,
          y: pt.y / ch,
        })),
      };
    })();

    const timeoutTask = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), 8000)
    );
    const detected = await Promise.race([detectTask, timeoutTask]);
    if (detected) {
      detectionCache.set(photoUrl, detected);
    }
    return detected;
  } catch (err) {
    console.warn('[Color Scope] 68-point face landmark detection error:', err);
    return null;
  }
}
