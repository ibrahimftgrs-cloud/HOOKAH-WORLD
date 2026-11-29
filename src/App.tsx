/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Eye,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { RecipeBookModal, VipOrderTicketCard } from './components/CareerAndRecipeOverlays';
import { LoungeControlDock } from './components/LoungeControlDock';
import {
  AudioMixerModal,
  PerfMonitorOverlay,
  StudioEnvironmentModal,
  WorkshopProgressionModal,
} from './components/LoungeModals';
import {
  ACHIEVEMENTS,
  COALS,
  detectSecretMix,
  evaluateVipOrder,
  generateDailyChallenges,
  generateVipOrder,
  getPlayerRank,
  LOUNGE_ENVIRONMENTS,
  SECRET_MIXES,
} from './data/loungeData';
import { HookahInspectView, HookahLoungeEngine } from './three/HookahLoungeEngine';
import {
  AudioSettings,
  BowlId,
  CameraMode,
  CareerProgress,
  CoalPieceState,
  CoalTypeId,
  CustomMixRecipe,
  DailyChallengeItem,
  EnginePerfMetrics,
  FlavourId,
  FoilHole,
  GameMode,
  HookahCustomization,
  HookahSessionState,
  LoungeEnvironmentId,
  LoungeThemeId,
  OrderEvaluationResult,
  QualityPresetId,
  SavedSetupPreset,
  StageId,
  TimeOfDayId,
  VipOrderTicket,
  WeatherModeId,
} from './types/hookah';

const STORAGE_KEYS = {
  discovered: 'rm3d_discovered_mixes_v1',
  custom: 'rm3d_custom_mixes_v1',
  career: 'rm3d_career_progress_v1',
  customization: 'rm3d_customization_v1',
  presets: 'rm3d_presets_v1',
  achievements: 'rm3d_achievements_v1',
  daily: 'rm3d_daily_v1',
  audio: 'rm3d_audio_v1',
  quality: 'rm3d_quality_v1',
};

const DEFAULT_CUSTOMIZATION: HookahCustomization = {
  stemFinish: 'default',
  hoseStyle: 'classic-black',
  mouthpieceFinish: 'match-stem',
};

const DEFAULT_AUDIO: AudioSettings = {
  master: 0.85,
  music: 0.55,
  sfx: 0.85,
  ambience: 0.5,
};

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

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

