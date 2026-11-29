/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { LoungeBackdrop } from './components/LoungeBackdrop';
import { Stage1HookahSelect } from './components/stages/Stage1HookahSelect';
import { Stage2BowlPairing } from './components/stages/Stage2BowlPairing';
import { Stage3TobaccoPack } from './components/stages/Stage3TobaccoPack';
import { Stage4FoilPiercing } from './components/stages/Stage4FoilPiercing';
import { Stage5CoalHeating } from './components/stages/Stage5CoalHeating';
import { Stage6SmokeSession } from './components/stages/Stage6SmokeSession';
import { STAGE_METADATA } from './data/loungeData';
import {
  BowlId,
  CoalPlacementMode,
  FlavourId,
  FoilHole,
  HookahId,
  HookahSessionState,
  StageId,
} from './types/hookah';

function createInitialState(): HookahSessionState {
  return {
    stage: 1,
    selectedHookahId: null,
    waterFilled: false,
    iceCubesAdded: false,
    selectedBowlId: null,
    selectedFlavours: ['double-apple'],
    tobaccoFillPercent: 0,
    tobaccoPinches: [],
    foilApplied: false,
    foilTension: 0,
    foilHoles: [],
    coals: [
      { id: 1, location: 'box', heat: 0, flipped: false, burnerSlot: 0, bowlAngle: 0 },
      { id: 2, location: 'box', heat: 0, flipped: false, burnerSlot: 1, bowlAngle: 2.09 },
      { id: 3, location: 'box', heat: 0, flipped: false, burnerSlot: 2, bowlAngle: 4.18 },
    ],
    coalPlacementMode: 'balanced',
    sessionPuffs: 0,
    bowlHeat: 65,
    staleSmoke: 0,
  };
}

