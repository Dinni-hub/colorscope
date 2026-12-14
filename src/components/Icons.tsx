import React from 'react';
import {
  Sun,
  GraduationCap,
  Briefcase,
  Heart,
  TreePalm,
  PartyPopper,
  Coins,
  Banknote,
  Wallet,
  Shirt,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { BudgetTierId, OccasionId, OutfitItem } from '../types';

export function GradientIconBubble({
  children,
  size = 'md',
}: {
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 rounded-full'
      : size === 'lg'
        ? 'w-12 h-12 rounded-full'
        : 'w-10 h-10 rounded-full';

  return (
    <span
      className={`${sizeClass} inline-flex items-center justify-center shrink-0 bg-gradient-to-br from-[#C9A2FF] to-[#FFC9B9] text-[#9B30F0] shadow-xs`}
    >
      {children}
    </span>
  );
}

// Custom line icon: Sparkles with a slash ("Tanpa filter")
export function SparklesSlashIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-4.5-1.15a.5.5 0 0 1 0-.966l4.5-1.15a2 2 0 0 0 1.437-1.437l1.15-4.5a.5.5 0 0 1 .966 0l1.15 4.5a2 2 0 0 0 1.437 1.437l4.5 1.15a.5.5 0 0 1 0 .966l-4.5 1.15a2 2 0 0 0-1.437 1.437l-1.15 4.5a.5.5 0 0 1-.966 0z" />
      <path d="M18.5 4.5v3" />
      <path d="M20 6h-3" />
      <path d="M3 3l18 18" />
    </svg>
  );
}

// Custom line icon: Smiling face inside scan corners ("Wajah menghadap depan")
export function SmilingFaceScanIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 7V5a2 2 0 0 1 2-2h2" />
      <path d="M17 3h2a2 2 0 0 1 2 2v2" />
      <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
      <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
      <path d="M9 10h.01" />
      <path d="M15 10h.01" />
      <path d="M9 14.5c.8 1.1 1.9 1.7 3 1.7s2.2-.6 3-1.7" />
    </svg>
  );
}

// Custom line icon: Two interlocking wedding rings ("Wedding")
export function WeddingRingsIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="9" cy="14" r="5" />
      <circle cx="15" cy="14" r="5" />
      <path d="M15 5l1.5 2h-3z" />
      <path d="M15 9V7" />
    </svg>
  );
}

// Custom line icons for Outfit categories
export function TrousersIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 3h10l1.5 18h-4.5l-2-9-2 9H5.5L7 3z" />
      <path d="M7 6.5h10" />
    </svg>
  );
}

export function DressIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 3l3 2 3-2 1.5 5-2 3 3.5 10H6l3.5-10-2-3L9 3z" />
      <path d="M9.5 11h5" />
    </svg>
  );
}

export function ShoeIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 15.5V9.5l4-1 3.5 4h5a3.5 3.5 0 0 1 3.5 3.5v2H4v-2.5z" />
      <path d="M4 18h16" />
    </svg>
  );
}

export function LipstickIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 12h6v9H9z" />
      <path d="M10 12V7.5c0-1.5 2-4 4-4v8.5" />
      <path d="M8 16h8" />
    </svg>
  );
}

export function CompactIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="14" r="6.5" />
      <circle cx="12" cy="6" r="3" />
      <path d="M9 14h6" />
    </svg>
  );
}

export function OccasionIcon({
  occasion,
  className = 'w-4 h-4',
}: {
  occasion: OccasionId;
  className?: string;
}) {
  switch (occasion) {
    case 'Daily':
      return <Sun className={className} strokeWidth={1.9} />;
    case 'Ngampus':
      return <GraduationCap className={className} strokeWidth={1.9} />;
    case 'Professional':
      return <Briefcase className={className} strokeWidth={1.9} />;
    case 'Date night':
      return <Heart className={className} strokeWidth={1.9} />;
    case 'Vacation':
      return <TreePalm className={className} strokeWidth={1.9} />;
    case 'Wedding':
      return <WeddingRingsIcon className={className} />;
    case 'Party':
      return <PartyPopper className={className} strokeWidth={1.9} />;
  }
}

