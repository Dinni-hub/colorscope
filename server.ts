import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const VALID_SEASONS = [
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
] as const;

interface MakeupCandidate {
  category: string;
  brand: string;
  product_name: string;
  shade_name: string;
  shade_hex: string;
  seasons: string;
  undertone: string;
  price: number;
  shopee_url: string;
  image_url?: string;
}

interface OutfitCandidate {
  category: string;
  name: string;
  brand: string;
  color_name: string;
  color_hex: string;
  seasons: string;
  occasions: string;
  price: number;
  shopee_url: string;
  image_url?: string;
}

interface StylistRequestBody {
  photoDataUrl?: string;
  occasion: string;
  occasionLabel: string;
  undertone: string;
  season: string;
  faceShape?: string;
  budgetTierLabel: string;
  makeupCandidates: MakeupCandidate[];
  outfitCandidates: OutfitCandidate[];
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseDataUrl(dataUrl?: string): { mimeType: string; data: string } | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  return {
    mimeType: match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase(),
    data: match[2],
  };
}

function normalizeFaceShape(raw: string): 'Oval' | 'Bulat' | 'Persegi' | 'Hati' | 'Lonjong' {
  const s = (raw || '').toLowerCase().trim();
  if (s.includes('bulat') || s.includes('round')) return 'Bulat';
  if (s.includes('persegi') || s.includes('kotak') || s.includes('square')) return 'Persegi';
  if (s.includes('hati') || s.includes('heart')) return 'Hati';
  if (s.includes('lonjong') || s.includes('oblong') || s.includes('panjang')) return 'Lonjong';
  return 'Oval';
}

function normalizeUndertone(raw: string): 'Cool' | 'Warm' | 'Neutral' {
  const s = (raw || '').toLowerCase().trim();
  if (s.includes('cool') || s.includes('dingin') || s.includes('sejuk')) return 'Cool';
  if (s.includes('warm') || s.includes('hangat')) return 'Warm';
  return 'Neutral';
}

function normalizeContrast(raw: string): 'rendah' | 'sedang' | 'tinggi' {
  const s = (raw || '').toLowerCase().trim();
  if (s.includes('rendah') || s.includes('low')) return 'rendah';
  if (s.includes('tinggi') || s.includes('high')) return 'tinggi';
  return 'sedang';
}

function normalizeSeason(raw: string): (typeof VALID_SEASONS)[number] {
  const s = (raw || '').toLowerCase().trim();
  const exact = VALID_SEASONS.find((item) => item.toLowerCase() === s);
  if (exact) return exact;
  const partial = VALID_SEASONS.find((item) => s.includes(item.toLowerCase()));
  if (partial) return partial;
  if (s.includes('winter')) return 'True Winter';
  if (s.includes('spring')) return 'True Spring';
  if (s.includes('autumn')) return 'Soft Autumn';
  return 'Soft Summer';
}

function normalizeSkinDepth(raw: string): 'Kuning langsat' | 'Sawo matang' | 'Gelap' {
  const s = (raw || '').toLowerCase().trim();
  if (s.includes('gelap') || s.includes('dark') || s.includes('deep')) return 'Gelap';
  if (s.includes('sawo') || s.includes('tan') || s.includes('medium')) return 'Sawo matang';
  return 'Kuning langsat';
}

