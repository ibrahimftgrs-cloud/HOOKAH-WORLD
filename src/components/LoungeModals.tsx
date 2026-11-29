import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  Bookmark,
  Check,
  CloudRain,
  Eye,
  Lock,
  Music,
  Palette,
  Save,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  BOWLS,
  COALS,
  getPlayerRank,
  HOOKAHS,
  HOSE_STYLE_OPTIONS,
  LOUNGE_ENVIRONMENTS,
  LOUNGE_THEMES,
  MOUTHPIECE_FINISH_OPTIONS,
  STEM_FINISH_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  WEATHER_OPTIONS,
} from '../data/loungeData';
import {
  AudioSettings,
  CameraMode,
  CareerProgress,
  DailyChallengeItem,
  EnginePerfMetrics,
  HookahCustomization,
  LoungeEnvironmentId,
  LoungeThemeId,
  QualityPresetId,
  SavedSetupPreset,
  TimeOfDayId,
  WeatherModeId,
} from '../types/hookah';

// ---------------------------------------------------------------------------
// 1. StudioEnvironmentModal (Phases 3, 4 & 5)
// ---------------------------------------------------------------------------
interface StudioEnvironmentModalProps {
  open: boolean;
  environment: LoungeEnvironmentId;
  loungeTheme: LoungeThemeId;
  timeOfDay: TimeOfDayId;
  weatherMode: WeatherModeId;
  hazeDensity: number;
  cameraMode: CameraMode;
  onClose: () => void;
  onChangeEnvironment: (env: LoungeEnvironmentId) => void;
  onChangeTheme: (theme: LoungeThemeId) => void;
  onChangeTimeOfDay: (tod: TimeOfDayId) => void;
  onChangeWeather: (weather: WeatherModeId) => void;
  onChangeHaze: (haze: number) => void;
  onChangeCameraMode: (mode: CameraMode) => void;
}

