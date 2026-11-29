import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Snowflake, Sparkles } from 'lucide-react';
import { BOWLS, HOOKAHS } from '../../data/loungeData';
import { HookahId, HookahSpec } from '../../types/hookah';
import { HookahSvg } from '../HookahSvg';
import { soundEngine } from '../../audio/soundEngine';

interface Stage1HookahSelectProps {
  selectedHookahId: HookahId | null;
  waterFilled: boolean;
  iceCubesAdded: boolean;
  onSelectHookah: (id: HookahId) => void;
  onToggleIce: () => void;
  onNextStage: () => void;
}

export const Stage1HookahSelect: React.FC<Stage1HookahSelectProps> = ({
  selectedHookahId,
  waterFilled,
  iceCubesAdded,
  onSelectHookah,
  onToggleIce,
  onNextStage,
}) => {
  const [hoveredHookah, setHoveredHookah] = useState<HookahSpec | null>(null);
  const [fillingAnim, setFillingAnim] = useState(false);

  const selectedSpec = HOOKAHS.find((h) => h.id === selectedHookahId) ?? null;
  const activeInspect = hoveredHookah ?? selectedSpec;
  const recommendedBowl = activeInspect
    ? BOWLS.find((b) => b.id === activeInspect.bestBowlId)
    : null;

  useEffect(() => {
    if (selectedHookahId && !waterFilled) {
      setFillingAnim(true);
      const timer = window.setTimeout(() => setFillingAnim(false), 900);
      return () => window.clearTimeout(timer);
    }
  }, [selectedHookahId, waterFilled]);

  const handlePickHookah = (id: HookahId) => {
    soundEngine.playGlassClink();
    soundEngine.playWaterFill();
    onSelectHookah(id);
  };

  const handleIce = () => {
    soundEngine.playGlassClink();
    onToggleIce();
  };

  return (
    <div className="relative flex h-full w-full flex-col justify-between px-6 pt-5 pb-6 md:px-10">
      {/* Stage Heading + Live Spec Strip */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wider text-amber-400/90 uppercase">
            Stage 01 · Bar Counter
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold tracking-wide text-amber-50 md:text-3xl">
            Select Your Hookah
          </h2>
          <p className="mt-1 text-sm text-stone-300/85">
            Inspect the four display pipes on the counter and place one onto the preparation mat.
          </p>
        </div>

        {/* Hover / Selection Detail Glass Card */}
        {activeInspect ? (
          <div className="w-full max-w-md rounded-xl border border-amber-500/25 bg-black/65 px-4 py-3 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-semibold text-amber-200">
                {activeInspect.name}
              </span>
              <span className="font-mono-tabular text-xs text-stone-300">
                {activeInspect.height}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-300">
              <span>{activeInspect.drawStyle}</span>
              <span aria-hidden="true" className="text-amber-500/60">·</span>
              <span>{activeInspect.aestheticMatch}</span>
              {recommendedBowl && (
                <>
                  <span aria-hidden="true" className="text-amber-500/60">·</span>
                  <span className="text-amber-300">Pairs best: {recommendedBowl.name}</span>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-white/10 bg-black/50 px-4 py-3 text-xs text-stone-400 backdrop-blur-md">
            Hover over a hookah stand to compare height, airflow draw, and bowl pairing.
          </div>
        )}
      </div>

      {/* Main Bar Display Counter + Prep Mat */}
      <div className="relative my-auto grid grid-cols-2 items-end gap-4 pt-2 sm:grid-cols-4 md:gap-6">
        {HOOKAHS.map((hookah) => {
          const isSelected = selectedHookahId === hookah.id;
          const isHovered = hoveredHookah?.id === hookah.id;

          return (
            <button
              key={hookah.id}
              type="button"
              onMouseEnter={() => setHoveredHookah(hookah)}
              onMouseLeave={() => setHoveredHookah(null)}
              onFocus={() => setHoveredHookah(hookah)}
              onClick={() => handlePickHookah(hookah.id)}
              className={`group relative flex flex-col items-center rounded-2xl border px-3 pt-4 pb-3 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                isSelected
                  ? 'border-amber-400/75 bg-amber-950/35 shadow-[0_0_32px_rgba(245,158,11,0.22)] -translate-y-1.5'
                  : 'border-white/10 bg-black/45 hover:border-amber-500/45 hover:bg-black/65 hover:-translate-y-1'
              }`}
            >
              {/* Under-stand subtle glow */}
              <div
                className="pointer-events-none absolute inset-x-6 bottom-12 h-8 rounded-full blur-xl transition-opacity duration-200"
                style={{
                  backgroundColor: hookah.accentColor,
                  opacity: isSelected ? 0.35 : isHovered ? 0.24 : 0.08,
                }}
              />

              <div className="relative flex h-44 w-full items-end justify-center md:h-52">
                <HookahSvg
                  hookahId={hookah.id}
                  className="h-full w-auto drop-shadow-[0_12px_18px_rgba(0,0,0,0.85)] transition-transform duration-200 group-hover:scale-[1.03]"
                  waterFilled={isSelected ? waterFilled : false}
                  iceCubesAdded={isSelected ? iceCubesAdded : false}
                  showHose={isSelected}
                />
                {isSelected && fillingAnim && (
                  <span className="absolute bottom-8 rounded-md bg-sky-950/85 px-2 py-0.5 text-[11px] font-medium text-sky-200 backdrop-blur-sm">
                    Filling vase...
                  </span>
                )}
              </div>

              {/* Brass Stand Plinth */}
              <div className="mt-2 h-1.5 w-4/5 rounded-full bg-gradient-to-r from-stone-800 via-amber-600/50 to-stone-800" />

              <div className="mt-2.5 flex w-full items-center justify-between gap-2 text-left">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-stone-100 md:text-sm">
                    {hookah.name}
                  </p>
                  <p className="truncate text-[11px] text-stone-400">
                    {hookah.drawStyle}
                  </p>
                </div>
                {isSelected && (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500 text-stone-950">
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Prep Mat Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/60 px-4 py-3 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          {selectedSpec ? (
            <>
              <span className="text-xs font-medium text-amber-300">
                <Sparkles className="mr-1.5 inline h-3.5 w-3.5" />
                {selectedSpec.name} placed on prep mat · Vase filled
              </span>
              <button
                type="button"
                onClick={handleIce}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  iceCubesAdded
                    ? 'border-sky-400/70 bg-sky-950/60 text-sky-200'
                    : 'border-white/15 bg-white/5 text-stone-300 hover:border-sky-400/40 hover:text-sky-100'
                }`}
              >
                <Snowflake className="h-3.5 w-3.5" />
                {iceCubesAdded ? 'Ice Cubes Added' : 'Add Ice Cubes (Optional)'}
              </button>
            </>
          ) : (
            <span className="text-xs text-stone-400">
              Click any hookah above to place it onto the central mat and fill the glass base.
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!selectedHookahId}
          onClick={onNextStage}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 whitespace-nowrap shrink-0 transition-all hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-stone-700 disabled:text-stone-400"
        >
          Pair Chillam Bowl
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
