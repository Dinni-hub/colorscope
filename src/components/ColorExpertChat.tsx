import React from 'react';
import { CheckCircle2, Loader2, RotateCcw, Send, X } from 'lucide-react';
import {
  BudgetTierId,
  FaceAnalysisResult,
  OccasionId,
  SeasonName,
  SkinToneId,
} from '../types';
import { SEASON_RULES } from '../data/seasonRules';
import { BUDGET_TIERS, OCCASIONS } from '../data/seasons';
import { SKIN_TONE_META } from '../data/colorScopeCsvDatabase';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface ColorExpertChatProps {
  isOpen: boolean;
  onClose: () => void;
  hasAnalyzed: boolean;
  season: SeasonName;
  skinToneId: SkinToneId;
  faceAnalysis: FaceAnalysisResult | null;
  occasion: OccasionId;
  budget: BudgetTierId;
}

export const COLORSCOPE_KONSUL_ICON = '/assets/aistudio/mascot_cheer_1c0c85a0.png';

function cleanMarkdownText(raw: string): string {
  return raw
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

function FormattedModelReply({ text }: { text: string }) {
  const cleaned = cleanMarkdownText(text);
  const blocks = cleaned
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-2.5">
      {blocks.map((block, bIdx) => {
        const lines = block
          .split(/\n/)
          .map((l) => l.trim())
          .filter(Boolean);

        const isListBlock = lines.every((l) =>
          /^([-•*✓✔]|\d+[.)])\s+/.test(l)
        );

        if (isListBlock) {
          return (
            <ul key={bIdx} className="space-y-1.5">
              {lines.map((line, lIdx) => {
                const isCheckItem = /^([-•*✓✔]|\d+[.)])\s+/.test(line);
                const content = line.replace(/^([-•*✓✔]|\d+[.)])\s+/, '').trim();
                const colonIdx = content.indexOf(':');
                const hasLabel = colonIdx > 0 && colonIdx <= 28;
                return (
                  <li key={lIdx} className="flex items-start gap-2">
                    {isCheckItem ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#9B30F0] shrink-0 mt-[3px]" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#9B30F0] shrink-0 mt-[7px]" />
                    )}
                    <span className="flex-1 leading-relaxed">
                      {hasLabel ? (
                        <>
                          <span className="font-semibold text-[#2D1645]">
                            {content.slice(0, colonIdx + 1)}
                          </span>
                          {content.slice(colonIdx + 1)}
                        </>
                      ) : (
                        content
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          );
        }

        // Mixed block: intro line followed by bullet lines
        const hasAnyListLine = lines.some((l) => /^([-•*✓✔]|\d+[.)])\s+/.test(l));
        if (hasAnyListLine) {
          return (
            <div key={bIdx} className="space-y-1.5">
              {lines.map((line, lIdx) => {
                if (/^([-•*✓✔]|\d+[.)])\s+/.test(line)) {
                  const content = line.replace(/^([-•*✓✔]|\d+[.)])\s+/, '').trim();
                  const colonIdx = content.indexOf(':');
                  const hasLabel = colonIdx > 0 && colonIdx <= 28;
                  return (
                    <div key={lIdx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#9B30F0] shrink-0 mt-[3px]" />
                      <span className="flex-1 leading-relaxed">
                        {hasLabel ? (
                          <>
                            <span className="font-semibold text-[#2D1645]">
                              {content.slice(0, colonIdx + 1)}
                            </span>
                            {content.slice(colonIdx + 1)}
                          </>
                        ) : (
                          content
                        )}
                      </span>
                    </div>
                  );
                }
                return (
                  <p key={lIdx} className="leading-relaxed">
                    {line}
                  </p>
                );
              })}
            </div>
          );
        }

        return (
          <p key={bIdx} className="leading-relaxed">
            {lines.join(' ')}
          </p>
        );
      })}
    </div>
  );
}