function createInitialState(
  overrides?: Partial<
    Pick<
      HookahSessionState,
      | 'loungeTheme'
      | 'loungeEnvironment'
      | 'cameraMode'
      | 'timeOfDay'
      | 'weatherMode'
      | 'hazeDensity'
      | 'customization'
    >
  >
): HookahSessionState {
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
    loungeTheme: overrides?.loungeTheme ?? 'royal-gold',
    loungeEnvironment: overrides?.loungeEnvironment ?? 'modern-luxury',
    cameraMode: overrides?.cameraMode ?? 'third-person',
    timeOfDay: overrides?.timeOfDay ?? 'night',
    weatherMode: overrides?.weatherMode ?? 'clear',
    hazeDensity: overrides?.hazeDensity ?? 35,
    customization: overrides?.customization ?? DEFAULT_CUSTOMIZATION,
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

const PerfToggleButton: React.FC<{
  open: boolean;
  subscribePerf: (listener: (metrics: EnginePerfMetrics) => void) => () => void;
  onToggle: () => void;
}> = React.memo(({ open, subscribePerf, onToggle }) => {
  const [fps, setFps] = useState<number | null>(null);

  useEffect(() => {
    if (!open) {
      setFps(null);
      return;
    }
    return subscribePerf((m) => setFps(m.fps));
  }, [open, subscribePerf]);

  return (
    <button
      type="button"
      onClick={onToggle}
      title="Toggle Real-Time FPS & Render Quality HUD"
      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 ${
        open
          ? 'border-emerald-400/60 bg-emerald-950/90 text-emerald-200'
          : 'border-white/15 bg-[#121214]/94 text-stone-300 hover:bg-white/10'
      }`}
    >
      <Activity className="h-3.5 w-3.5" />
      {open && fps !== null && <span className="font-mono-tabular text-[11px]">{fps}</span>}
    </button>
  );
});

export default function App() {
  const [session, setSession] = useState<HookahSessionState>(() =>
    createInitialState({
      customization: readJsonStorage<HookahCustomization>(
        STORAGE_KEYS.customization,
        DEFAULT_CUSTOMIZATION
      ),
    })
  );
  const [gameMode, setGameMode] = useState<GameMode>('free');
  const [musicOn, setMusicOn] = useState(false);
  const [isInhaling, setIsInhaling] = useState(false);
  const [inspectView, setInspectView] = useState<HookahInspectView>('full');
  const [inspectSpin, setInspectSpin] = useState(true);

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

  // Phases 3-8 Modals, Progression, Audio & Perf State
  const [studioOpen, setStudioOpen] = useState(false);
  const [workshopOpen, setWorkshopOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [perfOpen, setPerfOpen] = useState(false);
  const perfSubscribersRef = useRef(new Set<(metrics: EnginePerfMetrics) => void>());
  const subscribePerf = useCallback((listener: (metrics: EnginePerfMetrics) => void) => {
    perfSubscribersRef.current.add(listener);
    return () => {
      perfSubscribersRef.current.delete(listener);
    };
  }, []);

  const [qualityPreset, setQualityPreset] = useState<QualityPresetId>(() =>
    readJsonStorage<QualityPresetId>(STORAGE_KEYS.quality, 'auto')
  );
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() =>
    readJsonStorage<AudioSettings>(STORAGE_KEYS.audio, DEFAULT_AUDIO)
  );
  const [savedPresets, setSavedPresets] = useState<SavedSetupPreset[]>(() =>
    readJsonStorage<SavedSetupPreset[]>(STORAGE_KEYS.presets, [])
  );
  const [unlockedAchievementIds, setUnlockedAchievementIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(STORAGE_KEYS.achievements, [])
  );
  const [dailyState, setDailyState] = useState<{ dateKey: string; items: DailyChallengeItem[] }>(
    () => {
      const today = getTodayDateKey();
      const stored = readJsonStorage<{ dateKey: string; items: DailyChallengeItem[] } | null>(
        STORAGE_KEYS.daily,
        null
      );
      if (stored && stored.dateKey === today && Array.isArray(stored.items) && stored.items.length) {
        return stored;
      }
      return { dateKey: today, items: generateDailyChallenges(today) };
    }
  );
  const [achievementToast, setAchievementToast] = useState<{
    title: string;
    rewardCash: number;
    rewardXp: number;
  } | null>(null);

  const userInteractedRef = useRef(false);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HookahLoungeEngine | null>(null);

  const inhalingRef = useRef(false);
  const chargeRef = useRef(0);
  const smokeChargeBarRef = useRef<HTMLDivElement | null>(null);
  const lastExhaleAtRef = useRef(0);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  // Persist career, discovered mixes, custom mixes, presets, achievements, daily, audio & quality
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

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.customization, JSON.stringify(session.customization));
    } catch {
      // Ignore
    }
  }, [session.customization]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(savedPresets));
    } catch {
      // Ignore
    }
  }, [savedPresets]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.achievements, JSON.stringify(unlockedAchievementIds));
    } catch {
      // Ignore
    }
  }, [unlockedAchievementIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.daily, JSON.stringify(dailyState));
    } catch {
      // Ignore
    }
  }, [dailyState]);

  useEffect(() => {
    soundEngine.setVolumes(audioSettings);
    try {
      window.localStorage.setItem(STORAGE_KEYS.audio, JSON.stringify(audioSettings));
    } catch {
      // Ignore
    }
  }, [audioSettings]);

  useEffect(() => {
    engineRef.current?.setQualityPreset(qualityPreset);
    try {
      window.localStorage.setItem(STORAGE_KEYS.quality, JSON.stringify(qualityPreset));
    } catch {
      // Ignore
    }
  }, [qualityPreset]);

  useEffect(() => {
    soundEngine.syncWeatherAmbience(session.weatherMode, userInteractedRef.current);
  }, [session.weatherMode]);

  const advanceDailyMetric = useCallback(
    (metric: DailyChallengeItem['metric'], amount = 1) => {
      setDailyState((prev) => {
        const today = getTodayDateKey();
        const baseItems =
          prev.dateKey === today ? prev.items : generateDailyChallenges(today);
        let cashReward = 0;
        let xpReward = 0;
        let changed = false;

        const nextItems = baseItems.map((item) => {
          if (item.metric !== metric || item.completed) return item;
          const nextProg = Math.min(item.target, item.progress + amount);
          const nowDone = nextProg >= item.target;
          changed = true;
          if (nowDone) {
            cashReward += item.rewardCash;
            xpReward += item.rewardXp;
          }
          return { ...item, progress: nextProg, completed: nowDone };
        });

        if (!changed && prev.dateKey === today) return prev;
        if (cashReward > 0 || xpReward > 0) {
          soundEngine.playDiscoveryChime();
          setCareer((c) => ({
            ...c,
            cash: c.cash + cashReward,
            reputationXp: c.reputationXp + xpReward,
          }));
        }
        return { dateKey: today, items: nextItems };
      });
    },
    []
  );

  // Evaluate Achievements
  useEffect(() => {
    const candidates: Array<{ id: string; met: boolean }> = [
      { id: 'first-cloud', met: session.sessionPuffs >= 1 },
      { id: 'ring-master', met: session.oRingStreak >= 3 },
      { id: 'secret-alchemist', met: discoveredMixIds.length >= 3 },
      { id: 'house-sommelier', met: customMixes.length >= 1 },
      { id: 'vip-host', met: career.ordersServed >= 3 },
      {
        id: 'rainy-rooftop',
        met:
          session.sessionPuffs >= 1 &&
          session.loungeEnvironment === 'city-rooftop' &&
          session.weatherMode !== 'clear',
      },
      {
        id: 'majlis-tradition',
        met: session.sessionPuffs >= 1 && session.loungeEnvironment === 'arabic-majlis',
      },
      { id: 'heat-whisperer', met: session.sessionPuffs >= 15 },
    ];

    const newlyUnlocked = candidates
      .filter((c) => c.met && !unlockedAchievementIds.includes(c.id))
      .map((c) => ACHIEVEMENTS.find((a) => a.id === c.id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a));

    if (newlyUnlocked.length === 0) return;

    const totalCash = newlyUnlocked.reduce((sum, a) => sum + a.rewardCash, 0);
    const totalXp = newlyUnlocked.reduce((sum, a) => sum + a.rewardXp, 0);

    setUnlockedAchievementIds((prev) => [
      ...prev,
      ...newlyUnlocked.map((a) => a.id).filter((id) => !prev.includes(id)),
    ]);
    setCareer((c) => ({
      ...c,
      cash: c.cash + totalCash,
      reputationXp: c.reputationXp + totalXp,
    }));
    soundEngine.playDiscoveryChime();
    setAchievementToast({
      title: newlyUnlocked[0].title,
      rewardCash: totalCash,
      rewardXp: totalXp,
    });
  }, [
    session.sessionPuffs,
    session.oRingStreak,
    session.loungeEnvironment,
    session.weatherMode,
    discoveredMixIds.length,
    customMixes.length,
    career.ordersServed,
    unlockedAchievementIds,
  ]);

  // Auto-hide achievement toast
  useEffect(() => {
    if (!achievementToast) return;
    const t = window.setTimeout(() => setAchievementToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [achievementToast]);

  // Fast-Puff Inhale Charge (~0.85s to 100% peak lungful!)
  const startInhale = useCallback(() => {
    userInteractedRef.current = true;
    if (sessionRef.current.stage !== 6 || inhalingRef.current) return;
    inhalingRef.current = true;
    setIsInhaling(true);
    engineRef.current?.setInhaling(true);
    soundEngine.startInhaleBubble(0.08);
  }, []);

  const stopInhale = useCallback(() => {
    if (!inhalingRef.current) return;
    inhalingRef.current = false;
    setIsInhaling(false);
    engineRef.current?.setInhaling(false);
    soundEngine.stopInhaleBubble();

    const charged = chargeRef.current;
    if (charged >= 10) {
      soundEngine.playExhaleWhoosh(0.42);
      lastExhaleAtRef.current = Date.now();
      engineRef.current?.triggerExhaleClouds(Math.max(0.45, charged / 100));
      advanceDailyMetric('puffs', 1);
      if (
        sessionRef.current.loungeEnvironment === 'city-rooftop' &&
        sessionRef.current.weatherMode !== 'clear'
      ) {
        advanceDailyMetric('rooftop-rain', 1);
      }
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
    if (smokeChargeBarRef.current) {
      smokeChargeBarRef.current.style.transform = 'scaleX(0)';
    }
  }, [advanceDailyMetric]);

  const handleTapAsh = useCallback(() => {
    userInteractedRef.current = true;
    soundEngine.playCoalClack(0);
    engineRef.current?.triggerAshTap();
    setSession((prev) => ({
      ...prev,
      bowlHeat: Math.max(115, prev.bowlHeat - 10),
      coals: prev.coals.map((c) =>
        c.location === 'bowl' ? { ...c, ashLevel: Math.max(0.08, c.ashLevel - 0.6) } : c
      ),
    }));
  }, []);

  // Mount Three.js 3D Engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new HookahLoungeEngine(mount, sessionRef.current, {
      onFoilPoke: (hole: FoilHole) => {
        userInteractedRef.current = true;
        soundEngine.playNeedlePoke(0);
        setSession((prev) => ({
          ...prev,
          foilHoles: [...prev.foilHoles, hole],
        }));
      },
      onBowlClickInStage3: (nx: number, ny: number) => {
        userInteractedRef.current = true;
        soundEngine.playTobaccoPinch(0);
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
        userInteractedRef.current = true;
        soundEngine.playGrommetSnap(0);
        setSession((prev) => ({ ...prev, selectedBowlId: bowlId }));
      },
      onInspectViewChange: (view: HookahInspectView) => {
        setInspectView(view);
        if (view === 'hose') {
          setInspectSpin(false);
          engineRef.current?.setInspectSpin(false);
        }
      },
      onVaseClick: () => {
        userInteractedRef.current = true;
        soundEngine.playGlassClink(0);
        soundEngine.playDropSplash(0);
      },
      onCoalClickInStage5: (coalId: number) => {
        userInteractedRef.current = true;
        const curr = sessionRef.current;
        const target = curr.coals.find((c) => c.id === coalId);
        if (!target) return;
        const spec = COALS.find((c) => c.id === curr.selectedCoalTypeId) ?? COALS[0];

        if (target.location === 'rack') {
          soundEngine.playCoalClack(-0.42);
          soundEngine.playCoalSizzle(spec.isQuickLight, -0.45);
          setSession((prev) => ({
            ...prev,
            coals: prev.coals.map((c) =>
              c.id === coalId ? { ...c, location: 'burner' } : c
            ),
          }));
        } else if (target.location === 'burner' && target.heat >= 95) {
          soundEngine.playCoalClack(0);
          soundEngine.playCoalSizzle(false, 0);
          setSession((prev) => ({
            ...prev,
            coals: prev.coals.map((c) =>
              c.id === coalId ? { ...c, location: 'bowl', heat: 100 } : c
            ),
          }));
        } else if (target.location === 'burner' && target.heat >= 45 && !target.flipped) {
          soundEngine.playCoalClack(-0.42);
          setSession((prev) => ({
            ...prev,
            coals: prev.coals.map((c) =>
              c.id === coalId ? { ...c, flipped: true, heat: Math.min(100, c.heat + 12) } : c
            ),
          }));
        }
      },
      onBowlCoalTapInStage6: () => {
        handleTapAsh();
      },
      onMouthpieceInhaleStart: () => {
        startInhale();
      },
      onMouthpieceInhaleEnd: () => {
        stopInhale();
      },
      onThunder: () => {
        soundEngine.playDistantThunder();
      },
      onPerfMetrics: (metrics: EnginePerfMetrics) => {
        if (perfSubscribersRef.current.size > 0) {
          perfSubscribersRef.current.forEach((listener) => listener(metrics));
        }
      },
    });

    engine.setQualityPreset(qualityPreset);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleTapAsh, startInhale, stopInhale]); // eslint-disable-line react-hooks/exhaustive-deps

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
          const speedBoost = coalSpec.isQuickLight ? 9.6 : coal.flipped ? 7.0 : 4.8;
          const nextHeat = Math.min(100, coal.heat + speedBoost);
          return {
            ...coal,
            heat: nextHeat,
            ashLevel: nextHeat > 70 ? Math.min(1, coal.ashLevel + 0.08) : coal.ashLevel,
          };
        }),
      }));
    }, 180);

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

  // Rapid ~0.85s inhale ramp + auto-exhale at peak charge (direct DOM bar transform = 0 React renders)
  useEffect(() => {
    if (!isInhaling) return;
    const interval = window.setInterval(() => {
      if (document.hidden) {
        stopInhale();
        return;
      }
      chargeRef.current = Math.min(100, chargeRef.current + 5.5);
      if (smokeChargeBarRef.current) {
        smokeChargeBarRef.current.style.transform = `scaleX(${chargeRef.current / 100})`;
      }
      if (chargeRef.current >= 100) {
        stopInhale();
      }
    }, 45);
    return () => window.clearInterval(interval);
  }, [isInhaling, stopInhale]);

  const handleBlowORings = useCallback(() => {
    userInteractedRef.current = true;
    if (sessionRef.current.stage !== 6) return;
    soundEngine.playRingPop(0.36);
    engineRef.current?.triggerSmokeORings();
    advanceDailyMetric('orings', 1);
    const withinWindow = Date.now() - lastExhaleAtRef.current < 4500;
    lastExhaleAtRef.current = Date.now();
    setSession((prev) => ({
      ...prev,
      oRingCount: prev.oRingCount + 1,
      oRingStreak: withinWindow ? prev.oRingStreak + 1 : 1,
    }));
  }, [advanceDailyMetric]);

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
    userInteractedRef.current = true;
    soundEngine.startInhaleBubble(0.08);
    window.setTimeout(() => {
      soundEngine.stopInhaleBubble();
      soundEngine.playExhaleWhoosh(0.42);
      lastExhaleAtRef.current = Date.now();
      engineRef.current?.triggerExhaleClouds(1.0);
      advanceDailyMetric('puffs', 1);
      if (
        sessionRef.current.loungeEnvironment === 'city-rooftop' &&
        sessionRef.current.weatherMode !== 'clear'
      ) {
        advanceDailyMetric('rooftop-rain', 1);
      }
      setSession((prev) => ({
        ...prev,
        sessionPuffs: prev.sessionPuffs + 1,
        bowlHeat: Math.min(240, prev.bowlHeat + (prev.coalPlacementMode === 'center' ? 9 : 4)),
      }));
    }, 220);
  }, [advanceDailyMetric]);

  const handleToggleMusic = useCallback(() => {
    userInteractedRef.current = true;
    const active = soundEngine.toggleMusic();
    setMusicOn(active);
    soundEngine.syncWeatherAmbience(sessionRef.current.weatherMode, true);
  }, []);

  const handleResetSession = useCallback(() => {
    soundEngine.stopInhaleBubble();
    soundEngine.playGlassClink(0);
    setInspectView('full');
    setInspectSpin(true);
    engineRef.current?.setInspectSpin(true);
    setSession((prev) =>
      createInitialState({
        loungeTheme: prev.loungeTheme,
        loungeEnvironment: prev.loungeEnvironment,
        cameraMode: prev.cameraMode,
        timeOfDay: prev.timeOfDay,
        weatherMode: prev.weatherMode,
        hazeDensity: prev.hazeDensity,
        customization: prev.customization,
      })
    );
  }, []);

  const handleSelectInspectView = useCallback((view: HookahInspectView) => {
    setInspectView(view);
    engineRef.current?.setInspectView(view);
    if (view === 'hose') {
      setInspectSpin(false);
      engineRef.current?.setInspectSpin(false);
    } else if (view === 'full') {
      setInspectSpin(true);
      engineRef.current?.setInspectSpin(true);
    }
  }, []);

  const handleToggleInspectSpin = useCallback(() => {
    setInspectSpin((prev) => {
      const next = !prev;
      engineRef.current?.setInspectSpin(next);
      return next;
    });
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
    soundEngine.playCoalClack(-0.42);
    soundEngine.playCoalSizzle(spec.isQuickLight, -0.45);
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
    soundEngine.playCoalClack(-0.42);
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
    soundEngine.playCoalClack(0);
    soundEngine.playCoalSizzle(false, 0);
    setSession((prev) => ({
      ...prev,
      coals: prev.coals.map((c) =>
        c.location === 'burner' && c.heat >= 95
          ? { ...c, location: 'bowl', heat: 100 }
          : c
      ),
    }));
  }, []);

  const handleToggleCameraMode = useCallback(() => {
    setSession((prev) => ({
      ...prev,
      cameraMode: prev.cameraMode === 'third-person' ? 'first-person' : 'third-person',
    }));
  }, []);

  const handleChangeEnvironment = useCallback((loungeEnvironment: LoungeEnvironmentId) => {
    setSession((prev) => ({ ...prev, loungeEnvironment }));
  }, []);

  const handleChangeTheme = useCallback((loungeTheme: LoungeThemeId) => {
    setSession((prev) => ({ ...prev, loungeTheme }));
  }, []);

  const handleChangeTimeOfDay = useCallback((timeOfDay: TimeOfDayId) => {
    setSession((prev) => ({ ...prev, timeOfDay }));
  }, []);

  const handleChangeWeather = useCallback((weatherMode: WeatherModeId) => {
    userInteractedRef.current = true;
    setSession((prev) => ({ ...prev, weatherMode }));
  }, []);

  const handleChangeHaze = useCallback((hazeDensity: number) => {
    setSession((prev) => ({ ...prev, hazeDensity }));
  }, []);

  const handleChangeCameraMode = useCallback((cameraMode: CameraMode) => {
    setSession((prev) => ({ ...prev, cameraMode }));
  }, []);

  const handleChangeCustomization = useCallback((customization: HookahCustomization) => {
    soundEngine.playGrommetSnap(0);
    setSession((prev) => ({ ...prev, customization }));
  }, []);

  const handleSavePreset = useCallback((name: string) => {
    const curr = sessionRef.current;
    const preset: SavedSetupPreset = {
      id: `preset-${Date.now()}`,
      name,
      hookahId: curr.selectedHookahId,
      bowlId: curr.selectedBowlId,
      flavours: [...curr.selectedFlavours],
      coalTypeId: curr.selectedCoalTypeId,
      iceCubesAdded: curr.iceCubesAdded,
      mintLemonAdded: curr.mintLemonAdded,
      ledPuckColor: curr.ledPuckColor,
      waterTint: curr.waterTint,
      environment: curr.loungeEnvironment,
      loungeTheme: curr.loungeTheme,
      customization: { ...curr.customization },
      createdAt: Date.now(),
    };
    soundEngine.playDiscoveryChime();
    setSavedPresets((prev) => [preset, ...prev]);
  }, []);

  const handleLoadPreset = useCallback((preset: SavedSetupPreset) => {
    soundEngine.playGrommetSnap(0);
    setSession((prev) => ({
      ...prev,
      selectedHookahId: preset.hookahId,
      selectedBowlId: preset.bowlId,
      selectedFlavours: preset.flavours.slice(0, 3),
      selectedCoalTypeId: preset.coalTypeId,
      coals: createCoalsForType(preset.coalTypeId),
      iceCubesAdded: preset.iceCubesAdded,
      mintLemonAdded: preset.mintLemonAdded,
      ledPuckColor: preset.ledPuckColor,
      waterTint: preset.waterTint,
      loungeEnvironment: preset.environment,
      loungeTheme: preset.loungeTheme,
      customization: { ...preset.customization },
      waterFilled: true,
    }));
  }, []);

  const handleDeletePreset = useCallback((id: string) => {
    setSavedPresets((prev) => prev.filter((p) => p.id !== id));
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

        {/* Top-Right: POV + Studio + Workshop + Audio Mixer + Perf HUD + Reset */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleCameraMode}
            title="Switch 1st / 3rd Person Perspective"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 ${
              session.cameraMode === 'first-person'
                ? 'border-sky-400/70 bg-sky-950/90 text-sky-200'
                : 'border-white/15 bg-[#121214]/94 text-stone-300 hover:bg-white/10'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden md:inline">
              {session.cameraMode === 'first-person' ? '1st POV' : '3rd POV'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStudioOpen(true)}
            title="Venue, Weather, Lighting & Time of Day"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#121214]/94 px-2.5 py-2 text-xs font-medium text-stone-200 whitespace-nowrap shrink-0 hover:border-amber-400/50 hover:bg-white/10"
          >
            <Palette className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden lg:inline">
              {LOUNGE_ENVIRONMENTS.find((e) => e.id === session.loungeEnvironment)?.short ?? 'Studio'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setWorkshopOpen(true)}
            title="3D Finishes, Saved Presets & Progression"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#121214]/94 px-2.5 py-2 text-xs font-medium text-stone-200 whitespace-nowrap shrink-0 hover:border-amber-400/50 hover:bg-white/10"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden md:inline">
              Lv.{getPlayerRank(career.reputationXp).level}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleMusic}
            title="Toggle Lounge Music & Room Ambience"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 ${
              musicOn
                ? 'border-amber-400/60 bg-amber-950/90 text-amber-200'
                : 'border-white/15 bg-[#121214]/94 text-stone-300 hover:bg-white/10'
            }`}
          >
            {musicOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setAudioOpen(true)}
            title="Open Audio & Spatial Sound Mixer"
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-[#121214]/94 px-2.5 py-2 text-xs font-medium text-stone-300 whitespace-nowrap shrink-0 hover:bg-white/10"
          >
            <Sliders className="h-3.5 w-3.5" />
          </button>

          <PerfToggleButton
            open={perfOpen}
            subscribePerf={subscribePerf}
            onToggle={() => setPerfOpen((p) => !p)}
          />

          <button
            type="button"
            onClick={handleResetSession}
            title="Reset Current Hookah Session"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#121214]/94 px-2.5 py-2 text-xs font-medium text-stone-300 whitespace-nowrap shrink-0 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Reset</span>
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

      {/* Achievement Unlocked Toast */}
      {achievementToast && (
        <div
          className={`pointer-events-none fixed left-1/2 z-30 -translate-x-1/2 ${
            discoveryToast ? 'top-28' : 'top-16'
          }`}
        >
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-400/65 bg-[#0E1612]/96 px-4 py-2.5 shadow-2xl">
            <Trophy className="h-4 w-4 text-emerald-400" />
            <div className="text-xs">
              <span className="font-semibold text-emerald-200">
                Achievement: {achievementToast.title}
              </span>
              <span className="ml-2 text-amber-300">
                +${achievementToast.rewardCash} · +{achievementToast.rewardXp} XP
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Studio Environment & Atmosphere Modal */}
      <StudioEnvironmentModal
        open={studioOpen}
        environment={session.loungeEnvironment}
        loungeTheme={session.loungeTheme}
        timeOfDay={session.timeOfDay}
        weatherMode={session.weatherMode}
        hazeDensity={session.hazeDensity}
        cameraMode={session.cameraMode}
        onClose={() => setStudioOpen(false)}
        onChangeEnvironment={handleChangeEnvironment}
        onChangeTheme={handleChangeTheme}
        onChangeTimeOfDay={handleChangeTimeOfDay}
        onChangeWeather={handleChangeWeather}
        onChangeHaze={handleChangeHaze}
        onChangeCameraMode={handleChangeCameraMode}
      />

      {/* Workshop, Presets & Progression Modal */}
      <WorkshopProgressionModal
        open={workshopOpen}
        customization={session.customization}
        career={career}
        savedPresets={savedPresets}
        dailyChallenges={dailyState.items}
        unlockedAchievementIds={unlockedAchievementIds}
        onClose={() => setWorkshopOpen(false)}
        onChangeCustomization={handleChangeCustomization}
        onSavePreset={handleSavePreset}
        onLoadPreset={handleLoadPreset}
        onDeletePreset={handleDeletePreset}
      />

      {/* Spatial Audio Mixer Modal */}
      <AudioMixerModal
        open={audioOpen}
        audioSettings={audioSettings}
        musicOn={musicOn}
        weatherMode={session.weatherMode}
        onClose={() => setAudioOpen(false)}
        onChangeAudio={setAudioSettings}
        onToggleMusic={handleToggleMusic}
      />

      {/* Real-Time Engine Telemetry & Quality Preset Overlay */}
      <PerfMonitorOverlay
        open={perfOpen}
        subscribePerf={subscribePerf}
        qualityPreset={qualityPreset}
        onChangeQuality={setQualityPreset}
        onClose={() => setPerfOpen(false)}
      />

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
        smokeChargeBarRef={smokeChargeBarRef}
        inspectView={inspectView}
        inspectSpin={inspectSpin}
        discoveredMixCount={discoveredMixIds.length}
        totalSecretMixCount={SECRET_MIXES.length}
        onSelectHookah={handleSelectHookah}
        onSelectInspectView={handleSelectInspectView}
        onToggleInspectSpin={handleToggleInspectSpin}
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
