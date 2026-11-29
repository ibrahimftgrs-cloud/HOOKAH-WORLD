/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Palette, RotateCcw, Sparkles, Star, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { RecipeBookModal, VipOrderTicketCard } from './components/CareerAndRecipeOverlays';
import { LoungeControlDock } from './components/LoungeControlDock';
import {
  COALS,
  detectSecretMix,
  evaluateVipOrder,
  generateVipOrder,
  LOUNGE_THEMES,
  SECRET_MIXES,
} from './data/loungeData';
import { HookahLoungeEngine } from './three/HookahLoungeEngine';
import {
  BowlId,
  CareerProgress,
  CoalPieceState,
  CoalTypeId,
  CustomMixRecipe,
  FlavourId,
  FoilHole,
  GameMode,
  HookahSessionState,
  LoungeThemeId,
  OrderEvaluationResult,
  StageId,
  VipOrderTicket,
} from './types/hookah';

const STORAGE_KEYS = {
  discovered: 'rm3d_discovered_mixes_v1',
  custom: 'rm3d_custom_mixes_v1',
  career: 'rm3d_career_progress_v1',
};

const STAGE_LABELS = [
  { id: 1 as const, short: 'Hookahs' },
  { id: 2 as const, short: 'Chillams' },
  { id: 3 as const, short: 'Flavours' },
  { id: 4 as const, short: 'Foil' },
  { id: 5 as const, short: 'Coals' },
  { id: 6 as const, short: 'Session' },
];

function createCoalsForType(coalTypeId: CoalTypeId): CoalPieceState[] {
  const spec = COALS.find((c) => c.id === coalTypeId) ?? COALS[0];
  return Array.from({ length: spec.pieceCount }, (_, idx) => ({
    id: idx + 1,
    location: 'rack',
    heat: 0,
    flipped: false,
    ashLevel: 0,
    burnerSlot: idx,
  }));
}

