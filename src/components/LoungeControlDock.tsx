import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  CircleDot,
  Citrus,
  Eye,
  Flame,
  Hammer,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Search,
  Snowflake,
  Sparkles,
  Wind,
} from 'lucide-react';
import {
  BOWLS,
  COALS,
  describeHolePattern,
  detectSecretMix,
  FLAVOURS,
  HOOKAHS,
  VASE_LED_OPTIONS,
  VASE_TINT_OPTIONS,
} from '../data/loungeData';
import {
  BowlId,
  CoalPlacementMode,
  CoalTypeId,
  FlavourId,
  HookahId,
  HookahSessionState,
  LedPuckColor,
  WaterTintId,
} from '../types/hookah';
import { HookahInspectView } from '../three/HookahLoungeEngine';
import { FlavourBrandLogo, HookahBrandBadge } from './BrandLogos';
import { BowlTemperatureGauge } from './CareerAndRecipeOverlays';

const INSPECT_VIEWS: Array<{ id: HookahInspectView; label: string }> = [
  { id: 'full', label: 'Full' },
  { id: 'base', label: 'Glass Base' },
  { id: 'stem', label: 'Stem & Hub' },
  { id: 'hose', label: 'Hose' },
  { id: 'bowl', label: 'Bowl' },
];

interface LoungeControlDockProps {
  session: HookahSessionState;
  isInhaling: boolean;
  smokeChargeBarRef: React.RefObject<HTMLDivElement | null>;
  inspectView: HookahInspectView;
  inspectSpin: boolean;
  discoveredMixCount: number;
  totalSecretMixCount: number;
  onSelectHookah: (id: HookahId) => void;
  onSelectInspectView: (view: HookahInspectView) => void;
  onToggleInspectSpin: () => void;
  onToggleIce: () => void;
  onToggleMintLemon: () => void;
  onSelectLedPuck: (color: LedPuckColor) => void;
  onSelectWaterTint: (tint: WaterTintId) => void;
  onSelectBowl: (id: BowlId) => void;
  onToggleFlavour: (id: FlavourId) => void;
  onAddTobaccoPinch: (flavourId: FlavourId) => void;
  onRemoveTobaccoPinch: () => void;
  onOpenRecipeBook: () => void;
  onApplyFoil: () => void;
  onStretchFoil: () => void;
  onResetFoil: () => void;
  onSelectCoalType: (id: CoalTypeId) => void;
  onPlaceAllCoalsOnBurner: () => void;
  onFlipCoals: () => void;
  onPlaceCoalsOnBowl: () => void;
  onStartInhale: () => void;
  onStopInhale: () => void;
  onRapidPuff: () => void;
  onBlowORings: () => void;
  onTapAsh: () => void;
  onChangeCoalMode: (mode: CoalPlacementMode) => void;
  onPurgeVase: () => void;
  onResetSession: () => void;
  onGoStage: (stage: 1 | 2 | 3 | 4 | 5 | 6) => void;
}

