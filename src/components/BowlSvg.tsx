import React from 'react';
import { BowlId, CoalPlacementMode, CoalState } from '../types/hookah';

interface BowlSvgProps {
  bowlId: BowlId;
  className?: string;
  foilApplied?: boolean;
  coals?: CoalState[];
  coalPlacementMode?: CoalPlacementMode;
  inhaleIntensity?: number; // 0..1
  bowlHeat?: number; // 0..100
}

export const BowlSvg: React.FC<BowlSvgProps> = ({
  bowlId,
  className = 'w-24 h-24',
  foilApplied = false,
  coals = [],
  coalPlacementMode = 'balanced',
  inhaleIntensity = 0,
  bowlHeat = 0,
}) => {
  const placedCoals = coals.filter((c) => c.location === 'bowl');

  const getBodyGradient = () => {
    switch (bowlId) {
      case 'egyptian-clay':
        return { top: '#C96D4B', mid: '#9A482B', bottom: '#682D18', rim: '#DDA082' };
      case 'glazed-phunnel':
        return { top: '#334155', mid: '#0F172A', bottom: '#020617', rim: '#F59E0B' };
      case 'silicone-vortex':
        return { top: '#4F46E5', mid: '#312E81', bottom: '#1E1B4B', rim: '#818CF8' };
      case 'stoneware':
        return { top: '#78716C', mid: '#44403C', bottom: '#292524', rim: '#D6D3D1' };
    }
  };

  const palette = getBodyGradient();
  const coalSpreadOffset = coalPlacementMode === 'edge' ? 14 : coalPlacementMode === 'center' ? 5 : 9.5;
  const glowIntensity = Math.min(1, 0.55 + inhaleIntensity * 0.45 + (bowlHeat / 100) * 0.25);

  return (
    <svg viewBox="0 0 120 110" className={className} aria-label={bowlId}>
      <defs>
        <linearGradient id={`bowl-body-${bowlId}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={palette.bottom} />
          <stop offset="35%" stopColor={palette.top} />
          <stop offset="70%" stopColor={palette.mid} />
          <stop offset="100%" stopColor={palette.bottom} />
        </linearGradient>
        <linearGradient id="foil-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="35%" stopColor="#94A3B8" />
          <stop offset="65%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <radialGradient id="ember-glow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#9A3412" />
        </radialGradient>
      </defs>

      {/* Bowl Base Foot */}
      <path
        d="M 44 74 L 76 74 L 82 96 Q 60 102 38 96 Z"
        fill={`url(#bowl-body-${bowlId})`}
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1"
      />

      {/* Bowl Ribbing for Egyptian / Stoneware */}
      {(bowlId === 'egyptian-clay' || bowlId === 'stoneware') && (
        <>
          <path d="M 43 82 Q 60 85 77 82" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="2" />
          <path d="M 41 89 Q 60 92 79 89" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="2" />
        </>
      )}

      {/* Bowl Cup */}
      <path
        d={
          bowlId === 'glazed-phunnel'
            ? 'M 20 34 Q 24 72 44 76 L 76 76 Q 96 72 100 34 Z'
            : bowlId === 'silicone-vortex'
            ? 'M 22 32 L 38 74 L 82 74 L 98 32 Z'
            : 'M 23 34 C 24 62 36 74 44 76 L 76 76 C 84 74 96 62 97 34 Z'
        }
        fill={`url(#bowl-body-${bowlId})`}
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1.2"
      />

      {/* Bowl Rim */}
      <ellipse
        cx="60"
        cy="34"
        rx="39"
        ry="9"
        fill={palette.bottom}
        stroke={palette.rim}
        strokeWidth="2.5"
      />

      {/* Interior Detail (if no foil) */}
      {!foilApplied && (
        <>
          <ellipse cx="60" cy="34" rx="34" ry="6.5" fill="#181210" />
          {bowlId === 'glazed-phunnel' && (
            <ellipse cx="60" cy="33" rx="8" ry="3.5" fill={palette.top} stroke={palette.rim} strokeWidth="1" />
          )}
          {bowlId === 'silicone-vortex' && (
            <polygon points="52,36 60,26 68,36" fill={palette.top} />
          )}
          {(bowlId === 'egyptian-clay' || bowlId === 'stoneware') && (
            <g fill="#090706">
              <circle cx="60" cy="34" r="2" />
              <circle cx="49" cy="34" r="1.8" />
              <circle cx="71" cy="34" r="1.8" />
              <circle cx="55" cy="31" r="1.6" />
              <circle cx="65" cy="37" r="1.6" />
            </g>
          )}
        </>
      )}

      {/* Aluminum Foil Wrap */}
      {foilApplied && (
        <g>
          <path
            d="M 19 34 Q 20 48 26 52 Q 60 58 94 52 Q 100 48 101 34 Z"
            fill="url(#foil-sheen)"
            opacity="0.92"
          />
          <ellipse
            cx="60"
            cy="33.5"
            rx="40"
            ry="8.5"
            fill="url(#foil-sheen)"
            stroke="#CBD5E1"
            strokeWidth="1"
          />
          {/* Subtle Foil Holes */}
          <g fill="#0F172A" opacity="0.72">
            <circle cx="44" cy="33" r="1" />
            <circle cx="52" cy="30" r="1" />
            <circle cx="60" cy="29" r="1" />
            <circle cx="68" cy="30" r="1" />
            <circle cx="76" cy="33" r="1" />
            <circle cx="50" cy="36" r="1" />
            <circle cx="60" cy="37" r="1" />
            <circle cx="70" cy="36" r="1" />
          </g>
        </g>
      )}

      {/* 3 Placed Glowing Coconut Coals */}
      {placedCoals.map((coal, idx) => {
        const angle = (idx * (Math.PI * 2)) / 3 - Math.PI / 6;
        const cx = 60 + Math.cos(angle) * coalSpreadOffset * 1.45;
        const cy = 28 + Math.sin(angle) * coalSpreadOffset * 0.42;
        return (
          <g key={coal.id} transform={`translate(${cx - 9}, ${cy - 8})`}>
            {/* Ember Halo */}
            <circle
              cx="9"
              cy="8"
              r={12 + inhaleIntensity * 5}
              fill="#F97316"
              opacity={0.28 * glowIntensity}
            />
            {/* Isometric Coconut Cube */}
            <polygon
              points="2,5 9,1 16,5 9,9"
              fill="url(#ember-glow)"
              opacity={glowIntensity}
            />
            <polygon
              points="2,5 9,9 9,16 2,12"
              fill="#C2410C"
              stroke="#FB923C"
              strokeWidth="0.6"
            />
            <polygon
              points="16,5 9,9 9,16 16,12"
              fill="#7C2D12"
              stroke="#EA580C"
              strokeWidth="0.6"
            />
            {/* Thin White Ash Crust */}
            <polygon
              points="4,5 9,2.5 14,5 9,7.5"
              fill="rgba(226, 232, 240, 0.25)"
            />
          </g>
        );
      })}
    </svg>
  );
};
