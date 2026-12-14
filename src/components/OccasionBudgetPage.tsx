import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BUDGET_TIERS, OCCASIONS } from '../data/seasons';
import { BudgetTierId, OccasionId } from '../types';
import { BudgetIcon, GradientIconBubble, OccasionIcon } from './Icons';

interface OccasionBudgetPageProps {
  selectedOccasion: OccasionId;
  selectedBudget: BudgetTierId;
  onSelectOccasion: (occ: OccasionId) => void;
  onSelectBudget: (b: BudgetTierId) => void;
  onBack: () => void;
  onGoHome: () => void;
  onNext: () => void;
}

export function OccasionBudgetPage({
  selectedOccasion,
  selectedBudget,
  onSelectOccasion,
  onSelectBudget,
  onBack,
  onGoHome,
  onNext,
}: OccasionBudgetPageProps) {
  return (
    <div className="max-w-xl md:max-w-2xl lg:max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col min-h-dvh">
      {/* Top nav */}
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali"
          className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <img
          src="/assets/aistudio/logo_symbol_asli_8556e3c5.png"
          alt="ColorScope"
          className="w-8 h-8 object-contain"
        />
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Kembali ke awal"
          title="Kembali ke halaman awal"
          className="min-w-[40px] min-h-[40px] sm:min-w-[44px] sm:min-h-[44px] inline-flex items-center justify-center rounded-full bg-[#FFFBF9] border border-[#E8D9FB] text-[#4A2574] hover:bg-[#F5EDFF] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Mascot thinking at the top */}
      <div className="flex flex-col items-center text-center mb-6">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-[#F3E8FF] to-[#FFE1D6] border border-[#E8D9FB] flex items-center justify-center mb-3 overflow-hidden">
          <img
            src="/assets/aistudio/mascot_thinking_41f94aa8.png"
            alt="Maskot sedang memilih acara dan budget"
            className="w-28 h-28 sm:w-32 sm:h-32 object-contain"
          />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#2D1645]">
          Mau tampil untuk acara apa?
        </h1>
        <p className="text-sm text-[#5E4878] mt-1">
          Pilih acara dan kisaran budget supaya rekomendasinya pas untukmu.
        </p>
      </div>

      {/* Occasion chips */}
      <div className="mb-6">
        <h2 className="text-sm font-bold text-[#4A2574] mb-3">
          Pilih acara
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
          {OCCASIONS.map((occ) => {
            const active = selectedOccasion === occ.id;
            return (
              <button
                key={occ.id}
                type="button"
                onClick={() => onSelectOccasion(occ.id)}
                className={`min-h-[56px] rounded-2xl p-3 flex items-center gap-2.5 text-left transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#FAF5FF] border-[#9B30F0] shadow-[0_0_0_3px_rgba(155,48,240,0.16)]'
                    : 'bg-[#FFFBF9] border-[#E8D9FB] hover:bg-[#FAF5FF]'
                }`}
              >
                <GradientIconBubble size="sm">
                  <OccasionIcon occasion={occ.id} className="w-4 h-4" />
                </GradientIconBubble>
                <span className="text-sm font-semibold text-[#2D1645] whitespace-nowrap truncate">
                  {occ.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Budget cards */}
      <div className="mb-8 flex-1">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-sm font-bold text-[#4A2574]">
            Kisaran budget
          </h2>
          <span className="text-xs font-medium text-[#7B6596]">
            per produk
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {BUDGET_TIERS.map((tier) => {
            const active = selectedBudget === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => onSelectBudget(tier.id)}
                className={`min-h-[64px] rounded-2xl p-3.5 flex sm:flex-col items-center sm:items-start gap-3 sm:gap-2 text-left transition-all cursor-pointer border ${
                  active
                    ? 'bg-[#FAF5FF] border-[#9B30F0] shadow-[0_0_0_3px_rgba(155,48,240,0.16)]'
                    : 'bg-[#FFFBF9] border-[#E8D9FB] hover:bg-[#FAF5FF]'
                }`}
              >
                <GradientIconBubble size="sm">
                  <BudgetIcon budget={tier.id} className="w-4 h-4" />
                </GradientIconBubble>
                <div>
                  <div className="text-sm font-bold text-[#2D1645] tabular-nums">
                    {tier.label}
                  </div>
                  <div className="text-[11px] text-[#7B6596]">
                    per produk
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full sm:max-w-md sm:mx-auto">
        <button
          type="button"
          onClick={onNext}
          className="w-full min-h-[48px] py-3.5 px-6 rounded-2xl bg-[#9B30F0] hover:bg-[#8622D6] active:scale-[0.99] text-white font-semibold text-base shadow-md shadow-[#9B30F0]/25 transition-all cursor-pointer"
        >
          Lihat rekomendasi
        </button>
      </div>
    </div>
  );
}