export const StudioEnvironmentModal: React.FC<StudioEnvironmentModalProps> = React.memo(({
  open,
  environment,
  loungeTheme,
  timeOfDay,
  weatherMode,
  hazeDensity,
  cameraMode,
  onClose,
  onChangeEnvironment,
  onChangeTheme,
  onChangeTimeOfDay,
  onChangeWeather,
  onChangeHaze,
  onChangeCameraMode,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lounge Venue & Atmosphere Studio"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-amber-500/35 bg-[#121214]/96 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Palette className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-sm font-semibold text-amber-200">
              Lounge Venue &amp; Atmosphere Studio
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Studio"
            className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-5">
          {/* 3D Venue */}
          <div>
            <p className="mb-2 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
              3D Lounge Venue
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {LOUNGE_ENVIRONMENTS.map((env) => {
                const active = environment === env.id;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => onChangeEnvironment(env.id)}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? 'border-amber-400 bg-amber-950/45'
                        : 'border-white/10 bg-black/45 hover:border-amber-500/40'
                    }`}
                  >
                    <p className="text-xs font-semibold text-stone-100">{env.name}</p>
                    <p className="mt-1 text-[11px] leading-snug text-stone-400">{env.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Camera Perspective */}
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
              <Eye className="h-3.5 w-3.5 text-amber-400" />
              Camera Perspective
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {
                    id: 'third-person',
                    title: 'Third-Person Lounge Orbit',
                    desc: 'Full studio framing with free 360° orbit and detail zoom',
                  },
                  {
                    id: 'first-person',
                    title: 'First-Person Seated Guest POV',
                    desc: 'Seated sofa height looking across the table & mouthpiece',
                  },
                ] as const
              ).map((cam) => {
                const active = cameraMode === cam.id;
                return (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => onChangeCameraMode(cam.id)}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? 'border-sky-400 bg-sky-950/45'
                        : 'border-white/10 bg-black/45 hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-semibold text-stone-100">{cam.title}</p>
                    <p className="mt-1 text-[11px] text-stone-400">{cam.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time of Day + Lighting Theme */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                Time of Day
              </p>
              <div className="grid grid-cols-2 gap-2">
                {TIME_OF_DAY_OPTIONS.map((tod) => {
                  const active = timeOfDay === tod.id;
                  return (
                    <button
                      key={tod.id}
                      type="button"
                      onClick={() => onChangeTimeOfDay(tod.id)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                        active
                          ? 'border-amber-400 bg-amber-950/45 text-amber-100'
                          : 'border-white/10 bg-black/45 text-stone-300 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: tod.swatch }}
                      />
                      {tod.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Accent Mood
              </p>
              <div className="flex flex-col gap-1.5">
                {LOUNGE_THEMES.map((theme) => {
                  const active = loungeTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onChangeTheme(theme.id)}
                      className={`inline-flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium ${
                        active
                          ? 'border-amber-400 bg-amber-950/45 text-amber-100'
                          : 'border-white/10 bg-black/45 text-stone-300 hover:border-white/25'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: theme.swatch }}
                        />
                        {theme.name}
                      </span>
                      {active && <Check className="h-3.5 w-3.5 text-amber-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Weather & Volumetric Haze */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                <CloudRain className="h-3.5 w-3.5 text-sky-400" />
                Weather &amp; Glass Rain
              </p>
              <div className="grid grid-cols-3 gap-2">
                {WEATHER_OPTIONS.map((w) => {
                  const active = weatherMode === w.id;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onChangeWeather(w.id)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-medium ${
                        active
                          ? 'border-sky-400 bg-sky-950/50 text-sky-100'
                          : 'border-white/10 bg-black/45 text-stone-300 hover:border-white/25'
                      }`}
                    >
                      {w.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <Wind className="h-3.5 w-3.5 text-amber-300" />
                  Lounge Haze
                </span>
                <span className="font-mono-tabular text-amber-200">{hazeDensity}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={hazeDensity}
                onChange={(e) => onChangeHaze(Number(e.target.value))}
                className="h-2 w-full cursor-pointer accent-amber-500"
              />
              <div className="mt-1 flex justify-between text-[10px] text-stone-500">
                <span>Crisp Air</span>
                <span>Ambient Mist</span>
                <span>Heavy Lounge</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

// ---------------------------------------------------------------------------
// 2. WorkshopProgressionModal (Phase 6)
// ---------------------------------------------------------------------------
interface WorkshopProgressionModalProps {
  open: boolean;
  customization: HookahCustomization;
  career: CareerProgress;
  savedPresets: SavedSetupPreset[];
  dailyChallenges: DailyChallengeItem[];
  unlockedAchievementIds: string[];
  onClose: () => void;
  onChangeCustomization: (next: HookahCustomization) => void;
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: SavedSetupPreset) => void;
  onDeletePreset: (id: string) => void;
}

export const WorkshopProgressionModal: React.FC<WorkshopProgressionModalProps> = React.memo(({
  open,
  customization,
  career,
  savedPresets,
  dailyChallenges,
  unlockedAchievementIds,
  onClose,
  onChangeCustomization,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
}) => {
  const [tab, setTab] = useState<'workshop' | 'presets' | 'progression'>('workshop');
  const [presetName, setPresetName] = useState('');

  if (!open) return null;

  const rank = getPlayerRank(career.reputationXp);
  const rankProgressPct = Math.min(100, Math.round((career.reputationXp / rank.nextLevelXp) * 100));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim() || `House Setup #${savedPresets.length + 1}`;
    onSavePreset(trimmed);
    setPresetName('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Customisation Workshop & Progression"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-500/35 bg-[#121214]/96 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header + Rank Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Award className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-sm font-semibold text-amber-200">
                Workshop &amp; Lounge Progression
              </h2>
              <p className="text-[11px] text-stone-400">
                Lv.{rank.level} {rank.title} · {career.reputationXp}/{rank.nextLevelXp} XP · ${career.cash} Coins
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl bg-black/60 p-1">
              {(
                [
                  { id: 'workshop', label: '3D Finishes' },
                  { id: 'presets', label: `Presets (${savedPresets.length})` },
                  { id: 'progression', label: 'Daily & Badges' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                    tab === t.id
                      ? 'bg-amber-500 text-stone-950 font-semibold'
                      : 'text-stone-300 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Workshop"
              className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-5">
          {tab === 'workshop' && (
            <>
              {/* Stem Finishes */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                    Stem &amp; Metal Plated Finish
                  </p>
                  <span className="text-[11px] text-stone-400">
                    Your XP: <strong className="text-amber-300">{career.reputationXp}</strong>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {STEM_FINISH_OPTIONS.map((opt) => {
                    const locked = career.reputationXp < opt.unlockXp;
                    const active = customization.stemFinish === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={locked}
                        onClick={() =>
                          onChangeCustomization({ ...customization, stemFinish: opt.id })
                        }
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition-colors ${
                          locked
                            ? 'cursor-not-allowed border-white/5 bg-black/30 opacity-60'
                            : active
                            ? 'border-amber-400 bg-amber-950/45'
                            : 'border-white/10 bg-black/45 hover:border-amber-500/40'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-5 w-5 shrink-0 rounded-full border border-white/20"
                            style={{ backgroundColor: opt.swatch }}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-stone-100">
                              {opt.label}
                            </p>
                            <p className="text-[10px] text-stone-400">
                              {locked ? `Unlock at ${opt.unlockXp} XP` : 'Unlocked'}
                            </p>
                          </div>
                        </div>
                        {locked ? (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-stone-500" />
                        ) : active ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hose Style */}
              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                  Silicone / Velvet Hose Sleeve
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {HOSE_STYLE_OPTIONS.map((opt) => {
                    const active = customization.hoseStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChangeCustomization({ ...customization, hoseStyle: opt.id })
                        }
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-left ${
                          active
                            ? 'border-amber-400 bg-amber-950/45'
                            : 'border-white/10 bg-black/45 hover:border-amber-500/40'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-5 w-5 shrink-0 rounded-full border border-white/20"
                            style={{ backgroundColor: opt.color }}
                          />
                          <span className="truncate text-xs font-medium text-stone-100">
                            {opt.label}
                          </span>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mouthpiece Tip Finish */}
              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                  Mouthpiece Handle Tip
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {MOUTHPIECE_FINISH_OPTIONS.map((opt) => {
                    const active = customization.mouthpieceFinish === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChangeCustomization({ ...customization, mouthpieceFinish: opt.id })
                        }
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                          active
                            ? 'border-amber-400 bg-amber-950/45 text-amber-100'
                            : 'border-white/10 bg-black/45 text-stone-300 hover:border-white/25'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/20"
                          style={{ backgroundColor: opt.swatch }}
                        />
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'presets' && (
            <div className="flex flex-col gap-4">
              <form
                onSubmit={handleSave}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/25 bg-black/50 p-3"
              >
                <Bookmark className="h-4 w-4 text-amber-400" />
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  maxLength={32}
                  placeholder="Name current hookah, bowl, mix & venue setup..."
                  className="min-w-[200px] flex-1 rounded-lg border border-white/10 bg-black/60 px-3 py-1.5 text-xs text-stone-100 placeholder:text-stone-500 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-stone-950 hover:bg-amber-400"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Setup Preset
                </button>
              </form>

              {savedPresets.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-stone-400">
                  No saved setup presets yet. Save your favourite hookah, bowl, flavour blend, finishes, and lounge environment above.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {savedPresets.map((preset) => {
                    const hName = HOOKAHS.find((h) => h.id === preset.hookahId)?.model ?? preset.hookahId;
                    const bName = BOWLS.find((b) => b.id === preset.bowlId)?.name ?? preset.bowlId;
                    const cName = COALS.find((c) => c.id === preset.coalTypeId)?.name ?? preset.coalTypeId;
                    return (
                      <div
                        key={preset.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/45 p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-amber-200">{preset.name}</p>
                          <p className="truncate text-[11px] text-stone-400">
                            {hName} · {bName}
                          </p>
                          <p className="truncate text-[10px] text-stone-500">
                            {preset.flavours.length} flavour(s) · {cName} · {preset.environment}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onLoadPreset(preset);
                              onClose();
                            }}
                            className="rounded-lg bg-amber-500/20 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/35"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePreset(preset.id)}
                            aria-label={`Delete ${preset.name}`}
                            className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-950/60 hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'progression' && (
            <div className="flex flex-col gap-5">
              {/* Rank XP Progress Card */}
              <div className="rounded-xl border border-amber-500/30 bg-black/50 p-3.5">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-amber-200">
                    Rank {rank.level}: {rank.title}
                  </span>
                  <span className="font-mono-tabular text-stone-300">
                    {career.reputationXp} / {rank.nextLevelXp} XP
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-stone-800">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
                    style={{ width: `${rankProgressPct}%` }}
                  />
                </div>
              </div>

              {/* Daily Challenges */}
              <div>
                <p className="mb-2 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                  Today&apos;s Lounge Challenges
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {dailyChallenges.map((ch) => {
                    const pct = Math.min(100, Math.round((ch.progress / ch.target) * 100));
                    return (
                      <div
                        key={ch.id}
                        className={`rounded-xl border p-3 ${
                          ch.completed
                            ? 'border-emerald-400/50 bg-emerald-950/30'
                            : 'border-white/10 bg-black/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-stone-100">{ch.title}</p>
                          {ch.completed && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                        </div>
                        <p className="mt-1 text-[11px] text-stone-400">{ch.description}</p>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-800">
                          <div
                            className={`h-full ${ch.completed ? 'bg-emerald-400' : 'bg-amber-400'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[10px]">
                          <span className="font-mono-tabular text-stone-300">
                            {Math.min(ch.progress, ch.target)}/{ch.target}
                          </span>
                          <span className="text-amber-300">
                            +${ch.rewardCash} · +{ch.rewardXp} XP
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Achievements */}
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-stone-400 uppercase">
                  <Trophy className="h-3.5 w-3.5 text-amber-400" />
                  Lounge Achievements ({unlockedAchievementIds.length}/{ACHIEVEMENTS.length})
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ACHIEVEMENTS.map((ach) => {
                    const unlocked = unlockedAchievementIds.includes(ach.id);
                    return (
                      <div
                        key={ach.id}
                        className={`flex items-start justify-between gap-2 rounded-xl border p-3 ${
                          unlocked
                            ? 'border-amber-400/50 bg-amber-950/30'
                            : 'border-white/10 bg-black/40 opacity-70'
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold text-stone-100">{ach.title}</p>
                          <p className="mt-0.5 text-[11px] text-stone-400">{ach.description}</p>
                          <p className="mt-1 text-[10px] text-amber-300">
                            Reward: +${ach.rewardCash} · +{ach.rewardXp} XP
                          </p>
                        </div>
                        {unlocked ? (
                          <Trophy className="h-4 w-4 shrink-0 text-amber-400" />
                        ) : (
                          <Lock className="h-4 w-4 shrink-0 text-stone-500" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

// ---------------------------------------------------------------------------
// 3. AudioMixerModal (Phase 7)
// ---------------------------------------------------------------------------
interface AudioMixerModalProps {
  open: boolean;
  audioSettings: AudioSettings;
  musicOn: boolean;
  weatherMode: WeatherModeId;
  onClose: () => void;
  onChangeAudio: (next: AudioSettings) => void;
  onToggleMusic: () => void;
}

export const AudioMixerModal: React.FC<AudioMixerModalProps> = React.memo(({
  open,
  audioSettings,
  musicOn,
  weatherMode,
  onClose,
  onChangeAudio,
  onToggleMusic,
}) => {
  if (!open) return null;

  const sliders: Array<{ key: keyof AudioSettings; label: string; hint: string }> = [
    { key: 'master', label: 'Master Output', hint: 'Overall lounge & ASMR volume' },
    { key: 'music', label: 'Lo-Fi Oud Lounge Music', hint: 'Procedural warm chords & Oud shimmer' },
    { key: 'sfx', label: 'Spatial ASMR SFX', hint: '3D-panned bubbles, coals, foil & inhales' },
    {
      key: 'ambience',
      label: 'Room & Weather Ambience',
      hint: weatherMode === 'clear' ? 'Warm lounge room tone' : 'Rain, droplets & distant thunder',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Audio & Spatial Sound Mixer"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-amber-500/35 bg-[#121214]/96 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-sm font-semibold text-amber-200">
              Audio &amp; Spatial Sound Mixer
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Audio Mixer"
            className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 flex items-center justify-between rounded-xl border border-white/10 bg-black/45 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <Music className="h-4 w-4 text-amber-300" />
            <div>
              <p className="text-xs font-semibold text-stone-100">Lounge Soundtrack &amp; Room Tone</p>
              <p className="text-[11px] text-stone-400">
                {musicOn ? 'Playing procedural lo-fi Oud chill' : 'Currently muted'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleMusic}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              musicOn
                ? 'bg-amber-500 text-stone-950 hover:bg-amber-400'
                : 'border border-white/15 bg-white/5 text-stone-200 hover:bg-white/10'
            }`}
          >
            {musicOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {musicOn ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex flex-col gap-3.5">
          {sliders.map((item) => {
            const pct = Math.round(audioSettings[item.key] * 100);
            return (
              <div key={item.key}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-stone-200">{item.label}</span>
                  <span className="font-mono-tabular text-amber-300">{pct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={pct}
                  onChange={(e) =>
                    onChangeAudio({
                      ...audioSettings,
                      [item.key]: Number(e.target.value) / 100,
                    })
                  }
                  className="h-2 w-full cursor-pointer accent-amber-500"
                />
                <p className="mt-0.5 text-[10px] text-stone-500">{item.hint}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});

// ---------------------------------------------------------------------------
// 4. PerfMonitorOverlay (Phase 8)
// ---------------------------------------------------------------------------
interface PerfMonitorOverlayProps {
  open: boolean;
  subscribePerf: (listener: (metrics: EnginePerfMetrics) => void) => () => void;
  qualityPreset: QualityPresetId;
  onChangeQuality: (preset: QualityPresetId) => void;
  onClose: () => void;
}

export const PerfMonitorOverlay: React.FC<PerfMonitorOverlayProps> = React.memo(({
  open,
  subscribePerf,
  qualityPreset,
  onChangeQuality,
  onClose,
}) => {
  const [metrics, setMetrics] = useState<EnginePerfMetrics | null>(null);

  useEffect(() => {
    if (!open) return;
    return subscribePerf(setMetrics);
  }, [open, subscribePerf]);

  if (!open) return null;

  const fpsColor = !metrics
    ? 'text-stone-300'
    : metrics.fps >= 55
    ? 'text-emerald-400'
    : metrics.fps >= 35
    ? 'text-amber-400'
    : 'text-rose-400';

  return (
    <aside
      aria-label="Real-Time Engine Telemetry"
      className="pointer-events-auto fixed top-16 right-4 z-30 w-64 rounded-2xl border border-white/15 bg-[#121214]/96 p-3.5 shadow-2xl"
    >
      <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
        <div className="flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5 text-emerald-400" />
          <span className="text-xs font-semibold text-stone-100">Engine Telemetry</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Performance Overlay"
          className="rounded-md p-1 text-stone-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono-tabular text-[11px]">
        <div className="flex justify-between">
          <span className="text-stone-400">FPS</span>
          <span className={`font-semibold ${fpsColor}`}>{metrics ? metrics.fps : '--'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-400">1% Low</span>
          <span className="text-stone-200">{metrics ? metrics.onePercentLowFps : '--'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-400">Frame</span>
          <span className="text-stone-200">{metrics ? `${metrics.avgFrameMs} ms` : '--'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-400">P95 ms</span>
          <span className="text-stone-200">{metrics ? `${metrics.frameP95Ms} ms` : '--'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-400">Draws</span>
          <span className="text-stone-200">{metrics ? metrics.drawCalls : '--'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-400">Tris</span>
          <span className="text-stone-200">
            {metrics ? `${(metrics.triangles / 1000).toFixed(1)}k` : '--'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-400">Tier</span>
          <span className="uppercase text-amber-300">{metrics ? metrics.activeTier : '--'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-stone-400">DPR</span>
          <span className="text-stone-200">{metrics ? `${metrics.pixelRatio}x` : '--'}</span>
        </div>
        <div className="col-span-2 flex justify-between border-t border-white/5 pt-1">
          <span className="text-stone-400">JS Heap</span>
          <span className="text-stone-200">
            {metrics?.memoryMb !== null && metrics?.memoryMb !== undefined
              ? `${metrics.memoryMb} MB`
              : 'N/A'}
          </span>
        </div>
      </div>

      <div className="mt-3 border-t border-white/10 pt-2.5">
        <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-stone-400 uppercase">
          Render Quality Preset
        </p>
        <div className="grid grid-cols-4 gap-1">
          {(['auto', 'low', 'medium', 'high'] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChangeQuality(preset)}
              className={`rounded-lg py-1 text-[11px] font-medium capitalize ${
                qualityPreset === preset
                  ? 'bg-amber-500 text-stone-950 font-semibold'
                  : 'border border-white/10 bg-black/50 text-stone-300 hover:bg-white/10'
              }`}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
});