export const LoungeControlDock: React.FC<LoungeControlDockProps> = React.memo(({
  session,
  isInhaling,
  smokeChargeBarRef,
  inspectView,
  inspectSpin,
  discoveredMixCount,
  totalSecretMixCount,
  onSelectHookah,
  onSelectInspectView,
  onToggleInspectSpin,
  onToggleIce,
  onToggleMintLemon,
  onSelectLedPuck,
  onSelectWaterTint,
  onSelectBowl,
  onToggleFlavour,
  onAddTobaccoPinch,
  onRemoveTobaccoPinch,
  onOpenRecipeBook,
  onApplyFoil,
  onStretchFoil,
  onResetFoil,
  onSelectCoalType,
  onPlaceAllCoalsOnBurner,
  onFlipCoals,
  onPlaceCoalsOnBowl,
  onStartInhale,
  onStopInhale,
  onRapidPuff,
  onBlowORings,
  onTapAsh,
  onChangeCoalMode,
  onPurgeVase,
  onResetSession,
  onGoStage,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [hookahFilter, setHookahFilter] = useState('');
  const [flavourFilter, setFlavourFilter] = useState('');

  const activeHookah = HOOKAHS.find((h) => h.id === session.selectedHookahId) ?? HOOKAHS[0];
  const activeBowl = BOWLS.find((b) => b.id === session.selectedBowlId) ?? BOWLS[0];
  const activeCoalSpec = COALS.find((c) => c.id === session.selectedCoalTypeId) ?? COALS[0];

  const filteredHookahs = useMemo(() => {
    const q = hookahFilter.trim().toLowerCase();
    if (!q) return HOOKAHS;
    return HOOKAHS.filter(
      (h) =>
        h.brand.toLowerCase().includes(q) ||
        h.model.toLowerCase().includes(q) ||
        h.origin.toLowerCase().includes(q)
    );
  }, [hookahFilter]);

  const filteredFlavours = useMemo(() => {
    const q = flavourFilter.trim().toLowerCase();
    if (!q) return FLAVOURS;
    return FLAVOURS.filter(
      (f) =>
        f.brandName.toLowerCase().includes(q) ||
        f.name.toLowerCase().includes(q) ||
        f.notes.toLowerCase().includes(q)
    );
  }, [flavourFilter]);

  const { burnerCoals, rackCoals, bowlCoals, readyBurnerCoals, needsFlip } = useMemo(() => {
    const burner = session.coals.filter((c) => c.location === 'burner');
    const rack = session.coals.filter((c) => c.location === 'rack');
    const bowl = session.coals.filter((c) => c.location === 'bowl');
    return {
      burnerCoals: burner,
      rackCoals: rack,
      bowlCoals: bowl,
      readyBurnerCoals: burner.filter((c) => c.heat >= 95),
      needsFlip: burner.some((c) => c.heat >= 45 && !c.flipped),
    };
  }, [session.coals]);

  const activeSecretMix = useMemo(
    () => detectSecretMix(session.selectedFlavours),
    [session.selectedFlavours]
  );

  const vaseChillScore =
    (session.iceCubesAdded ? 35 : 0) +
    (session.mintLemonAdded ? 30 : 0) +
    (session.ledPuckColor !== 'none' ? 15 : 0) +
    (session.waterTint !== 'clear' ? 20 : 0);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center px-3">
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-xl border border-b-0 border-amber-500/30 bg-[#121214]/92 px-3.5 py-1 text-[11px] font-medium text-amber-200 hover:text-white"
      >
        {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        {collapsed ? 'Show Controls' : 'Hide Controls'}
      </button>

      {!collapsed && (
        <div className="pointer-events-auto w-full max-w-[1020px] rounded-2xl border border-amber-500/25 bg-[#121214]/94 p-3.5 shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
          {/* STAGE 1: 22 Hookahs + 3D Glass Vase Infusion Bar */}
          {session.stage === 1 && (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-amber-300">
                    {activeHookah.brand} — {activeHookah.model}
                  </span>
                  <span className="ml-2 text-xs text-stone-400">
                    {activeHookah.origin} · {activeHookah.height} · {activeHookah.drawStyle}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      value={hookahFilter}
                      onChange={(e) => setHookahFilter(e.target.value)}
                      placeholder="Filter 22 models..."
                      className="w-40 rounded-lg border border-white/10 bg-black/50 py-1 pr-2.5 pl-8 text-xs text-stone-100 placeholder:text-stone-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onGoStage(2)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-stone-950 whitespace-nowrap shrink-0 hover:bg-amber-400"
                  >
                    Pair Chillam
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Compact Close-Up Inspection & Rotation Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/45 px-2.5 py-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-300">
                    <Eye className="h-3 w-3 text-amber-300" />
                    Inspect:
                  </span>
                  {INSPECT_VIEWS.map((view) => (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => onSelectInspectView(view.id)}
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        inspectView === view.id
                          ? 'border-amber-400/75 bg-amber-500/20 text-amber-200'
                          : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
                      }`}
                    >
                      {view.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden text-[10px] text-stone-400 md:inline">
                    Drag to orbit · Scroll to zoom · Double-click part to focus
                  </span>
                  <button
                    type="button"
                    onClick={onToggleInspectSpin}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                      inspectSpin
                        ? 'border-amber-400/60 bg-amber-950/55 text-amber-200'
                        : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
                    }`}
                  >
                    {inspectSpin ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {inspectSpin ? 'Pause Spin' : 'Auto Spin'}
                  </button>
                </div>
              </div>

              {/* Compact Vase Infusion Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/45 px-2.5 py-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium text-stone-300">Vase Infusions:</span>
                  <button
                    type="button"
                    onClick={onToggleIce}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                      session.iceCubesAdded
                        ? 'border-sky-400/70 bg-sky-950/60 text-sky-200'
                        : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
                    }`}
                  >
                    <Snowflake className="h-3 w-3" />
                    Ice Cubes
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMintLemon}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                      session.mintLemonAdded
                        ? 'border-emerald-400/70 bg-emerald-950/60 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10'
                    }`}
                  >
                    <Citrus className="h-3 w-3" />
                    Mint &amp; Lemon
                  </button>

                  <span aria-hidden="true" className="text-stone-700">|</span>

                  <div className="flex items-center gap-1">
                    <Lightbulb className="h-3 w-3 text-stone-400" />
                    <span className="text-[11px] text-stone-400">LED:</span>
                    {VASE_LED_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        title={`LED Puck: ${opt.label}`}
                        onClick={() => onSelectLedPuck(opt.id)}
                        className={`h-4 w-4 rounded-full border transition-transform ${
                          session.ledPuckColor === opt.id
                            ? 'scale-110 border-white ring-1 ring-amber-400'
                            : 'border-white/25 opacity-70 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: opt.hex }}
                      />
                    ))}
                  </div>

                  <span aria-hidden="true" className="text-stone-700">|</span>

                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-stone-400">Tint:</span>
                    {VASE_TINT_OPTIONS.map((tint) => (
                      <button
                        key={tint.id}
                        type="button"
                        onClick={() => onSelectWaterTint(tint.id)}
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap ${
                          session.waterTint === tint.id
                            ? 'bg-white/20 text-white'
                            : 'text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {tint.label}
                      </button>
                    ))}
                  </div>
                </div>

                <span className="font-mono-tabular text-[11px] text-sky-300 whitespace-nowrap">
                  Chill &amp; Aroma +{vaseChillScore}
                </span>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {filteredHookahs.map((h) => {
                  const selected = h.id === session.selectedHookahId;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onSelectHookah(h.id)}
                      className={`flex min-w-[195px] shrink-0 items-center gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                        selected
                          ? 'border-amber-400 bg-amber-950/45'
                          : 'border-white/10 bg-black/45 hover:border-amber-500/45'
                      }`}
                    >
                      <HookahBrandBadge brand={h.brand} accent={h.accentColor} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-stone-100">
                          {h.brand}
                        </p>
                        <p className="truncate text-[11px] text-amber-300/90">{h.model}</p>
                        <p className="truncate text-[10px] text-stone-400">
                          {h.origin} · {h.height}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STAGE 2: 8 Chillams */}
          {session.stage === 2 && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-amber-300">{activeBowl.name}</span>
                  <span className="ml-2 text-xs text-stone-400">
                    {activeBowl.material} · {activeBowl.holeStyle} · {activeBowl.heatProfile}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onGoStage(1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-stone-200 hover:bg-white/10"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Pipes
                  </button>
                  <button
                    type="button"
                    onClick={() => onGoStage(3)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-stone-950 hover:bg-amber-400"
                  >
                    Pack 24 Flavours
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {BOWLS.map((b) => {
                  const selected = b.id === session.selectedBowlId;
                  const best = activeHookah.bestBowlIds.includes(b.id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onSelectBowl(b.id)}
                      className={`flex flex-col rounded-xl border p-2 text-left transition-colors ${
                        selected
                          ? 'border-amber-400 bg-amber-950/45'
                          : 'border-white/10 bg-black/45 hover:border-amber-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-semibold text-stone-100">
                          {b.name}
                        </span>
                      </div>
                      <span className="mt-0.5 truncate text-[10px] text-stone-400">
                        {b.holeStyle} · {b.capacityGrams}g
                      </span>
                      {best && (
                        <span className="mt-1 text-[10px] font-medium text-emerald-300">
                          Best Match
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STAGE 3: 24 Shisha Flavours with Custom SVG Brand Logos */}
          {session.stage === 3 && (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-amber-300">
                    Mix ({session.selectedFlavours.length}/3):
                  </span>
                  <span className="text-stone-200">
                    {session.selectedFlavours
                      .map((id) => FLAVOURS.find((f) => f.id === id)?.name)
                      .join(' + ')}
                  </span>
                  <span className="text-stone-400">·</span>
                  <span className="font-mono-tabular text-emerald-300">
                    Pack {Math.round(session.tobaccoFillPercent)}%
                  </span>
                  {activeSecretMix && (
                    <>
                      <span className="text-stone-400">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                        <Sparkles className="h-3 w-3" />
                        {activeSecretMix.name}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      value={flavourFilter}
                      onChange={(e) => setFlavourFilter(e.target.value)}
                      placeholder="Search 24 flavours..."
                      className="w-36 rounded-lg border border-white/10 bg-black/50 py-1 pr-2.5 pl-8 text-xs text-stone-100 placeholder:text-stone-500 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={onOpenRecipeBook}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-950/50 px-2.5 py-1 text-xs font-medium text-amber-200 whitespace-nowrap hover:bg-amber-900/60"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Recipes ({discoveredMixCount}/{totalSecretMixCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddTobaccoPinch(session.selectedFlavours[0] ?? 'af-double-apple')}
                    className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 text-xs font-medium text-amber-200 whitespace-nowrap hover:bg-amber-500/30"
                  >
                    + Drop Pinch
                  </button>
                  {session.tobaccoFillPercent > 0 && (
                    <button
                      type="button"
                      onClick={onRemoveTobaccoPinch}
                      className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-stone-300 whitespace-nowrap hover:bg-white/10"
                    >
                      Fluff -1
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onGoStage(2)}
                    className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-stone-200 whitespace-nowrap hover:bg-white/10"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={session.tobaccoFillPercent < 20}
                    onClick={() => onGoStage(4)}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-stone-950 whitespace-nowrap hover:bg-amber-400 disabled:bg-stone-700 disabled:text-stone-400"
                  >
                    Wrap Foil
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {filteredFlavours.map((f) => {
                  const selected = session.selectedFlavours.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        if (selected) {
                          onAddTobaccoPinch(f.id);
                        } else {
                          onToggleFlavour(f.id);
                        }
                      }}
                      className={`flex min-w-[205px] shrink-0 items-center gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                        selected
                          ? 'border-amber-400 bg-amber-950/45'
                          : 'border-white/10 bg-black/45 hover:border-amber-500/40'
                      }`}
                    >
                      <FlavourBrandLogo brandId={f.brandId} className="h-9 w-9 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-stone-100">{f.name}</p>
                        <p className="truncate text-[10px] text-amber-300/90">
                          {f.brandName} ({f.origin})
                        </p>
                        <p className="truncate text-[10px] text-stone-400">
                          {f.cutType} · {f.notes}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STAGE 4: Foil Wrapping & Unrestricted Free-Form Needle Piercing */}
          {session.stage === 4 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-amber-300">
                  {!session.foilApplied
                    ? 'Step A: Wrap Metallic Foil'
                    : session.foilTension < 95
                    ? `Step B: Crimp Foil Drum-Tight (${session.foilTension}%)`
                    : 'Step C: Click Directly on 3D Foil to Pierce Freely (No Hole Limit)'}
                </p>
                <p className="mt-0.5 text-xs text-stone-300">
                  {describeHolePattern(session.foilHoles.length)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!session.foilApplied ? (
                  <button
                    type="button"
                    onClick={onApplyFoil}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-200 px-3.5 py-1.5 text-xs font-semibold text-stone-950 hover:bg-white"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Lay Aluminum Foil
                  </button>
                ) : session.foilTension < 95 ? (
                  <button
                    type="button"
                    onClick={onStretchFoil}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-1.5 text-xs font-semibold text-stone-950 hover:bg-sky-300"
                  >
                    Crimp &amp; Stretch Taut
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onResetFoil}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-stone-300 hover:bg-white/10"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Re-Wrap Foil
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onGoStage(3)}
                  className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-stone-200 hover:bg-white/10"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={!session.foilApplied || session.foilTension < 95 || session.foilHoles.length < 1}
                  onClick={() => onGoStage(5)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-stone-950 hover:bg-amber-400 disabled:bg-stone-700 disabled:text-stone-400"
                >
                  Heat 12 Coal Grades
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STAGE 5: 12 Coal Varieties & Electric Coil Burner */}
          {session.stage === 5 && (
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-amber-300">{activeCoalSpec.name}</span>
                  <span className="ml-2 text-xs text-stone-400">
                    {activeCoalSpec.tier} · {activeCoalSpec.dimensions} · Heat {activeCoalSpec.heatPower}/10
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {rackCoals.length > 0 && (
                    <button
                      type="button"
                      onClick={onPlaceAllCoalsOnBurner}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-stone-950 hover:bg-orange-400"
                    >
                      <Flame className="h-3.5 w-3.5" />
                      Tongs: Place {rackCoals.length} on Burner
                    </button>
                  )}

                  {needsFlip && (
                    <button
                      type="button"
                      onClick={onFlipCoals}
                      className="rounded-lg border border-amber-400 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/30"
                    >
                      Flip Coals
                    </button>
                  )}

                  {readyBurnerCoals.length > 0 && (
                    <button
                      type="button"
                      onClick={onPlaceCoalsOnBowl}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-stone-950 hover:bg-emerald-400"
                    >
                      Transfer Red-Hot Coals to Foil ({bowlCoals.length}/{activeCoalSpec.pieceCount})
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onGoStage(4)}
                    className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs text-stone-200 hover:bg-white/10"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={bowlCoals.length < activeCoalSpec.pieceCount}
                    onClick={() => onGoStage(6)}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-stone-950 hover:bg-amber-400 disabled:bg-stone-700 disabled:text-stone-400"
                  >
                    VIP Lounge Session
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Coal Heat Progress Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-400">
                <span>Tip: Click any 3D coal directly on the tray, burner, or bowl to move/flip it.</span>
                {burnerCoals.length > 0 && (
                  <div className="flex items-center gap-3 text-stone-300">
                    <span>Burner Temp:</span>
                    {burnerCoals.map((c) => (
                      <span key={c.id} className="font-mono-tabular text-amber-300">
                        #{c.id}: {Math.round(c.heat)}%
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1">
                {COALS.map((c) => {
                  const selected = c.id === session.selectedCoalTypeId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectCoalType(c.id)}
                      className={`min-w-[180px] shrink-0 rounded-xl border p-2 text-left transition-colors ${
                        selected
                          ? 'border-orange-400 bg-orange-950/45'
                          : 'border-white/10 bg-black/45 hover:border-orange-500/40'
                      }`}
                    >
                      <p className="truncate text-xs font-semibold text-stone-100">{c.name}</p>
                      <p className="truncate text-[10px] text-orange-300">{c.tier}</p>
                      <p className="truncate text-[10px] text-stone-400">{c.dimensions}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STAGE 6: Interactive Heat Management, 3D Tongs Ash-Tap, O-Rings & Side-Plume Smoke */}
          {session.stage === 6 && (
            <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-12">
              <div className="flex flex-col gap-2 md:col-span-5">
                <BowlTemperatureGauge session={session} />

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="grid flex-1 grid-cols-3 gap-1 rounded-lg bg-black/60 p-1">
                    {(
                      [
                        { id: 'edge', label: 'Edge Coals' },
                        { id: 'balanced', label: 'Rim' },
                        { id: 'center', label: 'Center' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChangeCoalMode(m.id)}
                        className={`rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                          session.coalPlacementMode === m.id
                            ? 'bg-amber-500 text-stone-950 font-semibold'
                            : 'text-stone-300 hover:text-white'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={onTapAsh}
                    className="inline-flex items-center gap-1 rounded-lg border border-orange-400/45 bg-orange-950/50 px-2.5 py-1.5 text-[11px] font-medium text-orange-200 whitespace-nowrap hover:bg-orange-900/60"
                  >
                    <Hammer className="h-3 w-3" />
                    Tap Ash (Tongs)
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 md:col-span-4">
                <div className="flex items-center justify-between text-[11px] text-stone-300">
                  <span className="font-mono-tabular">
                    {session.sessionPuffs} puffs · {session.oRingCount} O-Rings
                  </span>
                  {session.oRingStreak > 1 && (
                    <span className="font-mono-tabular font-semibold text-amber-300">
                      {session.oRingStreak}x Ring Streak
                    </span>
                  )}
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-stone-800">
                  <div
                    ref={smokeChargeBarRef}
                    className="h-full w-full origin-left bg-gradient-to-r from-amber-500 via-orange-400 to-amber-100 will-change-transform"
                    style={{ transform: 'scaleX(0)' }}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onPointerDown={onStartInhale}
                    onPointerUp={onStopInhale}
                    onPointerLeave={onStopInhale}
                    onPointerCancel={onStopInhale}
                    title="Or press Spacebar / click & hold the 3D hookah mouthpiece"
                    className={`flex-1 touch-manipulation rounded-xl px-3 py-2.5 text-xs font-bold tracking-wide uppercase transition-transform select-none whitespace-nowrap ${
                      isInhaling
                        ? 'bg-orange-500 text-stone-950 scale-[0.98]'
                        : 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                    }`}
                  >
                    {isInhaling ? 'Inhaling... Release' : 'Hold to Puff (Space / 3D Tip)'}
                  </button>
                  <button
                    type="button"
                    onClick={onRapidPuff}
                    className="touch-manipulation rounded-xl border border-amber-400/50 bg-amber-500/20 px-2.5 py-2.5 text-xs font-semibold text-amber-200 whitespace-nowrap shrink-0 hover:bg-amber-500/35"
                  >
                    Quick Puff
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-1.5 md:col-span-3">
                <button
                  type="button"
                  onClick={onBlowORings}
                  className="inline-flex touch-manipulation items-center gap-1 rounded-xl border border-violet-400/45 bg-violet-950/55 px-2.5 py-2 text-xs font-semibold text-violet-200 whitespace-nowrap hover:bg-violet-900/65"
                >
                  <CircleDot className="h-3.5 w-3.5" />
                  O-Rings (R)
                </button>
                <button
                  type="button"
                  onClick={onPurgeVase}
                  className="inline-flex touch-manipulation items-center gap-1 rounded-xl border border-sky-400/35 bg-sky-950/45 px-2.5 py-2 text-xs font-medium text-sky-200 whitespace-nowrap hover:bg-sky-900/60"
                >
                  <Wind className="h-3.5 w-3.5" />
                  Purge
                </button>
                <button
                  type="button"
                  onClick={onResetSession}
                  className="inline-flex touch-manipulation items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-xs font-medium text-stone-200 whitespace-nowrap hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  New
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