export default function App() {
  const [session, setSession] = useState<HookahSessionState>(createInitialState);
  const [musicOn, setMusicOn] = useState(false);

  // Determine highest unlocked stage based on current build progress
  const maxUnlockedStage: StageId = (() => {
    if (!session.selectedHookahId) return 1;
    if (!session.selectedBowlId) return 2;
    if (session.tobaccoFillPercent < 40) return 3;
    if (!session.foilApplied || session.foilTension < 95 || session.foilHoles.length < 12) return 4;
    if (session.coals.filter((c) => c.location === 'bowl').length < 3) return 5;
    return 6;
  })();

  // Stage 5 Coal Burner Heat Progression Loop
  useEffect(() => {
    if (session.stage !== 5) return;
    const hasHeating = session.coals.some((c) => c.location === 'burner' && c.heat < 100);
    if (!hasHeating) return;

    const timer = window.setInterval(() => {
      setSession((prev) => ({
        ...prev,
        coals: prev.coals.map((coal) => {
          if (coal.location !== 'burner' || coal.heat >= 100) return coal;
          const rate = coal.flipped ? 2.6 : 1.85;
          return { ...coal, heat: Math.min(100, coal.heat + rate) };
        }),
      }));
    }, 100);

    return () => window.clearInterval(timer);
  }, [session.stage, session.coals]);

  // Stage 6 Passive Bowl Heat & Stale Smoke Regulation
  useEffect(() => {
    if (session.stage !== 6) return;
    const timer = window.setInterval(() => {
      setSession((prev) => {
        const targetHeat =
          prev.coalPlacementMode === 'center'
            ? 92
            : prev.coalPlacementMode === 'balanced'
            ? 70
            : 52;
        const delta = (targetHeat - prev.bowlHeat) * 0.08;
        return {
          ...prev,
          bowlHeat: Math.max(30, Math.min(100, prev.bowlHeat + delta)),
          staleSmoke: Math.min(100, prev.staleSmoke + 0.35),
        };
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [session.stage]);

  const handleToggleMusic = () => {
    const active = soundEngine.toggleMusic();
    setMusicOn(active);
  };

  const handleResetSession = () => {
    soundEngine.stopInhaleBubble();
    soundEngine.playGlassClink();
    setSession(createInitialState());
  };

  // Stage 1 handlers
  const handleSelectHookah = (id: HookahId) => {
    setSession((prev) => ({
      ...prev,
      selectedHookahId: id,
      waterFilled: true,
    }));
  };

  const handleToggleIce = () => {
    setSession((prev) => ({
      ...prev,
      iceCubesAdded: !prev.iceCubesAdded,
    }));
  };

  // Stage 2 handlers
  const handleSelectBowl = (id: BowlId) => {
    setSession((prev) => ({
      ...prev,
      selectedBowlId: id,
    }));
  };

  // Stage 3 handlers
  const handleToggleFlavour = (id: FlavourId) => {
    setSession((prev) => {
      const exists = prev.selectedFlavours.includes(id);
      if (exists) {
        return {
          ...prev,
          selectedFlavours: prev.selectedFlavours.filter((f) => f !== id),
        };
      }
      const next =
        prev.selectedFlavours.length >= 2
          ? [prev.selectedFlavours[1], id]
          : [...prev.selectedFlavours, id];
      return { ...prev, selectedFlavours: next };
    });
  };

  const handleAddPinch = (flavourId: FlavourId, x: number, y: number) => {
    setSession((prev) => {
      if (prev.tobaccoFillPercent >= 115) return prev;
      return {
        ...prev,
        tobaccoFillPercent: Math.min(115, prev.tobaccoFillPercent + 10),
        tobaccoPinches: [
          ...prev.tobaccoPinches,
          {
            flavourId,
            x,
            y,
            angle: Math.random() * Math.PI * 2,
            scale: 0.85 + Math.random() * 0.35,
          },
        ],
      };
    });
  };

  const handleFluffOrRemove = () => {
    setSession((prev) => {
      if (prev.tobaccoPinches.length === 0) return prev;
      return {
        ...prev,
        tobaccoFillPercent: Math.max(0, prev.tobaccoFillPercent - 10),
        tobaccoPinches: prev.tobaccoPinches.slice(0, -1),
      };
    });
  };

  const handleResetPack = () => {
    setSession((prev) => ({
      ...prev,
      tobaccoFillPercent: 0,
      tobaccoPinches: [],
    }));
  };

  // Stage 4 handlers
  const handleApplyFoil = () => {
    setSession((prev) => ({ ...prev, foilApplied: true, foilTension: 28 }));
  };

  const handleStretchFoil = (delta: number) => {
    setSession((prev) => ({
      ...prev,
      foilTension: Math.min(100, prev.foilTension + delta),
    }));
  };

  const handleAddHole = (hole: FoilHole) => {
    setSession((prev) => ({
      ...prev,
      foilHoles: [...prev.foilHoles, hole],
    }));
  };

  const handleResetFoil = () => {
    setSession((prev) => ({
      ...prev,
      foilApplied: false,
      foilTension: 0,
      foilHoles: [],
    }));
  };

  // Stage 5 handlers
  const handlePlaceCoalOnBurner = (coalId: number) => {
    setSession((prev) => {
      const usedSlots = prev.coals
        .filter((c) => c.location === 'burner')
        .map((c) => c.burnerSlot);
      const nextSlot = [0, 1, 2].find((s) => !usedSlots.includes(s)) ?? 0;

      return {
        ...prev,
        coals: prev.coals.map((c) =>
          c.id === coalId ? { ...c, location: 'burner', burnerSlot: nextSlot } : c
        ),
      };
    });
  };

  const handleFlipBurnerCoals = () => {
    setSession((prev) => ({
      ...prev,
      coals: prev.coals.map((c) =>
        c.location === 'burner' && c.heat >= 45
          ? { ...c, flipped: true, heat: Math.min(100, c.heat + 8) }
          : c
      ),
    }));
  };

  const handlePlaceCoalOnBowl = (coalId: number) => {
    setSession((prev) => ({
      ...prev,
      coals: prev.coals.map((c) =>
        c.id === coalId ? { ...c, location: 'bowl', heat: 100 } : c
      ),
    }));
  };

  // Stage 6 handlers
  const handleChangeCoalMode = (mode: CoalPlacementMode) => {
    setSession((prev) => ({ ...prev, coalPlacementMode: mode }));
  };

  const handleRecordPuff = () => {
    setSession((prev) => ({
      ...prev,
      sessionPuffs: prev.sessionPuffs + 1,
      bowlHeat: Math.min(100, prev.bowlHeat + (prev.coalPlacementMode === 'center' ? 5 : 2)),
    }));
  };

  const handlePurge = () => {
    setSession((prev) => ({
      ...prev,
      staleSmoke: 0,
      bowlHeat: Math.max(40, prev.bowlHeat - 8),
    }));
  };

  return (
    <div className="min-h-screen w-full bg-[#09080A] text-stone-100 flex flex-col items-center justify-between px-3 py-3 md:px-6 md:py-4">
      {/* Top Bar: 3-Zone Contract (Brand — 6-Stage Progress Stepper — Audio/Reset Action) */}
      <header className="w-full max-w-[1280px] flex flex-wrap items-center justify-between gap-4 pb-3">
        <span className="font-display text-lg font-semibold tracking-wider text-amber-200 whitespace-nowrap shrink-0">
          Majlis Lounge
        </span>

        {/* 6-Stage Progress Stepper */}
        <nav
          aria-label="Preparation stages"
          className="flex items-center gap-1 overflow-x-auto rounded-xl border border-white/10 bg-black/60 p-1 backdrop-blur-md"
        >
          {STAGE_METADATA.map((item) => {
            const isActive = session.stage === item.id;
            const isReachable = item.id <= maxUnlockedStage;

            return (
              <button
                key={item.id}
                type="button"
                disabled={!isReachable}
                onClick={() => setSession((prev) => ({ ...prev, stage: item.id }))}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-amber-500 text-stone-950 font-semibold'
                    : isReachable
                    ? 'text-stone-200 hover:bg-white/10'
                    : 'cursor-not-allowed text-stone-500'
                }`}
              >
                <span className="font-mono-tabular text-[11px] opacity-80">0{item.id}</span>
                <span>{item.short}</span>
              </button>
            );
          })}
        </nav>

        {/* Audio & Reset Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleMusic}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              musicOn
                ? 'border-amber-400/60 bg-amber-950/50 text-amber-200'
                : 'border-white/15 bg-black/55 text-stone-300 hover:bg-white/10'
            }`}
          >
            {musicOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {musicOn ? 'Lounge Audio On' : 'Lounge Audio Off'}
          </button>

          {session.selectedHookahId && (
            <button
              type="button"
              onClick={handleResetSession}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/55 px-3 py-1.5 text-xs font-medium text-stone-300 whitespace-nowrap shrink-0 hover:bg-white/10"
              title="Start a new hookah setup"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </header>

      {/* Centered 16:9 Interactive Lounge Workbench */}
      <main className="relative flex w-full max-w-[1280px] flex-1 items-center justify-center">
        <div className="relative w-full overflow-hidden rounded-3xl border border-amber-500/20 bg-[#121214] shadow-[0_24px_80px_rgba(0,0,0,0.9)] lg:aspect-video min-h-[600px] lg:min-h-0">
          <LoungeBackdrop />

          <div className="relative z-10 h-full w-full">
            {session.stage === 1 && (
              <Stage1HookahSelect
                selectedHookahId={session.selectedHookahId}
                waterFilled={session.waterFilled}
                iceCubesAdded={session.iceCubesAdded}
                onSelectHookah={handleSelectHookah}
                onToggleIce={handleToggleIce}
                onNextStage={() => setSession((prev) => ({ ...prev, stage: 2 }))}
              />
            )}

            {session.stage === 2 && session.selectedHookahId && (
              <Stage2BowlPairing
                selectedHookahId={session.selectedHookahId}
                selectedBowlId={session.selectedBowlId}
                waterFilled={session.waterFilled}
                iceCubesAdded={session.iceCubesAdded}
                onSelectBowl={handleSelectBowl}
                onPrevStage={() => setSession((prev) => ({ ...prev, stage: 1 }))}
                onNextStage={() => setSession((prev) => ({ ...prev, stage: 3 }))}
              />
            )}

            {session.stage === 3 && session.selectedBowlId && (
              <Stage3TobaccoPack
                selectedBowlId={session.selectedBowlId}
                selectedFlavours={session.selectedFlavours}
                tobaccoFillPercent={session.tobaccoFillPercent}
                tobaccoPinches={session.tobaccoPinches}
                onToggleFlavour={handleToggleFlavour}
                onAddPinch={handleAddPinch}
                onFluffOrRemove={handleFluffOrRemove}
                onResetPack={handleResetPack}
                onPrevStage={() => setSession((prev) => ({ ...prev, stage: 2 }))}
                onNextStage={() => setSession((prev) => ({ ...prev, stage: 4 }))}
              />
            )}

            {session.stage === 4 && session.selectedBowlId && (
              <Stage4FoilPiercing
                selectedBowlId={session.selectedBowlId}
                selectedFlavours={session.selectedFlavours}
                foilApplied={session.foilApplied}
                foilTension={session.foilTension}
                foilHoles={session.foilHoles}
                onApplyFoil={handleApplyFoil}
                onStretchFoil={handleStretchFoil}
                onAddHole={handleAddHole}
                onResetFoil={handleResetFoil}
                onPrevStage={() => setSession((prev) => ({ ...prev, stage: 3 }))}
                onNextStage={() => setSession((prev) => ({ ...prev, stage: 5 }))}
              />
            )}

            {session.stage === 5 && session.selectedBowlId && (
              <Stage5CoalHeating
                selectedBowlId={session.selectedBowlId}
                coals={session.coals}
                onPlaceCoalOnBurner={handlePlaceCoalOnBurner}
                onFlipBurnerCoals={handleFlipBurnerCoals}
                onPlaceCoalOnBowl={handlePlaceCoalOnBowl}
                onPrevStage={() => setSession((prev) => ({ ...prev, stage: 4 }))}
                onNextStage={() => setSession((prev) => ({ ...prev, stage: 6 }))}
              />
            )}

            {session.stage === 6 && session.selectedHookahId && session.selectedBowlId && (
              <Stage6SmokeSession
                session={session}
                onChangeCoalMode={handleChangeCoalMode}
                onRecordPuff={handleRecordPuff}
                onPurge={handlePurge}
                onResetSession={handleResetSession}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