function normalizeHex(raw: unknown, fallback = '#D7A484'): string {
  const s = String(raw || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s;
  return fallback;
}

function clampCoord(val: unknown, fallback: number, min = 0, max = 1000): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function clampConfidence(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 82;
  // Analisis foto kamera tidak pernah mutlak 100% karena faktor pencahayaan & white balance
  return Math.max(45, Math.min(94, Math.round(n)));
}

function formatOccasionJudul(occasion: string, occasionLabel: string): string {
  const map: Record<string, string> = {
    Party: 'Berpesta',
    Daily: 'Santai Harian',
    Ngampus: 'Ngampus Segar',
    Professional: 'Tampil Profesional',
    'Date night': 'Kencan Malam',
    Vacation: 'Staycation & Liburan',
    Wedding: 'Kondangan Elegan',
  };
  return map[occasion] || occasionLabel || occasion;
}

function groundMakeupItems(
  rawItems: Array<Record<string, unknown>>,
  candidates: MakeupCandidate[]
) {
  return rawItems.map((item) => {
    const jenis = String(item.jenis || '').trim() || 'makeup';
    const nama = String(item.nama || '').trim();
    const merek = String(item.merek || '').trim();
    const shade = String(item.shade || '').trim();

    if (
      !nama ||
      nama.toLowerCase().includes('belum tersedia') ||
      merek.toLowerCase().includes('belum tersedia')
    ) {
      return {
        jenis,
        nama: 'belum tersedia',
        merek: 'belum tersedia',
        shade: 'belum tersedia',
        hex: '#D8D0E5',
        harga: 0,
        link: '',
        gambar_url: '',
      };
    }

    const found =
      candidates.find((c) => {
        const fullName = `${c.brand} ${c.product_name}`.toLowerCase();
        const targetName = nama.toLowerCase();
        const sameProduct =
          c.product_name.toLowerCase() === targetName ||
          fullName === targetName ||
          c.product_name.toLowerCase().includes(targetName) ||
          targetName.includes(c.product_name.toLowerCase());
        const sameShade =
          !shade ||
          c.shade_name.toLowerCase().includes(shade.toLowerCase()) ||
          shade.toLowerCase().includes(c.shade_name.toLowerCase());
        return sameProduct && sameShade;
      }) ||
      candidates.find((c) => {
        const targetName = nama.toLowerCase();
        return (
          c.product_name.toLowerCase().includes(targetName) ||
          targetName.includes(c.product_name.toLowerCase())
        );
      });

    if (!found) {
      return {
        jenis,
        nama: 'belum tersedia',
        merek: 'belum tersedia',
        shade: 'belum tersedia',
        hex: '#D8D0E5',
        harga: 0,
        link: '',
        gambar_url: '',
      };
    }

    return {
      jenis,
      nama: found.product_name,
      merek: found.brand,
      shade: found.shade_name,
      hex: found.shade_hex || '#D89CA8',
      harga: found.price || 0,
      link: found.shopee_url || '',
      gambar_url: found.image_url || '',
    };
  });
}

function groundOutfitItems(
  rawItems: Array<Record<string, unknown>>,
  candidates: OutfitCandidate[]
) {
  return rawItems.map((item) => {
    const jenis = String(item.jenis || '').trim() || 'busana';
    const nama = String(item.nama || '').trim();
    const merek = String(item.merek || '').trim();

    if (!nama || nama.toLowerCase().includes('belum tersedia')) {
      return {
        jenis,
        nama: 'belum tersedia',
        merek: 'belum tersedia',
        warna: 'belum tersedia',
        hex: '#D8D0E5',
        harga: 0,
        link: '',
        gambar_url: '',
      };
    }

    const found = candidates.find((c) => {
      const targetName = nama.toLowerCase();
      return (
        c.name.toLowerCase() === targetName ||
        c.name.toLowerCase().includes(targetName) ||
        targetName.includes(c.name.toLowerCase())
      );
    });

    if (!found) {
      return {
        jenis,
        nama: 'belum tersedia',
        merek: 'belum tersedia',
        warna: 'belum tersedia',
        hex: '#D8D0E5',
        harga: 0,
        link: '',
        gambar_url: '',
      };
    }

    return {
      jenis,
      nama: found.name,
      merek: found.brand || merek || '-',
      warna: found.color_name,
      hex: found.color_hex || '#D8D0E5',
      harga: found.price || 0,
      link: found.shopee_url || '',
      gambar_url: found.image_url || '',
    };
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // PROMPT A: Analisis warna & bentuk wajah otomatis (gemini-4-hydrogen)
  app.post('/api/analyze-face', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error: 'GEMINI_API_KEY belum tersedia di server.',
        });
        return;
      }

      const body = req.body as { photoDataUrl?: string };
      const imagePart = parseDataUrl(body.photoDataUrl);
      if (!imagePart) {
        res.status(400).json({
          error: 'Foto pengguna wajib dilampirkan untuk analisis wajah & warna.',
        });
        return;
      }

      const promptA = `Kamu adalah analis warna, tone kulit, dan fitur wajah untuk aplikasi Color Scope. Analisis foto pengguna yang terlampir dengan cermat dan jujur.

LAKUKAN:
1. Bentuk wajah: tentukan satu dari oval / bulat / persegi / hati / lonjong, berdasarkan proporsi dahi, tulang pipi, rahang, dan panjang wajah yang terlihat.
2. Tone kulit (skin_depth): amati HANYA kulit wajah terbuka (dahi, pipi, dagu) sambil mengabaikan warna hijab, rambut, pakaian, dan latar belakang. Pilih satu yang paling sesuai dengan kulit asli pengguna (kompensasi bila ada cahaya lampu kuning/dingin): "Kuning langsat", "Sawo matang", atau "Gelap". Sertakan perkiraan warna kulit natural dalam format hex (#RRGGBB).
3. Undertone kulit (cool / warm / neutral), tingkat kontras (rendah / sedang / tinggi), dan season dari 12 season (Light Spring, True Spring, Warm Spring, Light Summer, True Summer, Soft Summer, Soft Autumn, True Autumn, Deep Autumn, True Winter, Deep Winter, Bright Winter).
4. Beri tingkat keyakinan realistis (45-94) untuk setiap hasil. JANGAN pernah memberi 100 karena analisis foto selalu dipengaruhi kamera & pencahayaan.
5. Koordinat fitur wajah (skala normalisasi 0 sampai 1000 dari kiri-atas gambar) agar simulasi makeup jatuh tepat di wajah pengguna:
   - face_box: ymin, xmin, ymax, xmax
   - left_eye & right_eye (kiri/kanan dari sudut pandang gambar): cx, cy, w, h
   - left_cheek & right_cheek (area tulang pipi untuk blush): cx, cy, r
   - lips (area bibir lengkap): cx, cy, w, h

ATURAN:
- Nilai hanya dari fitur yang terlihat. Jangan menebak usia, ras, atau menilai fisik secara negatif.
- Jika foto tidak memadai (wajah miring jauh, sangat gelap, tertutup rambut/filter berat, pencahayaan berwarna mencolok), JANGAN menebak. Kembalikan "foto_perlu_diulang": true beserta alasannya dan saran perbaikan (hadap depan, cahaya alami, tanpa filter, rambut dari wajah).
- Jelaskan alasan tiap hasil dalam 1 kalimat Bahasa Indonesia.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [{ inlineData: imagePart }, { text: promptA }],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              foto_perlu_diulang: { type: Type.BOOLEAN },
              alasan_ulang: { type: Type.STRING },
              bentuk_wajah: {
                type: Type.OBJECT,
                properties: {
                  hasil: { type: Type.STRING },
                  keyakinan: { type: Type.NUMBER },
                  alasan: { type: Type.STRING },
                },
                required: ['hasil', 'keyakinan', 'alasan'],
              },
              skin_depth: {
                type: Type.OBJECT,
                properties: {
                  hasil: { type: Type.STRING },
                  keyakinan: { type: Type.NUMBER },
                  alasan: { type: Type.STRING },
                  skin_hex: { type: Type.STRING },
                },
                required: ['hasil', 'keyakinan', 'alasan', 'skin_hex'],
              },
              undertone: {
                type: Type.OBJECT,
                properties: {
                  hasil: { type: Type.STRING },
                  keyakinan: { type: Type.NUMBER },
                  alasan: { type: Type.STRING },
                },
                required: ['hasil', 'keyakinan', 'alasan'],
              },
              kontras: {
                type: Type.OBJECT,
                properties: {
                  hasil: { type: Type.STRING },
                  keyakinan: { type: Type.NUMBER },
                },
                required: ['hasil', 'keyakinan'],
              },
              season: {
                type: Type.OBJECT,
                properties: {
                  hasil: { type: Type.STRING },
                  keyakinan: { type: Type.NUMBER },
                  alasan: { type: Type.STRING },
                },
                required: ['hasil', 'keyakinan', 'alasan'],
              },
              landmarks: {
                type: Type.OBJECT,
                properties: {
                  face_box: {
                    type: Type.OBJECT,
                    properties: {
                      ymin: { type: Type.NUMBER },
                      xmin: { type: Type.NUMBER },
                      ymax: { type: Type.NUMBER },
                      xmax: { type: Type.NUMBER },
                    },
                    required: ['ymin', 'xmin', 'ymax', 'xmax'],
                  },
                  left_eye: {
                    type: Type.OBJECT,
                    properties: {
                      cx: { type: Type.NUMBER },
                      cy: { type: Type.NUMBER },
                      w: { type: Type.NUMBER },
                      h: { type: Type.NUMBER },
                    },
                    required: ['cx', 'cy', 'w', 'h'],
                  },
                  right_eye: {
                    type: Type.OBJECT,
                    properties: {
                      cx: { type: Type.NUMBER },
                      cy: { type: Type.NUMBER },
                      w: { type: Type.NUMBER },
                      h: { type: Type.NUMBER },
                    },
                    required: ['cx', 'cy', 'w', 'h'],
                  },
                  left_cheek: {
                    type: Type.OBJECT,
                    properties: {
                      cx: { type: Type.NUMBER },
                      cy: { type: Type.NUMBER },
                      r: { type: Type.NUMBER },
                    },
                    required: ['cx', 'cy', 'r'],
                  },
                  right_cheek: {
                    type: Type.OBJECT,
                    properties: {
                      cx: { type: Type.NUMBER },
                      cy: { type: Type.NUMBER },
                      r: { type: Type.NUMBER },
                    },
                    required: ['cx', 'cy', 'r'],
                  },
                  lips: {
                    type: Type.OBJECT,
                    properties: {
                      cx: { type: Type.NUMBER },
                      cy: { type: Type.NUMBER },
                      w: { type: Type.NUMBER },
                      h: { type: Type.NUMBER },
                    },
                    required: ['cx', 'cy', 'w', 'h'],
                  },
                },
                required: [
                  'face_box',
                  'left_eye',
                  'right_eye',
                  'left_cheek',
                  'right_cheek',
                  'lips',
                ],
              },
            },
            required: [
              'foto_perlu_diulang',
              'alasan_ulang',
              'bentuk_wajah',
              'skin_depth',
              'undertone',
              'kontras',
              'season',
              'landmarks',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        foto_perlu_diulang?: boolean;
        alasan_ulang?: string;
        bentuk_wajah?: { hasil?: string; keyakinan?: number; alasan?: string };
        skin_depth?: { hasil?: string; keyakinan?: number; alasan?: string; skin_hex?: string };
        undertone?: { hasil?: string; keyakinan?: number; alasan?: string };
        kontras?: { hasil?: string; keyakinan?: number };
        season?: { hasil?: string; keyakinan?: number; alasan?: string };
        landmarks?: {
          face_box?: { ymin?: number; xmin?: number; ymax?: number; xmax?: number };
          left_eye?: { cx?: number; cy?: number; w?: number; h?: number };
          right_eye?: { cx?: number; cy?: number; w?: number; h?: number };
          left_cheek?: { cx?: number; cy?: number; r?: number };
          right_cheek?: { cx?: number; cy?: number; r?: number };
          lips?: { cx?: number; cy?: number; w?: number; h?: number };
        };
      };

      const lm = parsed.landmarks;
      const safeLandmarks = lm
        ? {
            face_box: {
              ymin: clampCoord(lm.face_box?.ymin, 160),
              xmin: clampCoord(lm.face_box?.xmin, 240),
              ymax: clampCoord(lm.face_box?.ymax, 820),
              xmax: clampCoord(lm.face_box?.xmax, 760),
            },
            left_eye: {
              cx: clampCoord(lm.left_eye?.cx, 405),
              cy: clampCoord(lm.left_eye?.cy, 415),
              w: clampCoord(lm.left_eye?.w, 95, 20, 300),
              h: clampCoord(lm.left_eye?.h, 45, 10, 200),
            },
            right_eye: {
              cx: clampCoord(lm.right_eye?.cx, 595),
              cy: clampCoord(lm.right_eye?.cy, 415),
              w: clampCoord(lm.right_eye?.w, 95, 20, 300),
              h: clampCoord(lm.right_eye?.h, 45, 10, 200),
            },
            left_cheek: {
              cx: clampCoord(lm.left_cheek?.cx, 355),
              cy: clampCoord(lm.left_cheek?.cy, 535),
              r: clampCoord(lm.left_cheek?.r, 75, 20, 250),
            },
            right_cheek: {
              cx: clampCoord(lm.right_cheek?.cx, 645),
              cy: clampCoord(lm.right_cheek?.cy, 535),
              r: clampCoord(lm.right_cheek?.r, 75, 20, 250),
            },
            lips: {
              cx: clampCoord(lm.lips?.cx, 500),
              cy: clampCoord(lm.lips?.cy, 650),
              w: clampCoord(lm.lips?.w, 155, 40, 400),
              h: clampCoord(lm.lips?.h, 62, 15, 250),
            },
          }
        : undefined;

      res.json({
        foto_perlu_diulang: Boolean(parsed.foto_perlu_diulang),
        alasan_ulang: String(parsed.alasan_ulang || '').trim(),
        bentuk_wajah: {
          hasil: normalizeFaceShape(parsed.bentuk_wajah?.hasil || 'oval'),
          keyakinan: clampConfidence(parsed.bentuk_wajah?.keyakinan),
          alasan:
            String(parsed.bentuk_wajah?.alasan || '').trim() ||
            'Proporsi dahi, tulang pipi, dan rahang tampak seimbang.',
        },
        skin_depth: {
          hasil: normalizeSkinDepth(parsed.skin_depth?.hasil || 'Sawo matang'),
          keyakinan: clampConfidence(parsed.skin_depth?.keyakinan),
          alasan:
            String(parsed.skin_depth?.alasan || '').trim() ||
            'Diamati dari kecerahan kulit area pipi dan dahi pada cahaya foto.',
          skin_hex: normalizeHex(parsed.skin_depth?.skin_hex, '#D2A184'),
        },
        undertone: {
          hasil: normalizeUndertone(parsed.undertone?.hasil || 'neutral'),
          keyakinan: clampConfidence(parsed.undertone?.keyakinan),
          alasan:
            String(parsed.undertone?.alasan || '').trim() ||
            'Rona kulit terlihat selaras dengan undertone tersebut pada pencahayaan alami.',
        },
        kontras: {
          hasil: normalizeContrast(parsed.kontras?.hasil || 'sedang'),
          keyakinan: clampConfidence(parsed.kontras?.keyakinan),
        },
        season: {
          hasil: normalizeSeason(parsed.season?.hasil || 'Soft Summer'),
          keyakinan: clampConfidence(parsed.season?.keyakinan),
          alasan:
            String(parsed.season?.alasan || '').trim() ||
            'Tingkat kontras dan rona kulit selaras dengan spektrum warna season ini.',
        },
        landmarks: safeLandmarks,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal menganalisis foto';
      res.status(500).json({ error: message });
    }
  });

  // STYLIST AI EXPLANATION & DATABASE SELECTION (gemini-4-hydrogen)
  app.post('/api/stylist', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error: 'GEMINI_API_KEY belum terpasang di server. Periksa panel Settings > Secrets.',
        });
        return;
      }

      const body = req.body as StylistRequestBody;
      const occasion = body.occasion || 'Daily';
      const occasionLabel = body.occasionLabel || occasion;
      const undertone = body.undertone || 'Neutral';
      const season = body.season || 'Soft Summer';
      const faceShape = body.faceShape || 'Oval';
      const budgetTierLabel = body.budgetTierLabel || 'hemat (< Rp100rb)';
      const makeupCandidates = Array.isArray(body.makeupCandidates)
        ? body.makeupCandidates.slice(0, 24)
        : [];
      const outfitCandidates = Array.isArray(body.outfitCandidates)
        ? body.outfitCandidates.slice(0, 24)
        : [];

      const databasePayload = {
        makeup: makeupCandidates,
        outfit: outfitCandidates,
      };

      const promptText = `Kamu adalah stylist AI KHUSUS WANITA untuk aplikasi Color Scope. Jawab dalam Bahasa Indonesia yang hangat dan ringkas. Gunakan HANYA nama "Color Scope" (jangan menyebut nama aplikasi lain). Aplikasi ini khusus wanita — JANGAN pernah merekomendasikan outfit, celana, kemeja, sepatu, atau gaya rambut pria.

INPUT:
- Foto pengguna: ${body.photoDataUrl ? '(terlampir)' : '(gunakan profil warna)'}
- Acara: ${occasionLabel} (${occasion})
- Bentuk wajah terdeteksi: ${faceShape}
- Undertone: ${undertone}, Season: ${season}
- Anggaran per item: ${budgetTierLabel}
- DATABASE_PRODUK: ${JSON.stringify(databasePayload)}

TUGAS:
1. ANALISIS SINGKAT (maks. 3 kalimat): sebut undertone ${undertone}, season ${season}, dan bentuk wajah ${faceShape}, lalu jelaskan kenapa warna dan gaya yang dipilih cocok untuk ${occasionLabel}. Jangan menilai fisik secara negatif dan jangan menyebut usia atau ras.
2. RAMBUT: berikan nama gaya rambut wanita yang cocok untuk wajah ${faceShape} serta 1 kalimat alasannya.
3. LANGKAH RIASAN (5-7 langkah singkat): sebutkan langkah aplikasi memakai nama produk & shade NYATA yang ada di DATABASE_PRODUK.
4. OUTFIT ALASAN: berikan 1 alasan singkat per jenis item outfit wanita (atasan, bawahan/dress, tas, sepatu_sandal) mengapa cocok untuk ${occasionLabel} dan season ${season}.
5. KETERANGAN CARD (1 paragraf dipisah tanda "|"): Gaya rambut ... | Riasan ... | Busana ...
6. REKOMENDASI PRODUK: pilih HANYA dari DATABASE_PRODUK, jangan mengarang produk, merek, harga, atau link.
   - Makeup: 1 foundation/cushion, 1 blush, 1 lipstik (shade sesuai ${season}).
   - Outfit: 1 outfit wanita lengkap (atasan + bawahan atau dress, tas, alas kaki) dari acara ${occasionLabel}.
   - Jika tidak ada produk yang cocok di database, tulis "belum tersedia" (jangan menebak).

Gunakan "judul": "${formatOccasionJudul(occasion, occasionLabel)}".`;

      const imagePart = parseDataUrl(body.photoDataUrl);
      const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];
      if (imagePart) {
        parts.push({ inlineData: imagePart });
      }
      parts.push({ text: promptText });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              judul: { type: Type.STRING },
              analisis: { type: Type.STRING },
              keterangan: { type: Type.STRING },
              rambut_nama: { type: Type.STRING },
              rambut_alasan: { type: Type.STRING },
              riasan_langkah: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              outfit_alasan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    jenis: { type: Type.STRING },
                    alasan: { type: Type.STRING },
                  },
                  required: ['jenis', 'alasan'],
                },
              },
              produk_makeup: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    jenis: { type: Type.STRING },
                    nama: { type: Type.STRING },
                    merek: { type: Type.STRING },
                    shade: { type: Type.STRING },
                    hex: { type: Type.STRING },
                    harga: { type: Type.NUMBER },
                    link: { type: Type.STRING },
                  },
                  required: ['jenis', 'nama', 'merek', 'shade', 'hex', 'harga', 'link'],
                },
              },
              produk_outfit: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    jenis: { type: Type.STRING },
                    nama: { type: Type.STRING },
                    merek: { type: Type.STRING },
                    warna: { type: Type.STRING },
                    hex: { type: Type.STRING },
                    harga: { type: Type.NUMBER },
                    link: { type: Type.STRING },
                  },
                  required: ['jenis', 'nama', 'merek', 'warna', 'hex', 'harga', 'link'],
                },
              },
            },
            required: [
              'judul',
              'analisis',
              'keterangan',
              'rambut_nama',
              'rambut_alasan',
              'riasan_langkah',
              'outfit_alasan',
              'produk_makeup',
              'produk_outfit',
            ],
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as {
        judul?: string;
        analisis?: string;
        keterangan?: string;
        rambut_nama?: string;
        rambut_alasan?: string;
        riasan_langkah?: string[];
        outfit_alasan?: Array<{ jenis: string; alasan: string }>;
        produk_makeup?: Array<Record<string, unknown>>;
        produk_outfit?: Array<Record<string, unknown>>;
      };

      const grounded = {
        judul: parsed.judul || formatOccasionJudul(occasion, occasionLabel),
        analisis: parsed.analisis || '',
        keterangan: parsed.keterangan || '',
        rambut_nama: parsed.rambut_nama || '',
        rambut_alasan: parsed.rambut_alasan || '',
        riasan_langkah: Array.isArray(parsed.riasan_langkah) ? parsed.riasan_langkah.slice(0, 7) : [],
        outfit_alasan: Array.isArray(parsed.outfit_alasan) ? parsed.outfit_alasan : [],
        produk_makeup: groundMakeupItems(parsed.produk_makeup || [], makeupCandidates),
        produk_outfit: groundOutfitItems(parsed.produk_outfit || [], outfitCandidates),
      };

      res.json(grounded);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal memproses Stylist AI Color Scope';
      const status =
        message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  // PROMPT B: Image Editing & Flat-lay Generation endpoint
  // Because paid API key setup was declined by user, do not invoke paid image generation models;
  // log clearly and return structured failure so the UI enforces the required error + "Coba lagi"
  // and gray "Foto belum tersedia" placeholder rules without reusing the Sebelum photo.
  app.post('/api/generate-look-images', async (req, res) => {
    const body = req.body as { occasion?: string; season?: string; missingItems?: string[] };
    console.warn(
      `[Color Scope] Prompt B image generation skipped (paid image model API key not enabled). Occasion=${body?.occasion ?? '-'}, Season=${body?.season ?? '-'}, MissingImages=${(body?.missingItems ?? []).length}`
    );
    res.status(402).json({
      error:
        'Pembuatan foto Sesudah, close-up makeup, dan flat-lay produk gagal karena model edit gambar membutuhkan API key berbayar yang belum diaktifkan.',
      code: 'PAID_KEY_REQUIRED',
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Color Scope server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