export function BudgetIcon({
  budget,
  className = 'w-4 h-4',
}: {
  budget: BudgetTierId;
  className?: string;
}) {
  switch (budget) {
    case 'under_100k':
      return <Coins className={className} strokeWidth={1.9} />;
    case '100_300k':
      return <Banknote className={className} strokeWidth={1.9} />;
    case 'over_300k':
      return <Wallet className={className} strokeWidth={1.9} />;
  }
}

export function OutfitCategoryIcon({
  category,
  className = 'w-4 h-4',
}: {
  category: OutfitItem['category'];
  className?: string;
}) {
  switch (category) {
    case 'atasan':
      return <Shirt className={className} strokeWidth={1.9} />;
    case 'bawahan':
      return <TrousersIcon className={className} />;
    case 'dress':
      return <DressIcon className={className} />;
    case 'sepatu_sandal':
      return <ShoeIcon className={className} />;
    case 'tas':
      return <ShoppingBag className={className} strokeWidth={1.9} />;
  }
}

// Styled product visual when CSV image_url is absent or fails to load
export function MakeupThumbnail({
  imageUrl,
  category,
  shadeHex,
  alt,
  variant = 'row',
}: {
  imageUrl?: string;
  category: string;
  shadeHex: string;
  alt: string;
  variant?: 'row' | 'card';
}) {
  const [imgError, setImgError] = React.useState(false);

  const isCard = variant === 'card';
  const sizeClass = isCard
    ? 'w-full aspect-square rounded-2xl'
    : 'w-20 h-20 rounded-2xl shrink-0';

  if (imageUrl && !imgError) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} object-contain ${isCard ? 'p-2.5' : 'p-1'} bg-white border border-[#E8D9FB]`}
      />
    );
  }

  const c = category.toLowerCase();
  return (
    <div
      className={`${sizeClass} border border-[#E8D9FB] flex flex-col items-center justify-center relative overflow-hidden`}
      style={{
        background: `linear-gradient(145deg, #FFFBF9 0%, ${shadeHex}26 100%)`,
      }}
      aria-label={alt}
    >
      {c.includes('lip') ? (
        <svg viewBox="0 0 48 48" className={isCard ? 'w-14 h-14' : 'w-11 h-11'} fill="none">
          <rect x="17" y="24" width="14" height="17" rx="2.5" fill="#4A2574" fillOpacity="0.14" stroke="#9B30F0" strokeWidth="1.6" />
          <path d="M19.5 24V13.5C19.5 11.2 23 8 28.5 7.5V24" fill={shadeHex} stroke="#4A2574" strokeWidth="1.4" />
          <line x1="17" y1="30" x2="31" y2="30" stroke="#9B30F0" strokeWidth="1.4" />
        </svg>
      ) : c.includes('blush') ? (
        <svg viewBox="0 0 48 48" className={isCard ? 'w-14 h-14' : 'w-11 h-11'} fill="none">
          <circle cx="24" cy="26" r="13" fill="#FFFBF9" stroke="#9B30F0" strokeWidth="1.6" />
          <circle cx="24" cy="26" r="9.5" fill={shadeHex} />
          <circle cx="24" cy="9" r="3.5" fill="#E8D9FB" stroke="#9B30F0" strokeWidth="1.4" />
        </svg>
      ) : c.includes('eyeliner') ? (
        <svg viewBox="0 0 48 48" className={isCard ? 'w-14 h-14' : 'w-11 h-11'} fill="none">
          <path d="M14 35L32 13L35 16L17 38L12 39L14 35Z" fill={shadeHex} stroke="#4A2574" strokeWidth="1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 48 48" className={isCard ? 'w-14 h-14' : 'w-11 h-11'} fill="none">
          <rect x="11" y="13" width="26" height="24" rx="12" fill="#FFFBF9" stroke="#9B30F0" strokeWidth="1.6" />
          <circle cx="24" cy="25" r="8" fill={shadeHex} stroke="#4A2574" strokeWidth="1.2" strokeOpacity="0.35" />
          <path d="M18 11h12" stroke="#9B30F0" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )}
      <span
        className="w-3 h-3 rounded-full border border-white shadow-xs absolute bottom-1.5 right-1.5"
        style={{ backgroundColor: shadeHex }}
      />
    </div>
  );
}

