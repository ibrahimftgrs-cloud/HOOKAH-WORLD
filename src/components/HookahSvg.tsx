import React from 'react';
import { BowlId, CoalPlacementMode, CoalState, HookahId } from '../types/hookah';
import { BowlSvg } from './BowlSvg';

interface HookahSvgProps {
  hookahId: HookahId;
  className?: string;
  waterFilled?: boolean;
  iceCubesAdded?: boolean;
  selectedBowlId?: BowlId | null;
  foilApplied?: boolean;
  coals?: CoalState[];
  coalPlacementMode?: CoalPlacementMode;
  inhaling?: boolean;
  inhaleIntensity?: number;
  bowlHeat?: number;
  smokeDensityInVase?: number; // 0..1
  smokeTintRgb?: [number, number, number];
  showHose?: boolean;
}

export const HookahSvg: React.FC<HookahSvgProps> = ({
  hookahId,
  className = 'w-56 h-80',
  waterFilled = true,
  iceCubesAdded = false,
  selectedBowlId = null,
  foilApplied = false,
  coals = [],
  coalPlacementMode = 'balanced',
  inhaling = false,
  inhaleIntensity = 0,
  bowlHeat = 0,
  smokeDensityInVase = 0,
  smokeTintRgb = [245, 245, 250],
  showHose = true,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const [sr, sg, sb] = smokeTintRgb;

  const isCube = hookahId === 'acrylic-cube';
  const isBrass = hookahId === 'khalil-mamoon';
  const isMatte = hookahId === 'matte-cnc';
  const isCrystal = hookahId === 'bohemian-crystal';

  // Stem & Base color definitions per model
  const stemColors = isBrass
    ? { light: '#FDE68A', mid: '#D97706', dark: '#78350F' }
    : isMatte
    ? { light: '#64748B', mid: '#334155', dark: '#0F172A' }
    : isCrystal
    ? { light: '#F8FAFC', mid: '#94A3B8', dark: '#475569' }
    : { light: '#A78BFA', mid: '#5B21B6', dark: '#1E1B4B' };

  const waterFillColor = isCube
    ? 'rgba(139, 92, 246, 0.34)'
    : isCrystal
    ? 'rgba(125, 211, 252, 0.34)'
    : isMatte
    ? 'rgba(148, 163, 184, 0.28)'
    : 'rgba(186, 230, 253, 0.32)';

  const topBowlY = isCube ? 116 : isMatte ? 32 : 22;

  return (
    <svg viewBox="0 0 240 360" className={`${className} overflow-visible`} aria-label={hookahId}>
      <defs>
        <linearGradient id={`stem-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={stemColors.dark} />
          <stop offset="32%" stopColor={stemColors.light} />
          <stop offset="68%" stopColor={stemColors.mid} />
          <stop offset="100%" stopColor={stemColors.dark} />
        </linearGradient>

        <linearGradient id={`glass-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="40%" stopColor="rgba(255,255,255,0.06)" />
          <stop offset="100%" stopColor="rgba(15,23,42,0.45)" />
        </linearGradient>

        <radialGradient id={`cube-led-${uid}`} cx="50%" cy="85%" r="60%">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.85" />
          <stop offset="55%" stopColor="#6D28D9" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
        </radialGradient>

        {/* Clip paths for each glass vase geometry */}
        <clipPath id={`vase-clip-${uid}`}>
          {isCube ? (
            <rect x="64" y="218" width="112" height="114" rx="12" />
          ) : isMatte ? (
            <path d="M 102 192 L 138 192 C 150 232 178 268 172 316 C 168 332 150 338 120 338 C 90 338 72 332 68 316 C 62 268 90 232 102 192 Z" />
          ) : (
            <path d="M 100 186 L 140 186 C 148 214 176 248 176 286 C 176 318 154 338 120 338 C 86 338 64 318 64 286 C 64 248 92 214 100 186 Z" />
          )}
        </clipPath>
      </defs>

      {/* Contact Shadow on Mahogany Counter */}
      <ellipse cx="120" cy="342" rx="64" ry="10" fill="rgba(0,0,0,0.68)" />

      {/* Flexible Hose */}
      {showHose && (
        <g>
          <path
            d={
              isCube
                ? 'M 152 218 C 194 218 212 276 196 314 C 184 342 156 340 176 300'
                : 'M 136 172 C 186 178 214 238 196 296 C 184 334 168 326 178 292'
            }
            fill="none"
            stroke="#1C1917"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d={
              isCube
                ? 'M 152 218 C 194 218 212 276 196 314 C 184 342 156 340 176 300'
                : 'M 136 172 C 186 178 214 238 196 296 C 184 334 168 326 178 292'
            }
            fill="none"
            stroke={stemColors.mid}
            strokeWidth="2"
            strokeDasharray="6 6"
            strokeLinecap="round"
            opacity="0.65"
          />
          {/* Mouthpiece Handle */}
          <path
            d="M 176 300 L 188 262"
            stroke={`url(#stem-${uid})`}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="189" cy="259" r="3" fill={stemColors.light} />
        </g>
      )}

      {/* Glass Vase Interior (Clipped Water, Ice, Bubbles, Vase Smoke) */}
      <g clipPath={`url(#vase-clip-${uid})`}>
        {/* Vase Dark Smoked Backdrop */}
        <rect x="50" y="175" width="140" height="175" fill={isMatte ? '#14171F' : '#10141B'} />

        {/* Acrylic Cube LED Glow */}
        {isCube && <rect x="64" y="218" width="112" height="114" fill={`url(#cube-led-${uid})`} />}

        {/* Downstem Submerged Tube */}
        <rect x="116" y="180" width="8" height="132" fill={`url(#stem-${uid})`} opacity="0.82" />
        {isMatte && (
          <rect x="112" y="304" width="16" height="12" rx="3" fill="#64748B" />
        )}

        {/* Water Fill */}
        {waterFilled && (
          <g>
            <rect
              x="56"
              y={isCube ? 268 : 262}
              width="128"
              height="85"
              fill={waterFillColor}
            />
            {/* Animated Water Meniscus Line */}
            <path
              d={
                inhaling
                  ? `M 56 ${isCube ? 268 : 262} Q 90 ${isCube ? 262 : 256} 120 ${isCube ? 268 : 262} T 184 ${isCube ? 268 : 262}`
                  : `M 56 ${isCube ? 268 : 262} Q 90 ${isCube ? 265 : 259} 120 ${isCube ? 268 : 262} T 184 ${isCube ? 268 : 262}`
              }
              fill="none"
              stroke="rgba(224, 242, 254, 0.55)"
              strokeWidth="2"
            />

            {/* Optional Ice Cubes Floating at Waterline */}
            {iceCubesAdded && (
              <g opacity="0.82">
                <rect x="82" y={isCube ? 262 : 257} width="16" height="14" rx="3" transform="rotate(-12 90 264)" fill="rgba(224,242,254,0.45)" stroke="rgba(255,255,255,0.65)" strokeWidth="1" />
                <rect x="134" y={isCube ? 264 : 258} width="15" height="14" rx="3" transform="rotate(14 140 265)" fill="rgba(224,242,254,0.4)" stroke="rgba(255,255,255,0.6)" strokeWidth="1" />
                <rect x="103" y={isCube ? 267 : 261} width="13" height="12" rx="2" transform="rotate(6 110 272)" fill="rgba(224,242,254,0.35)" stroke="rgba(255,255,255,0.5)" strokeWidth="1" />
              </g>
            )}

            {/* Dynamic Rising Bubbles During Inhale */}
            {inhaling && (
              <g fill="rgba(240, 249, 255, 0.78)">
                <circle cx="110" cy="306" r="3">
                  <animate attributeName="cy" values="314;264" dur="0.45s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.9;0.1" dur="0.45s" repeatCount="indefinite" />
                </circle>
                <circle cx="129" cy="296" r="3.5">
                  <animate attributeName="cy" values="316;262" dur="0.38s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.95;0.1" dur="0.38s" repeatCount="indefinite" />
                </circle>
                <circle cx="101" cy="290" r="2.2">
                  <animate attributeName="cy" values="310;265" dur="0.52s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.85;0.1" dur="0.52s" repeatCount="indefinite" />
                </circle>
                <circle cx="137" cy="285" r="2.5">
                  <animate attributeName="cy" values="312;263" dur="0.42s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.9;0.1" dur="0.42s" repeatCount="indefinite" />
                </circle>
                <circle cx="119" cy="280" r="2.8">
                  <animate attributeName="cy" values="310;260" dur="0.34s" repeatCount="indefinite" />
                </circle>
              </g>
            )}
          </g>
        )}

        {/* Smoke Swirling Inside Vase Headspace */}
        {smokeDensityInVase > 0.02 && (
          <ellipse
            cx="120"
            cy={isCube ? 244 : 234}
            rx="46"
            ry="24"
            fill={`rgba(${sr}, ${sg}, ${sb}, ${Math.min(0.62, smokeDensityInVase * 0.62)})`}
          />
        )}
      </g>

      {/* Outer Glass Vase Outline & Specular Reflections */}
      {isCube ? (
        <g>
          <rect
            x="64"
            y="218"
            width="112"
            height="114"
            rx="12"
            fill={`url(#glass-${uid})`}
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.8"
          />
          <line x1="74" y1="226" x2="74" y2="322" stroke="rgba(255,255,255,0.28)" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ) : isMatte ? (
        <g>
          <path
            d="M 102 192 L 138 192 C 150 232 178 268 172 316 C 168 332 150 338 120 338 C 90 338 72 332 68 316 C 62 268 90 232 102 192 Z"
            fill={`url(#glass-${uid})`}
            stroke="rgba(148,163,184,0.35)"
            strokeWidth="1.8"
          />
          <path d="M 88 242 Q 74 282 80 315" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <path
            d="M 100 186 L 140 186 C 148 214 176 248 176 286 C 176 318 154 338 120 338 C 86 338 64 318 64 286 C 64 248 92 214 100 186 Z"
            fill={`url(#glass-${uid})`}
            stroke={isCrystal ? 'rgba(224,242,254,0.45)' : 'rgba(253,230,138,0.38)'}
            strokeWidth="1.8"
          />
          {/* Crystal Facet Etching */}
          {isCrystal && (
            <g stroke="rgba(255,255,255,0.22)" strokeWidth="1" fill="none">
              <path d="M 84 240 L 120 280 L 156 240" />
              <path d="M 74 275 L 120 322 L 166 275" />
              <line x1="120" y1="205" x2="120" y2="335" />
            </g>
          )}
          {/* Brass Base Gold Rings */}
          {isBrass && (
            <g stroke="#F59E0B" strokeWidth="1.2" opacity="0.55" fill="none">
              <path d="M 72 262 Q 120 274 168 262" />
              <path d="M 68 300 Q 120 314 172 300" />
            </g>
          )}
          <path d="M 86 232 Q 72 268 78 308" fill="none" stroke="rgba(255,255,255,0.26)" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {/* Stem Body (Above Vase) */}
      {isCube ? (
        <g>
          {/* Compact Cube Top Collar + Short Stem */}
          <rect x="98" y="206" width="44" height="14" rx="4" fill={`url(#stem-${uid})`} />
          <rect x="112" y="156" width="16" height="52" fill={`url(#stem-${uid})`} />
          {/* Purge & Hose Ports on Cube Deck */}
          <rect x="142" y="210" width="14" height="10" rx="2" fill={`url(#stem-${uid})`} />
          <rect x="84" y="210" width="10" height="10" rx="2" fill={`url(#stem-${uid})`} />
          {/* Tray */}
          <path d="M 78 156 L 162 156 L 150 164 L 90 164 Z" fill={`url(#stem-${uid})`} />
        </g>
      ) : (
        <g>
          {/* Base Heart / Hub */}
          <path
            d="M 98 188 L 142 188 L 146 168 L 94 168 Z"
            fill={`url(#stem-${uid})`}
          />
          {/* Hose & Purge Valve */}
          <rect x="136" y="167" width="14" height="9" rx="2" fill={`url(#stem-${uid})`} />
          <circle cx="94" cy="172" r="5" fill={`url(#stem-${uid})`} />

          {/* Main Vertical Shaft */}
          <rect
            x="113"
            y={isMatte ? 72 : 62}
            width="14"
            height={isMatte ? 98 : 108}
            fill={`url(#stem-${uid})`}
          />

          {/* Ornate Bulbs on Khalil Mamoon / Crystal */}
          {isBrass && (
            <>
              <ellipse cx="120" cy="144" rx="15" ry="10" fill={`url(#stem-${uid})`} />
              <ellipse cx="120" cy="116" rx="12" ry="8" fill={`url(#stem-${uid})`} />
              <ellipse cx="120" cy="92" rx="14" ry="9" fill={`url(#stem-${uid})`} />
            </>
          )}
          {isCrystal && (
            <>
              <polygon points="107,138 133,138 128,150 112,150" fill={`url(#stem-${uid})`} />
              <ellipse cx="120" cy="108" rx="13" ry="12" fill={`url(#stem-${uid})`} />
            </>
          )}
          {isMatte && (
            <>
              <rect x="109" y="122" width="22" height="18" rx="3" fill="#1E293B" stroke="#64748B" strokeWidth="1" />
              <line x1="109" y1="128" x2="131" y2="128" stroke="#94A3B8" strokeWidth="1" />
              <line x1="109" y1="134" x2="131" y2="134" stroke="#94A3B8" strokeWidth="1" />
            </>
          )}

          {/* Ash Tray */}
          <path
            d={
              isMatte
                ? 'M 66 72 L 174 72 L 160 80 L 80 80 Z'
                : 'M 60 62 Q 120 74 180 62 L 164 72 Q 120 80 76 72 Z'
            }
            fill={`url(#stem-${uid})`}
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="0.8"
          />
          {/* Upper Grommet Neck */}
          <rect
            x="114"
            y={isMatte ? 58 : 48}
            width="12"
            height="16"
            rx="2"
            fill="#1C1917"
          />
        </g>
      )}

      {/* Mounted Chillam Bowl (Stages 2–6) */}
      {selectedBowlId && (
        <g transform={`translate(78, ${topBowlY - 22})`}>
          <BowlSvg
            bowlId={selectedBowlId}
            className="w-[84px] h-[77px]"
            foilApplied={foilApplied}
            coals={coals}
            coalPlacementMode={coalPlacementMode}
            inhaleIntensity={inhaleIntensity}
            bowlHeat={bowlHeat}
          />
        </g>
      )}
    </svg>
  );
};