function createInitialState(theme: LoungeThemeId = 'royal-gold'): HookahSessionState {
  return {
    stage: 1,
    selectedHookahId: 'khalil-kamanja',
    waterFilled: true,
    iceCubesAdded: false,
    mintLemonAdded: false,
    ledPuckColor: 'none',
    waterTint: 'clear',
    selectedBowlId: 'egyptian-clay',
    selectedFlavours: ['af-double-apple'],
    tobaccoFillPercent: 45,
    tobaccoClumps: [],
    foilApplied: false,
    foilTension: 0,
    foilHoles: [],
    selectedCoalTypeId: 'coconut-25',
    coals: createCoalsForType('coconut-25'),
    coalPlacementMode: 'balanced',
    sessionPuffs: 0,
    bowlHeat: 158,
    loungeTheme: theme,
    oRingCount: 0,
    oRingStreak: 0,
  };
}

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [session, setSession] = useState<HookahSessionState>(() => createInitialState('royal-gold'));
  const [gameMode, setGameMode] = useState<GameMode>('free');
  const [musicOn, setMusicOn] = useState(false);
  const [isInhaling, setIsInhaling] = useState(false);
  const [smokeCharge, setSmokeCharge] = useState(0);

  // Career State
  const [career, setCareer] = useState<CareerProgress>(() =>
    readJsonStorage<CareerProgress>(STORAGE_KEYS.career, {
      cash: 0,
      reputationXp: 0,
      totalStars: 0,
      ordersServed: 0,
    })
  );
  const [guestIndex, setGuestIndex] = useState(0);
  const [vipOrder, setVipOrder] = useState<VipOrderTicket>(() => generateVipOrder(0));
  const patienceRatioRef = useRef(1);
  const [orderEval, setOrderEval] = useState<OrderEvaluationResult | null>(null);

  // Secret Mix & Recipe Book State
  const [discoveredMixIds, setDiscoveredMixIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(STORAGE_KEYS.discovered, [])
  );
  const [customMixes, setCustomMixes] = useState<CustomMixRecipe[]>(() =>
    readJsonStorage<CustomMixRecipe[]>(STORAGE_KEYS.custom, [])
  );
  const [recipeBookOpen, setRecipeBookOpen] = useState(false);
  const [discoveryToast, setDiscoveryToast] = useState<{ name: string; profile: string } | null>(
    null
  );

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HookahLoungeEngine | null>(null);

  const inhalingRef = useRef(false);
  const chargeRef = useRef(0);
  const lastExhaleAtRef = useRef(0);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  // Persist career, discovered mixes, and custom mixes
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.career, JSON.stringify(career));
    } catch {
      // Ignore storage quota errors
    }
  }, [career]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.discovered, JSON.stringify(discoveredMixIds));
    } catch {
      // Ignore
    }
  }, [discoveredMixIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.custom, JSON.stringify(customMixes));
    } catch {
      // Ignore
    }
  }, [customMixes]);

  // Mount Three.js 3D Engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new HookahLoungeEngine(mount, sessionRef.current, {
      onFoilPoke: (hole: FoilHole) => {
        soundEngine.playNeedlePoke();
        setSession((prev) => ({
          ...prev,
          foilHoles: [...prev.foilHoles, hole],
        }));
      },
      onBowlClickInStage3: (nx: number, ny: number) => {
        soundEngine.playTobaccoPinch();
        setSession((prev) => {
          const flav = prev.selectedFlavours[0] ?? 'af-double-apple';
          return {
            ...prev,
            tobaccoFillPercent: Math.min(115, prev.tobaccoFillPercent + 10),
            tobaccoClumps: [
              ...prev.tobaccoClumps,
              { flavourId: flav, x: nx, y: 0.3, z: ny, scale: 1 },
            ],
          };
        });
      },
      onSelectBowlInTray: (bowlId: BowlId) => {
        soundEngine.playGrommetSnap();
        setSession((prev) => ({ ...prev, selectedBowlId: bowlId }));
      },
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync React state changes into the 3D engine
  useEffect(() => {
    engineRef.current?.syncState(session);
  }, [session]);

  // Detect newly discovered Secret Signature Combos when flavours change
  useEffect(() => {
    const match = detectSecretMix(session.selectedFlavours);
    if (!match) return;
    if (!discoveredMixIds.includes(match.id)) {
      setDiscoveredMixIds((prev) => (prev.includes(match.id) ? prev : [...prev, match.id]));
      soundEngine.playDiscoveryChime();
      setDiscoveryToast({ name: match.name, profile: match.profile });
    }
  }, [session.selectedFlavours, discoveredMixIds]);

  // Auto-hide discovery toast after 4.2s
  useEffect(() => {
    if (!discoveryToast) return;
    const t = window.setTimeout(() => setDiscoveryToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [discoveryToast]);

  // Stage 5 Coal Burner Heat Progression Loop (stable dependency — never recreates interval per tick)
  const hasHeatingBurnerCoals =
    session.stage === 5 &&
    session.coals.some((c) => c.location === 'burner' && c.heat < 100);

  useEffect(() => {
    if (!hasHeatingBurnerCoals) return;

    const coalSpec = COALS.find((c) => c.id === session.selectedCoalTypeId) ?? COALS[0];
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setSession((prev) => ({
        ...prev,
        coals: prev.coals.map((coal) => {
          if (coal.location !== 'burner' || coal.heat >= 100) return coal;
          const speedBoost = coalSpec.isQuickLight ? 4.8 : coal.flipped ? 3.5 : 2.4;
          const nextHeat = Math.min(100, coal.heat + speedBoost);
          return {
            ...coal,
            heat: nextHeat,
            ashLevel: nextHeat > 70 ? Math.min(1, coal.ashLevel + 0.04) : coal.ashLevel,
          };
        }),
      }));
    }, 90);

    return () => window.clearInterval(timer);
  }, [hasHeatingBurnerCoals, session.selectedCoalTypeId]);

  // Stage 6 Passive Bowl Thermal Drift & Ash Accumulation
  useEffect(() => {
    if (session.stage !== 6) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setSession((prev) => {
        const coalSpec = COALS.find((c) => c.id === prev.selectedCoalTypeId) ?? COALS[0];
        const targetAmbient =
          prev.coalPlacementMode === 'center'
            ? 188 + coalSpec.heatPower * 2.2
            : prev.coalPlacementMode === 'balanced'
            ? 156 + coalSpec.heatPower * 1.4
            : 128 + coalSpec.heatPower * 0.9;
        const delta = (targetAmbient - prev.bowlHeat) * 0.05;
        return {
          ...prev,
          bowlHeat: Math.max(95, Math.min(240, prev.bowlHeat + delta)),
        };
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [session.stage]);

  // Fast-Puff Inhale Charge (~0.85s to 100% peak lungful!)
  const startInhale = useCallback(() => {
    if (sessionRef.current.stage !== 6 || inhalingRef.current) return;
    inhalingRef.current = true;
    setIsInhaling(true);
    engineRef.current?.setInhaling(true);
    soundEngine.startInhaleBubble();
  }, []);

  const stopInhale = useCallback(() => {
    if (!inhalingRef.current) return;
    inhalingRef.current = false;
    setIsInhaling(false);
    engineRef.current?.setInhaling(false);
    soundEngine.stopInhaleBubble();

    const charged = chargeRef.current;
    if (charged >= 10) {
      soundEngine.playExhaleWhoosh();
      lastExhaleAtRef.current = Date.now();
      engineRef.current?.triggerExhaleClouds(Math.max(0.45, charged / 100));
      setSession((prev) => {
        const coalSpec = COALS.find((c) => c.id === prev.selectedCoalTypeId) ?? COALS[0];
        const chillOffset = (prev.iceCubesAdded ? 2 : 0) + (prev.mintLemonAdded ? 1 : 0);
        const heatGain =
          (prev.coalPlacementMode === 'center'
            ? 12
            : prev.coalPlacementMode === 'balanced'
            ? 6
            : 2.5) +
          coalSpec.heatPower * 0.4 -
          chillOffset;

        return {
          ...prev,
          sessionPuffs: prev.sessionPuffs + 1,
          bowlHeat: Math.min(240, Math.max(95, prev.bowlHeat + heatGain)),
          coals: prev.coals.map((c) =>
            c.location === 'bowl'
              ? { ...c, ashLevel: Math.min(1, c.ashLevel + 0.045 * coalSpec.ashRate) }
              : c
          ),
        };
      });
    }
    chargeRef.current = 0;
    setSmokeCharge(0);
  }, []);

  // Rapid ~0.85s inhale ramp + auto-exhale at peak charge
  useEffect(() => {
    if (!isInhaling) return;
    const interval = window.setInterval(() => {
      if (document.hidden) {
        stopInhale();
        return;
      }
      chargeRef.current = Math.min(100, chargeRef.current + 5.5);
      setSmokeCharge(chargeRef.current);
      if (chargeRef.current >= 100) {
        stopInhale();
      }
    }, 45);
    return () => window.clearInterval(interval);
  }, [isInhaling, stopInhale]);

  const handleBlowORings = useCallback(() => {
    if (sessionRef.current.stage !== 6) return;
    soundEngine.playRingPop();
    engineRef.current?.triggerSmokeORings();
    const withinWindow = Date.now() - lastExhaleAtRef.current < 4500;
    lastExhaleAtRef.current = Date.now();
    setSession((prev) => ({
      ...prev,
      oRingCount: prev.oRingCount + 1,
      oRingStreak: withinWindow ? prev.oRingStreak + 1 : 1,
    }));
  }, []);

  // Spacebar Fast-Puff & R Key O-Rings shortcut in Stage 6
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (sessionRef.current.stage !== 6) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        startInhale();
      } else if (e.code === 'KeyR' && !e.repeat) {
        e.preventDefault();
        handleBlowORings();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && sessionRef.current.stage === 6) {
        e.preventDefault();
        stopInhale();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startInhale, stopInhale, handleBlowORings]);

  const handleRapidPuff = useCallback(() => {
    soundEngine.startInhaleBubble();
    window.setTimeout(() => {
      soundEngine.stopInhaleBubble();
      soundEngine.playExhaleWhoosh();
      lastExhaleAtRef.current = Date.now();
      engineRef.current?.triggerExhaleClouds(1.0);
      setSession((prev) => ({
        ...prev,
        sessionPuffs: prev.sessionPuffs + 1,
        bowlHeat: Math.min(240, prev.bowlHeat + (prev.coalPlacementMode === 'center' ? 9 : 4)),
      }));
    }, 220);
  }, []);

  const handleTapAsh = useCallback(() => {
    soundEngine.playCoalClack();
    engineRef.current?.triggerAshTap();
    setSession((prev) => ({
      ...prev,
      bowlHeat: Math.max(115, prev.bowlHeat - 10),
      coals: prev.coals.map((c) =>
        c.location === 'bowl' ? { ...c, ashLevel: Math.max(0.08, c.ashLevel - 0.6) } : c
      ),
    }));
  }, []);

  const handleToggleMusic = useCallback(() => {
    setMusicOn(soundEngine.toggleMusic());
  }, []);

  const handleResetSession = useCallback(() => {
    soundEngine.stopInhaleBubble();
    soundEngine.playGlassClink();
    setSession((prev) => createInitialState(prev.loungeTheme));
  }, []);

  const handleServeVipOrder = useCallback(() => {
    if (orderEval) return;
    const result = evaluateVipOrder(sessionRef.current, vipOrder, patienceRatioRef.current);
    setOrderEval(result);
    if (result.stars >= 4) {
      soundEngine.playDiscoveryChime();
    } else {
      soundEngine.playGlassClink();
    }
    setCareer((prev) => ({
      cash: prev.cash + result.totalTip,
      reputationXp: prev.reputationXp + result.xpEarned,
      totalStars: prev.totalStars + result.stars,
      ordersServed: prev.ordersServed + 1,
    }));
  }, [orderEval, vipOrder]);

  const handleNextVipGuest = useCallback(() => {
    const nextIdx = guestIndex + 1;
    const nextOrder = generateVipOrder(nextIdx);
    setGuestIndex(nextIdx);
    setVipOrder(nextOrder);
    patienceRatioRef.current = 1;
    setOrderEval(null);
    handleResetSession();
  }, [guestIndex, handleResetSession]);

  const handleSaveCustomMix = useCallback((name: string) => {
    const newMix: CustomMixRecipe = {
      id: `custom-${Date.now()}`,
      name,
      flavours: [...sessionRef.current.selectedFlavours],
      createdAt: Date.now(),
    };
    soundEngine.playDiscoveryChime();
    setCustomMixes((prev) => [newMix, ...prev]);
  }, []);

  const handleDeleteCustomMix = useCallback((id: string) => {
    setCustomMixes((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const handleLoadMixFlavours = useCallback((flavours: FlavourId[]) => {
    soundEngine.playTobaccoPinch();
    setSession((prev) => ({
      ...prev,
      selectedFlavours: flavours.slice(0, 3),
      tobaccoFillPercent: Math.max(prev.tobaccoFillPercent, 70),
    }));
  }, []);

  const handleCloseRecipeBook = useCallback(() => setRecipeBookOpen(false), []);
  const handleOpenRecipeBook = useCallback(() => setRecipeBookOpen(true), []);

  const handleSelectHookah = useCallback((id: HookahSessionState['selectedHookahId']) => {
    soundEngine.playGlassClink();
    soundEngine.playWaterFill();
    setSession((prev) => ({ ...prev, selectedHookahId: id, waterFilled: true }));
  }, []);

  const handleToggleIce = useCallback(() => {
    soundEngine.playDropSplash();
    setSession((prev) => ({ ...prev, iceCubesAdded: !prev.iceCubesAdded }));
  }, []);

  const handleToggleMintLemon = useCallback(() => {
    soundEngine.playDropSplash();
    setSession((prev) => ({ ...prev, mintLemonAdded: !prev.mintLemonAdded }));
  }, []);

  const handleSelectLedPuck = useCallback((color: HookahSessionState['ledPuckColor']) => {
    soundEngine.playGlassClink();
    setSession((prev) => ({ ...prev, ledPuckColor: color }));
  }, []);

  const handleSelectWaterTint = useCallback((tint: HookahSessionState['waterTint']) => {
    soundEngine.playWaterFill();
    setSession((prev) => ({ ...prev, waterTint: tint }));
  }, []);

  const handleSelectBowl = useCallback((id: BowlId) => {
    soundEngine.playGrommetSnap();
    setSession((prev) => ({ ...prev, selectedBowlId: id }));
  }, []);

  const handleToggleFlavour = useCallback((id: FlavourId) => {
    soundEngine.playTobaccoPinch();
    setSession((prev) => {
      const exists = prev.selectedFlavours.includes(id);
      if (exists) {
        if (prev.selectedFlavours.length <= 1) return prev;
        return { ...prev, selectedFlavours: prev.selectedFlavours.filter((f) => f !== id) };
      }
      const next =
        prev.selectedFlavours.length >= 3
          ? [...prev.selectedFlavours.slice(1), id]
          : [...prev.selectedFlavours, id];
      return { ...prev, selectedFlavours: next };
    });
  }, []);

  const handleAddTobaccoPinch = useCallback((flavourId: FlavourId) => {
    soundEngine.playTobaccoPinch();
    setSession((prev) => ({
      ...prev,
      tobaccoFillPercent: Math.min(115, prev.tobaccoFillPercent + 10),
      tobaccoClumps: [
        ...prev.tobaccoClumps,
        {
          flavourId,
          x: (Math.random() - 0.5) * 0.8,
          y: 0.3,
          z: (Math.random() - 0.5) * 0.8,
          scale: 1,
        },
      ],
    }));
  }, []);

  const handleRemoveTobaccoPinch = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      tobaccoFillPercent: Math.max(0, prev.tobaccoFillPercent - 10),
      tobaccoClumps: prev.tobaccoClumps.slice(0, -1),
    }));
  }, []);

  const handleApplyFoil = useCallback(() => {
    soundEngine.playFoilCrinkle();
    setSession((prev) => ({ ...prev, foilApplied: true, foilTension: 45 }));
  }, []);

  const handleStretchFoil = useCallback(() => {
    soundEngine.playFoilCrinkle();
    setSession((prev) => ({ ...prev, foilTension: 100 }));
  }, []);

  const handleResetFoil = useCallback(() => {
    soundEngine.playFoilCrinkle();
    setSession((prev) => ({
      ...prev,
      foilApplied: true,
      foilTension: 100,
      foilHoles: [],
    }));
  }, []);

  const handleSelectCoalType = useCallback((id: CoalTypeId) => {
    soundEngine.playCoalClack();
    setSession((prev) => ({
      ...prev,
      selectedCoalTypeId: id,
      coals: createCoalsForType(id),
    }));
  }, []);

  const handlePlaceAllCoalsOnBurner = useCallback(() => {
    const spec = COALS.find((c) => c.id === sessionRef.current.selectedCoalTypeId) ?? COALS[0];
    soundEngine.playCoalClack();
    soundEngine.playCoalSizzle(spec.isQuickLight);
    setSession((prev) => ({
      ...prev,
      coals: prev.coals.map((c, idx) => ({
        ...c,
        location: 'burner',
        burnerSlot: idx,
      })),
    }));
  }, []);

  const handleFlipCoals = useCallback(() => {
    soundEngine.playCoalClack();
    setSession((prev) => ({
      ...prev,
      coals: prev.coals.map((c) =>
        c.location === 'burner'
          ? { ...c, flipped: true, heat: Math.min(100, c.heat + 12) }
          : c
      ),
    }));
  }, []);

  const handlePlaceCoalsOnBowl = useCallback(() => {
    soundEngine.playCoalClack();
    soundEngine.playCoalSizzle();
    setSession((prev) => ({
      ...prev,
      coals: prev.coals.map((c) =>
        c.location === 'burner' && c.heat >= 95
          ? { ...c, location: 'bowl', heat: 100 }
          : c
      ),
    }));
  }, []);

  const handleChangeCoalMode = useCallback((mode: HookahSessionState['coalPlacementMode']) => {
    soundEngine.playCoalClack();
    setSession((prev) => ({
      ...prev,
      coalPlacementMode: mode,
      bowlHeat:
        mode === 'center'
          ? Math.min(240, prev.bowlHeat + 16)
          : mode === 'edge'
          ? Math.max(115, prev.bowlHeat - 18)
          : prev.bowlHeat,
    }));
  }, []);

  const handlePurgeVase = useCallback(() => {
    soundEngine.playPurgeWhoosh();
    engineRef.current?.triggerPurgeClouds();
    setSession((prev) => ({
      ...prev,
      bowlHeat: Math.max(110, prev.bowlHeat - 24),
    }));
  }, []);

  const handleGoStage = useCallback((stage: StageId) => {
    setSession((prev) => {
      if (stage === 6 && prev.coals.every((c) => c.location !== 'bowl')) {
        return {
          ...prev,
          stage,
          foilApplied: true,
          foilTension: 100,
          coals: prev.coals.map((c) => ({
            ...c,
            location: 'bowl',
            heat: 100,
            ashLevel: 0.45,
          })),
        };
      }
      return { ...prev, stage };
    });
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#09080B] text-stone-100 select-none">
      {/* Dedicated Unobstructed 3D WebGL Viewport */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* Top Bar HUD (Solid/Semi-Transparent Dark Matte — Zero Backdrop Blur over WebGL) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
        {/* Top-Left: Brand + Game Mode Switcher + Career Stats */}
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-amber-500/25 bg-[#121214]/94 px-3 py-1.5">
          <span className="font-display text-sm font-semibold tracking-wider text-amber-200 whitespace-nowrap">
            Royal Majlis 3D
          </span>

          <div className="flex items-center rounded-lg bg-black/60 p-0.5">
            <button
              type="button"
              onClick={() => setGameMode('free')}
              className={`rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                gameMode === 'free'
                  ? 'bg-amber-500 text-stone-950 font-semibold'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              Free Chill
            </button>
            <button
              type="button"
              onClick={() => setGameMode('career')}
              className={`rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                gameMode === 'career'
                  ? 'bg-emerald-500 text-stone-950 font-semibold'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              Lounge Career
            </button>
          </div>

          {gameMode === 'career' && (
            <div className="hidden items-center gap-2 border-l border-white/10 pl-2.5 font-mono-tabular text-[11px] sm:flex">
              <span className="font-semibold text-emerald-300">${career.cash}</span>
              <span className="inline-flex items-center gap-0.5 text-amber-300">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {career.totalStars}
              </span>
              <span className="inline-flex items-center gap-0.5 text-stone-300">
                <Award className="h-3 w-3 text-violet-300" />
                {career.reputationXp} XP
              </span>
            </div>
          )}
        </div>

        {/* Top-Center: 6-Stage Interactive Stepper */}
        <nav
          aria-label="3D Simulator Stages"
          className="pointer-events-auto flex items-center gap-1 overflow-x-auto rounded-xl border border-white/10 bg-[#121214]/94 p-1"
        >
          {STAGE_LABELS.map((item) => {
            const active = session.stage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSession((prev) => ({ ...prev, stage: item.id as StageId }))}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-amber-500 text-stone-950 font-semibold'
                    : 'text-stone-300 hover:bg-white/10'
                }`}
              >
                <span className="font-mono-tabular text-[11px] opacity-80">0{item.id}</span>
                <span>{item.short}</span>
              </button>
            );
          })}
        </nav>

        {/* Top-Right: Lounge Theme Switcher + Audio + Reset */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div
            aria-label="Lounge Atmosphere Theme"
            className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#121214]/94 p-1"
          >
            <Palette className="ml-1 hidden h-3.5 w-3.5 text-amber-300 sm:block" />
            {LOUNGE_THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                onClick={() => setSession((prev) => ({ ...prev, loungeTheme: theme.id }))}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                  session.loungeTheme === theme.id
                    ? 'bg-white/15 text-white'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: theme.swatch }}
                />
                {theme.short}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleToggleMusic}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 ${
              musicOn
                ? 'border-amber-400/60 bg-amber-950/90 text-amber-200'
                : 'border-white/15 bg-[#121214]/94 text-stone-300 hover:bg-white/10'
            }`}
          >
            {musicOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{musicOn ? 'Audio On' : 'Audio Off'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetSession}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#121214]/94 px-3 py-2 text-xs font-medium text-stone-300 whitespace-nowrap shrink-0 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </header>

      {/* VIP Guest Order Ticket Card (Career Mode Top-Left) */}
      {gameMode === 'career' && (
        <VipOrderTicketCard
          order={vipOrder}
          session={session}
          patienceRatioRef={patienceRatioRef}
          evaluation={orderEval}
          onServeOrder={handleServeVipOrder}
          onNextGuest={handleNextVipGuest}
        />
      )}

      {/* Secret Mix Discovery Toast */}
      {discoveryToast && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-30 -translate-x-1/2">
          <div className="flex items-center gap-2.5 rounded-xl border border-amber-400/65 bg-[#161310]/96 px-4 py-2.5 shadow-2xl">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <div className="text-xs">
              <span className="font-semibold text-amber-200">
                Secret Mix Discovered: &ldquo;{discoveryToast.name}&rdquo;
              </span>
              <span className="ml-2 text-stone-300">{discoveryToast.profile}</span>
            </div>
          </div>
        </div>
      )}

      {/* Secret Mix & Custom Recipe Book Modal */}
      <RecipeBookModal
        open={recipeBookOpen}
        discoveredIds={discoveredMixIds}
        customMixes={customMixes}
        currentFlavours={session.selectedFlavours}
        onClose={handleCloseRecipeBook}
        onLoadMix={handleLoadMixFlavours}
        onSaveCustomMix={handleSaveCustomMix}
        onDeleteCustomMix={handleDeleteCustomMix}
      />

      {/* Collapsible Bottom Control Dock */}
      <LoungeControlDock
        session={session}
        isInhaling={isInhaling}
        smokeCharge={smokeCharge}
        discoveredMixCount={discoveredMixIds.length}
        totalSecretMixCount={SECRET_MIXES.length}
        onSelectHookah={handleSelectHookah}
        onToggleIce={handleToggleIce}
        onToggleMintLemon={handleToggleMintLemon}
        onSelectLedPuck={handleSelectLedPuck}
        onSelectWaterTint={handleSelectWaterTint}
        onSelectBowl={handleSelectBowl}
        onToggleFlavour={handleToggleFlavour}
        onAddTobaccoPinch={handleAddTobaccoPinch}
        onRemoveTobaccoPinch={handleRemoveTobaccoPinch}
        onOpenRecipeBook={handleOpenRecipeBook}
        onApplyFoil={handleApplyFoil}
        onStretchFoil={handleStretchFoil}
        onResetFoil={handleResetFoil}
        onSelectCoalType={handleSelectCoalType}
        onPlaceAllCoalsOnBurner={handlePlaceAllCoalsOnBurner}
        onFlipCoals={handleFlipCoals}
        onPlaceCoalsOnBowl={handlePlaceCoalsOnBowl}
        onStartInhale={startInhale}
        onStopInhale={stopInhale}
        onRapidPuff={handleRapidPuff}
        onBlowORings={handleBlowORings}
        onTapAsh={handleTapAsh}
        onChangeCoalMode={handleChangeCoalMode}
        onPurgeVase={handlePurgeVase}
        onResetSession={handleResetSession}
        onGoStage={handleGoStage}
      />
    </div>
  );
}