export const ColorExpertChat: React.FC<ColorExpertChatProps> = ({
  isOpen,
  onClose,
  hasAnalyzed,
  season,
  skinToneId,
  faceAnalysis,
  occasion,
  budget,
}) => {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const scrollEndRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const rule = SEASON_RULES[season];
  const skinMeta = SKIN_TONE_META[skinToneId] ?? SKIN_TONE_META.wheatish_tan;
  const occMeta = OCCASIONS.find((o) => o.id === occasion) ?? OCCASIONS[0];
  const budgetMeta = BUDGET_TIERS.find((b) => b.id === budget) ?? BUDGET_TIERS[0];

  const welcomeMessage = React.useMemo(() => {
    if (hasAnalyzed) {
      return `Halo! Hasilmu ${season} (${rule.undertone}) dengan tone ${skinMeta.label}.\n\nMau tanya pilihan warna baju, outfit, atau makeup untuk acara ${occMeta.label}?`;
    }
    return 'Halo! Aku Ahli Analisis Warna ColorScope.\n\nTanyakan apa saja soal warna kulit, outfit wanita, atau makeup yang cocok untukmu.';
  }, [hasAnalyzed, season, rule.undertone, skinMeta.label, occMeta.label]);

  const quickPrompts = React.useMemo(() => {
    if (hasAnalyzed) {
      return [
        `Warna baju & outfit terbaik untuk ${season} di acara ${occMeta.label}?`,
        `Kenapa warna di daftar hindari kurang cocok untuk ${season}?`,
        `Tips makeup ${rule.makeupIntensity === 'soft' ? 'natural lembut' : 'yang pas'} buat tone ${skinMeta.label}?`,
      ];
    }
    return [
      'Bagaimana cara foto agar analisis warna kulit akurat?',
      'Apa bedanya undertone Cool, Warm, dan Neutral?',
      'Tips memilih warna lipstik untuk kulit sawo matang?',
    ];
  }, [hasAnalyzed, season, occMeta.label, rule.makeupIntensity, skinMeta.label]);

  React.useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  React.useEffect(() => {
    if (isOpen) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 180);
      return () => window.clearTimeout(t);
    }
  }, [isOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setErrorMsg(null);
    setLoading(true);

    try {
      const response = await fetch('/api/color-expert-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
          context: {
            hasAnalyzed,
            season,
            undertone: rule.undertone,
            skinToneLabel: skinMeta.label,
            faceShape: faceAnalysis?.bentuk_wajah.hasil ?? '',
            occasion: occMeta.label,
            budget: budgetMeta.label,
            paletteNames: rule.primaryPalette.map((p) => p.name),
            neutralNames: rule.neutrals.map((p) => p.name),
            avoidNames: rule.avoidColors.map((a) => a.name),
            metals: [rule.metals],
            makeupIntensity: rule.makeupIntensity,
            characterSummary: rule.shortLine,
          },
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        setErrorMsg(
          data.error || 'Maaf, ahli warna sedang tidak dapat dihubungi. Coba lagi ya.'
        );
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply as string,
        },
      ]);
    } catch {
      setErrorMsg('Koneksi terputus. Periksa jaringanmu lalu coba kirim ulang.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2D1645]/35 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:justify-end p-3 sm:p-6"
      data-horizontal-scroll="true"
      onTouchStart={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        aria-label="Chat bersama Ahli Analisis Warna ColorScope"
        className="w-full sm:w-[390px] h-[min(580px,84dvh)] rounded-3xl bg-[#FFFBF9] border border-[#E2CEF9] shadow-[0_20px_50px_rgba(74,37,116,0.28)] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#8D2BE8] via-[#A63EF2] to-[#C254F6] px-4 py-3 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F3E8FF] to-[#FFE2D9] p-0.5 flex items-center justify-center shadow-sm shrink-0 overflow-hidden border border-white/70">
              <img
                src={COLORSCOPE_KONSUL_ICON}
                alt="ColorScope"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight truncate">
                Ahli Analisis Warna
              </p>
              <p className="text-[11px] text-white/90 truncate">
                {hasAnalyzed
                  ? `${season} · ${rule.undertone}`
                  : 'Konsultasi Personal Color ColorScope'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setErrorMsg(null);
                }}
                title="Mulai percakapan baru"
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup chat ahli warna"
              className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3 bg-gradient-to-b from-[#E5D5FA] to-[#D8C1F4]">
          {/* Opening title ("Ask Me About Colors" in Indonesian) */}
          <div className="text-center py-2 px-3 rounded-2xl bg-white/85 border border-[#DFC6FA] shadow-2xs">
            <p className="font-display text-sm sm:text-[15px] font-bold text-[#3B1564]">
              Tanyakan Apa Saja Tentang Warna
            </p>
            <p className="text-[11px] text-[#66468C] mt-0.5">
              Konsultasi personal color, makeup, &amp; outfit khusus untukmu
            </p>
          </div>

          {/* Greeting bubble */}
          <div className="flex items-start gap-2">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#F3E8FF] to-[#FFE2D9] border border-[#E6D5FA] p-0.5 shrink-0 mt-0.5 shadow-xs overflow-hidden">
              <img
                src={COLORSCOPE_KONSUL_ICON}
                alt="Ahli Warna"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-white border border-[#EADCFB] px-3.5 py-2.5 text-xs sm:text-[13px] text-[#351B52] shadow-2xs">
              <FormattedModelReply text={welcomeMessage} />
            </div>
          </div>

          {/* Quick question chips when conversation is empty */}
          {messages.length === 0 && (
            <div className="pl-9 flex flex-wrap gap-1.5">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  disabled={loading}
                  className="text-left text-[11px] font-medium px-3 py-1.5 rounded-2xl bg-[#F5ECFF] hover:bg-[#ECDCFF] text-[#6B21A8] border border-[#E3CEFA] transition cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* History */}
          {messages.map((msg) =>
            msg.role === 'user' ? (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[82%] rounded-2xl rounded-tr-md bg-gradient-to-r from-[#9B30F0] to-[#B446F5] text-white px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-xs whitespace-pre-wrap">
                  {msg.text}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="flex items-start gap-2">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#F3E8FF] to-[#FFE2D9] border border-[#E6D5FA] p-0.5 shrink-0 mt-0.5 shadow-xs overflow-hidden">
                  <img
                    src={COLORSCOPE_KONSUL_ICON}
                    alt="Ahli Warna"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-white border border-[#EADCFB] px-3.5 py-2.5 text-xs sm:text-[13px] text-[#351B52] shadow-2xs">
                  <FormattedModelReply text={msg.text} />
                </div>
              </div>
            )
          )}

          {loading && (
            <div className="flex items-start gap-2">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#F3E8FF] to-[#FFE2D9] border border-[#E6D5FA] p-0.5 shrink-0 mt-0.5 overflow-hidden">
                <img
                  src={COLORSCOPE_KONSUL_ICON}
                  alt="Ahli Warna"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="rounded-2xl rounded-tl-md bg-white border border-[#EADCFB] px-3.5 py-2.5 text-xs text-[#6B5486] inline-flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9B30F0]" />
                Ahli warna sedang menyiapkan saran...
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] text-rose-700">
              {errorMsg}
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="p-2.5 bg-white border-t border-[#EDE0FC] flex items-center gap-2 shrink-0"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tanya soal warna baju, outfit, atau makeup..."
            maxLength={600}
            disabled={loading}
            className="flex-1 rounded-full bg-[#FAF6FF] border border-[#E6D5FA] px-3.5 py-2 text-xs sm:text-sm text-[#2D1645] placeholder:text-[#8E77A8] focus:outline-none focus:border-[#9B30F0] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Kirim pesan"
            className="w-9 h-9 rounded-full bg-gradient-to-r from-[#9B30F0] to-[#C254F6] text-white flex items-center justify-center shadow-sm hover:opacity-95 transition disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </section>
    </div>
  );
};
