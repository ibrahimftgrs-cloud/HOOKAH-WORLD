import React from 'react';

export const LoungeBackdrop: React.FC = () => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
      {/* Deep Charcoal & Mahogany Base Atmosphere */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 55% at 50% 25%, rgba(217, 119, 6, 0.14) 0%, rgba(28, 25, 23, 0.92) 52%, #0C0B0D 100%)',
        }}
      />

      {/* Subtle Majlis Arch Silhouettes */}
      <svg
        className="absolute inset-0 h-full w-full opacity-25"
        viewBox="0 0 1280 720"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="archGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D97706" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#1C1917" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Left & Right Moorish Arches */}
        <path
          d="M 40 520 L 40 210 Q 40 90 180 60 Q 320 90 320 210 L 320 520"
          fill="none"
          stroke="url(#archGrad)"
          strokeWidth="2"
        />
        <path
          d="M 960 520 L 960 210 Q 960 90 1100 60 Q 1240 90 1240 210 L 1240 520"
          fill="none"
          stroke="url(#archGrad)"
          strokeWidth="2"
        />
        <path
          d="M 450 520 L 450 180 Q 450 50 640 25 Q 830 50 830 180 L 830 520"
          fill="none"
          stroke="url(#archGrad)"
          strokeWidth="1.5"
        />
      </svg>

      {/* Hanging Glowing Amber Majlis Lanterns */}
      <div className="animate-lantern absolute top-0 left-[11%] w-16 opacity-90">
        <LanternSvg glowId="lantern-left" />
      </div>
      <div className="animate-lantern-slow absolute top-0 right-[12%] w-20 opacity-90">
        <LanternSvg glowId="lantern-right" />
      </div>
      <div className="animate-lantern absolute top-0 left-[26%] hidden w-11 opacity-65 md:block">
        <LanternSvg glowId="lantern-mid-l" short />
      </div>
      <div className="animate-lantern-slow absolute top-0 right-[27%] hidden w-11 opacity-65 md:block">
        <LanternSvg glowId="lantern-mid-r" short />
      </div>

      {/* Violet / Indigo Under-bar Ambient Glow */}
      <div
        className="absolute right-[8%] bottom-[22%] left-[8%] h-14 blur-2xl"
        style={{
          background:
            'linear-gradient(90deg, rgba(124, 58, 237, 0.12) 0%, rgba(124, 58, 237, 0.32) 50%, rgba(56, 189, 248, 0.14) 100%)',
        }}
      />

      {/* Mahogany Bar Counter Surface */}
      <div
        className="absolute inset-x-0 bottom-0 h-[27%] border-t border-amber-500/20"
        style={{
          background:
            'linear-gradient(180deg, #241914 0%, #19120E 36%, #110C0A 100%)',
          boxShadow: 'inset 0 2px 18px rgba(245, 158, 11, 0.08)',
        }}
      >
        {/* Subtle Wood Grain Lines */}
        <div
          className="h-full w-full opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(180deg, rgba(255,215,170,0.06) 0px, rgba(255,215,170,0.06) 1px, transparent 1px, transparent 14px)',
          }}
        />
        {/* Neon Under-Bar Strip */}
        <div
          className="absolute inset-x-10 top-0 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(124,58,237,0.75) 30%, rgba(245,158,11,0.55) 50%, rgba(124,58,237,0.75) 70%, transparent 100%)',
          }}
        />
      </div>
    </div>
  );
};

const LanternSvg: React.FC<{ glowId: string; short?: boolean }> = ({ glowId, short }) => (
  <svg viewBox="0 0 80 180" className="h-auto w-full overflow-visible">
    <defs>
      <radialGradient id={glowId} cx="50%" cy="65%" r="55%">
        <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.95" />
        <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* Chain */}
    <line x1="40" y1="0" x2="40" y2={short ? '45' : '74'} stroke="#92400E" strokeWidth="2" strokeDasharray="4 3" />
    {/* Outer Halo */}
    <circle cx="40" cy={short ? 90 : 120} r="44" fill={`url(#${glowId})`} />
    {/* Brass Dome */}
    <path
      d={
        short
          ? 'M 25 60 Q 40 42 55 60 Z'
          : 'M 22 90 Q 40 68 58 90 Z'
      }
      fill="#78350F"
      stroke="#F59E0B"
      strokeWidth="1.2"
    />
    {/* Lantern Body */}
    <polygon
      points={
        short
          ? '24,60 56,60 52,108 28,108'
          : '21,90 59,90 54,145 26,145'
      }
      fill="rgba(245, 158, 11, 0.25)"
      stroke="#D97706"
      strokeWidth="1.5"
    />
    {/* Inner Flame */}
    <ellipse
      cx="40"
      cy={short ? 85 : 118}
      rx="6"
      ry="11"
      fill="#FEF3C7"
      opacity="0.9"
    />
    {/* Filigree Bars */}
    <line x1="40" y1={short ? 60 : 90} x2="40" y2={short ? 108 : 145} stroke="#92400E" strokeWidth="1.4" />
    {/* Bottom Tip */}
    <polygon
      points={short ? '30,108 50,108 40,122' : '28,145 52,145 40,162'}
      fill="#78350F"
      stroke="#F59E0B"
      strokeWidth="1"
    />
  </svg>
);