export function OutfitThumbnail({
  imageUrl,
  category,
  colorHex,
  alt,
  compact = false,
  variant = 'row',
}: {
  imageUrl?: string;
  category: OutfitItem['category'] | string;
  colorHex: string;
  alt: string;
  compact?: boolean;
  variant?: 'row' | 'card';
}) {
  const [imgError, setImgError] = React.useState(false);

  const isCard = variant === 'card';
  const sizeClass = isCard
    ? 'w-full aspect-square rounded-2xl'
    : compact
      ? 'w-14 h-14 rounded-xl shrink-0'
      : 'w-20 h-20 rounded-2xl shrink-0';

  if (imageUrl && !imgError) {
    const isAccessory =
      category === 'sepatu_sandal' || category === 'tas' || category === 'aksesori';
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} ${
          isAccessory
            ? `object-contain ${isCard ? 'p-2.5' : 'p-1'} bg-white`
            : 'object-cover object-top bg-white'
        } border border-[#E8D9FB]`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} border border-[#E8D9FB] flex items-center justify-center relative overflow-hidden`}
      style={{
        background: `linear-gradient(145deg, #FFFBF9 0%, ${colorHex}29 100%)`,
      }}
      aria-label={alt}
    >
      {category === 'atasan' && (
        <svg viewBox="0 0 48 48" className={compact ? 'w-8 h-8' : 'w-11 h-11'} fill="none">
          <path
            d="M16 10l4 3h8l4-3 7 6-4 6-3-2v18H16V20l-3 2-4-6 7-6z"
            fill={colorHex}
            stroke="#4A2574"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {category === 'bawahan' && (
        <svg viewBox="0 0 48 48" className={compact ? 'w-8 h-8' : 'w-11 h-11'} fill="none">
          <path
            d="M15 9h18l3 30h-9l-3-16-3 16h-9l3-30z"
            fill={colorHex}
            stroke="#4A2574"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {category === 'dress' && (
        <svg viewBox="0 0 48 48" className={compact ? 'w-8 h-8' : 'w-11 h-11'} fill="none">
          <path
            d="M18 8l6 3 6-3 3 9-4 5 7 18H12l7-18-4-5 3-9z"
            fill={colorHex}
            stroke="#4A2574"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {category === 'sepatu_sandal' && (
        <svg viewBox="0 0 48 48" className={compact ? 'w-8 h-8' : 'w-11 h-11'} fill="none">
          <path
            d="M10 30V18l7-2 6 8h10a5 5 0 0 1 5 5v5H10v-4z"
            fill={colorHex}
            stroke="#4A2574"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {category === 'tas' && (
        <svg viewBox="0 0 48 48" className={compact ? 'w-8 h-8' : 'w-11 h-11'} fill="none">
          <path d="M18 18v-3a6 6 0 0 1 12 0v3" stroke="#4A2574" strokeWidth="1.8" />
          <rect
            x="11"
            y="18"
            width="26"
            height="20"
            rx="4"
            fill={colorHex}
            stroke="#4A2574"
            strokeWidth="1.5"
          />
        </svg>
      )}
      {!compact && (
        <Sparkles className="w-3 h-3 text-[#9B30F0]/50 absolute top-1.5 right-1.5" />
      )}
    </div>
  );
}
