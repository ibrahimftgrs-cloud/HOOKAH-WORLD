import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Star } from 'lucide-react';
import { BOWLS, HOOKAHS } from '../../data/loungeData';
import { BowlId, HookahId } from '../../types/hookah';
import { BowlSvg } from '../BowlSvg';
import { HookahSvg } from '../HookahSvg';
import { soundEngine } from '../../audio/soundEngine';

interface Stage2BowlPairingProps {
  selectedHookahId: HookahId;
  selectedBowlId: BowlId | null;
  waterFilled: boolean;
  iceCubesAdded: boolean;
  onSelectBowl: (id: BowlId) => void;
  onPrevStage: () => void;
  onNextStage: () => void;
}

export const Stage2BowlPairing: React.FC<Stage2BowlPairingProps> = ({
  selectedHookahId,
  selectedBowlId,
  waterFilled,
  iceCubesAdded,
  onSelectBowl,
  onPrevStage,
  onNextStage,
}) => {
  const [draggingBowl, setDraggingBowl] = useState<BowlId | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const [snapPulse, setSnapPulse] = useState(false);

  const hookah = HOOKAHS.find((h) => h.id === selectedHookahId)!;
  const selectedBowl = BOWLS.find((b) => b.id === selectedBowlId) ?? null;

  const triggerFit = (bowlId: BowlId) => {
    soundEngine.playGrommetSnap();
    onSelectBowl(bowlId);
    setSnapPulse(true);
    window.setTimeout(() => setSnapPulse(false), 320);
  };

  return (
    <div className="relative flex h-full w-full flex-col justify-between px-6 pt-5 pb-6 md:px-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wider text-amber-400/90 uppercase">
            Stage 02 · Upper Stem &amp; Grommet
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold tracking-wide text-amber-50 md:text-3xl">
            Pair the Chillam Bowl
          </h2>
          <p className="mt-1 text-sm text-stone-300/85">
            Drag a chillam onto the rubber grommet or click a bowl on the tray to snap it into place.
          </p>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-black/60 px-4 py-2.5 text-xs text-stone-300 backdrop-blur-md">
          <span className="text-stone-400">Active Pipe:</span>{' '}
          <span className="font-semibold text-amber-200">{hookah.name}</span>
          <span aria-hidden="true" className="mx-2 text-amber-500/50">·</span>
          <span className="text-stone-400">{hookah.drawStyle}</span>
        </div>
      </div>

      {/* Main Split: Zoomed Upper Stem Drop Zone (Left) + Chillam Tray (Right) */}
      <div className="my-auto grid grid-cols-1 items-center gap-6 py-2 md:grid-cols-12">
        {/* Left: Zoomed Hookah Stem & Grommet Target */}
        <div className="relative flex flex-col items-center justify-center md:col-span-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDropActive(true);
            }}
            onDragLeave={() => setDropActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDropActive(false);
              const bowlId = e.dataTransfer.getData('text/bowl-id') as BowlId;
              if (bowlId) {
                triggerFit(bowlId);
              } else if (draggingBowl) {
                triggerFit(draggingBowl);
              }
              setDraggingBowl(null);
            }}
            className={`relative flex h-64 w-64 items-center justify-center rounded-2xl border transition-all duration-200 md:h-72 md:w-72 ${
              dropActive
                ? 'border-amber-400 bg-amber-950/40 shadow-[0_0_38px_rgba(245,158,11,0.35)] scale-[1.02]'
                : selectedBowlId
                ? 'border-amber-500/35 bg-black/45'
                : 'border-dashed border-amber-400/45 bg-black/40'
            }`}
          >
            {/* Zoomed view focusing on top stem + tray + grommet */}
            <div className="relative h-full w-full overflow-hidden rounded-2xl flex items-center justify-center">
              <div
                className={`transition-transform duration-300 ${
                  snapPulse ? 'translate-y-1.5 scale-[1.03]' : 'translate-y-0 scale-100'
                }`}
              >
                <HookahSvg
                  hookahId={selectedHookahId}
                  className="h-72 w-56 translate-y-12"
                  waterFilled={waterFilled}
                  iceCubesAdded={iceCubesAdded}
                  selectedBowlId={selectedBowlId}
                  showHose={false}
                />
              </div>

              {/* Grommet Target Ring Hint when empty */}
              {!selectedBowlId && (
                <div className="pointer-events-none absolute top-11 flex flex-col items-center">
                  <div
                    className={`h-12 w-24 rounded-full border-2 border-dashed transition-colors ${
                      dropActive ? 'border-amber-300 bg-amber-500/20' : 'border-amber-400/60 bg-amber-500/10'
                    }`}
                  />
                  <span className="mt-1.5 rounded bg-black/75 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                    Drop Chillam Here
                  </span>
                </div>
              )}
            </div>
          </div>

          {selectedBowl && (
            <div className="mt-2.5 text-center text-xs text-stone-300">
              <span className="font-semibold text-amber-300">{selectedBowl.name}</span>
              <span aria-hidden="true" className="mx-1.5 text-stone-500">·</span>
              <span>{selectedBowl.heatProfile}</span>
              {selectedBowl.id === hookah.bestBowlId && (
                <span className="ml-2 font-medium text-emerald-300">(Ideal Match)</span>
              )}
            </div>
          )}
        </div>

        {/* Right: Velvet & Mahogany Chillam Tray */}
        <div className="md:col-span-7">
          <div className="rounded-2xl border border-amber-500/20 bg-black/55 p-4 backdrop-blur-md">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-stone-200 uppercase">
                Chillam Presentation Tray
              </span>
              <span className="text-xs text-stone-400">
                Drag or click to fit onto grommet
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {BOWLS.map((bowl) => {
                const isSelected = selectedBowlId === bowl.id;
                const isBestMatch = hookah.bestBowlId === bowl.id;

                return (
                  <button
                    key={bowl.id}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      setDraggingBowl(bowl.id);
                      e.dataTransfer.setData('text/bowl-id', bowl.id);
                    }}
                    onDragEnd={() => {
                      setDraggingBowl(null);
                      setDropActive(false);
                    }}
                    onClick={() => triggerFit(bowl.id)}
                    className={`group relative flex items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200 cursor-grab active:cursor-grabbing ${
                      isSelected
                        ? 'border-amber-400/80 bg-amber-950/40 shadow-[0_0_24px_rgba(245,158,11,0.2)]'
                        : 'border-white/10 bg-stone-950/60 hover:border-amber-500/45 hover:bg-stone-900/75'
                    }`}
                  >
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-black/45 p-1">
                      <BowlSvg bowlId={bowl.id} className="h-18 w-18 transition-transform duration-200 group-hover:scale-105" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-stone-100">
                          {bowl.name}
                        </p>
                        {isSelected && (
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-stone-950">
                            <Check className="h-3 w-3 stroke-[2.5]" />
                          </span>
                        )}
                      </div>

                      <p className="mt-0.5 text-[11px] text-stone-400">
                        {bowl.material} · {bowl.holeStyle}
                      </p>

                      {isBestMatch && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          Best Match for {hookah.subtitle.split(' ')[0]}
                        </p>
                      )}

                      <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-stone-300/80">
                        {bowl.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Nav */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/60 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={onPrevStage}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-stone-200 whitespace-nowrap shrink-0 hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Pipes
        </button>

        <button
          type="button"
          disabled={!selectedBowlId}
          onClick={onNextStage}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 whitespace-nowrap shrink-0 transition-all hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-stone-700 disabled:text-stone-400"
        >
          Pack Shisha Flavour
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
