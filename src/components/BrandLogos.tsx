import React from 'react';
import { FlavourBrandId } from '../types/hookah';

export const FlavourBrandLogo: React.FC<{ brandId: FlavourBrandId; className?: string }> = React.memo(({
  brandId,
  className = 'w-8 h-8',
}) => {
  switch (brandId) {
    case 'al-fakher':
      // UAE Red/Gold Crest
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Al Fakher">
          <circle cx="20" cy="20" r="18" fill="#7F1D1D" stroke="#F59E0B" strokeWidth="2" />
          <path d="M 11 26 L 20 10 L 29 26 Z" fill="none" stroke="#FDE68A" strokeWidth="1.8" />
          <circle cx="20" cy="19" r="3.5" fill="#F59E0B" />
          <text x="20" y="32" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#FDE68A">AF</text>
        </svg>
      );
    case 'adalya':
      // Turkey Crown Emblem
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Adalya">
          <circle cx="20" cy="20" r="18" fill="#831843" stroke="#FB7185" strokeWidth="2" />
          <path d="M 10 25 L 12 14 L 17 19 L 20 11 L 23 19 L 28 14 L 30 25 Z" fill="#FDE047" />
          <rect x="10" y="26" width="20" height="3" rx="1" fill="#F59E0B" />
        </svg>
      );
    case 'starbuzz':
      // USA Star Crest
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Starbuzz">
          <circle cx="20" cy="20" r="18" fill="#1E3A8A" stroke="#38BDF8" strokeWidth="2" />
          <polygon
            points="20,7 23.5,15.5 32.5,16 25.5,21.8 27.8,30.8 20,25.6 12.2,30.8 14.5,21.8 7.5,16 16.5,15.5"
            fill="#FACC15"
          />
        </svg>
      );
    case 'tangiers':
      // Noir Dark Leaf Emblem
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Tangiers">
          <rect x="3" y="3" width="34" height="34" rx="7" fill="#09090B" stroke="#10B981" strokeWidth="2" />
          <path d="M 20 9 C 26 14 27 23 20 31 C 13 23 14 14 20 9 Z" fill="#18181B" stroke="#34D399" strokeWidth="1.5" />
          <line x1="20" y1="11" x2="20" y2="29" stroke="#10B981" strokeWidth="1.2" />
        </svg>
      );
    case 'darkside':
      // Minimalist DS Shield
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Darkside">
          <polygon points="20,3 35,10 32,27 20,37 8,27 5,10" fill="#0F172A" stroke="#94A3B8" strokeWidth="2" />
          <text x="20" y="24" textAnchor="middle" fontSize="12" fontWeight="800" fill="#F8FAFC" letterSpacing="0.5">DS</text>
        </svg>
      );
    case 'musthave':
      // Bold MH Typography
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="MustHave">
          <rect x="3" y="3" width="34" height="34" rx="9" fill="#1E0436" stroke="#F43F5E" strokeWidth="2" />
          <text x="20" y="24.5" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FDA4AF">MH</text>
        </svg>
      );
    case 'fumari':
      // Pouch/Jar Emblem
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Fumari">
          <circle cx="20" cy="20" r="18" fill="#78350F" stroke="#FDE047" strokeWidth="2" />
          <path d="M 13 13 L 27 13 L 29 29 L 11 29 Z" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1.2" />
          <text x="20" y="24" textAnchor="middle" fontSize="9" fontWeight="800" fill="#451A03">F</text>
        </svg>
      );
    case 'afzal':
      // Royal Ornate Logo
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Afzal">
          <circle cx="20" cy="20" r="18" fill="#4C0519" stroke="#F59E0B" strokeWidth="2" />
          <circle cx="20" cy="20" r="12" fill="none" stroke="#FBBF24" strokeWidth="1" strokeDasharray="3 2" />
          <text x="20" y="23.5" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#FDE68A">AFZ</text>
        </svg>
      );
    case 'mazaya':
      // Gold Leaf Emblem
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Mazaya">
          <circle cx="20" cy="20" r="18" fill="#365314" stroke="#FACC15" strokeWidth="2" />
          <path d="M 12 27 Q 16 13 28 11 Q 26 25 12 27 Z" fill="#FACC15" />
          <line x1="12" y1="27" x2="25" y2="14" stroke="#365314" strokeWidth="1.4" />
        </svg>
      );
    case 'serbetli':
      // Honey Drop Logo
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Serbetli">
          <circle cx="20" cy="20" r="18" fill="#431407" stroke="#FB923C" strokeWidth="2" />
          <path d="M 20 8 C 25 16 29 21 29 25 A 9 9 0 1 1 11 25 C 11 21 15 16 20 8 Z" fill="#F59E0B" />
        </svg>
      );
    case 'eternal-smoke':
      // Flame Emblem
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Eternal Smoke">
          <circle cx="20" cy="20" r="18" fill="#4C0519" stroke="#FB7185" strokeWidth="2" />
          <path d="M 21 8 C 27 15 29 21 26 27 C 24 31 15 31 13 26 C 11 21 16 17 16 12 C 18 14 20 12 21 8 Z" fill="#F43F5E" />
        </svg>
      );
    case 'trifecta':
      // Triangle Crest
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Trifecta">
          <circle cx="20" cy="20" r="18" fill="#022C22" stroke="#34D399" strokeWidth="2" />
          <polygon points="20,9 31,28 9,28" fill="none" stroke="#6EE7B7" strokeWidth="2.2" />
          <polygon points="20,16 25,25 15,25" fill="#10B981" />
        </svg>
      );
    case 'haze':
      // Swirl Logo
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Haze">
          <circle cx="20" cy="20" r="18" fill="#052E16" stroke="#86EFAC" strokeWidth="2" />
          <path d="M 11 21 Q 16 12 22 19 T 30 18" fill="none" stroke="#4ADE80" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M 10 26 Q 17 18 23 24 T 29 24" fill="none" stroke="#BBF7D0" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'blackburn':
      // Matte BB/Skull Emblem
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Blackburn">
          <rect x="3" y="3" width="34" height="34" rx="17" fill="#09090B" stroke="#A855F7" strokeWidth="2" />
          <text x="20" y="24" textAnchor="middle" fontSize="13" fontWeight="900" fill="#E9D5FF">BB</text>
        </svg>
      );
    case 'nakhla':
      // Heritage Pyramid Crest
      return (
        <svg viewBox="0 0 40 40" className={className} aria-label="Nakhla">
          <circle cx="20" cy="20" r="18" fill="#1C1917" stroke="#D97706" strokeWidth="2" />
          <polygon points="20,10 31,28 9,28" fill="#B45309" />
          <polygon points="20,10 25,28 9,28" fill="#F59E0B" />
        </svg>
      );
  }
});

export const HookahBrandBadge: React.FC<{ brand: string; accent: string }> = React.memo(({ brand, accent }) => {
  const initials = brand
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden="true">
      <polygon
        points="16,2 28,9 28,23 16,30 4,23 4,9"
        fill="#141214"
        stroke={accent}
        strokeWidth="1.8"
      />
      <text
        x="16"
        y="19.5"
        textAnchor="middle"
        fontSize="10"
        fontWeight="700"
        fill="#F8FAFC"
      >
        {initials}
      </text>
    </svg>
  );
});
