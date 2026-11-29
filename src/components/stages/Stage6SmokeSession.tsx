import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Flame, RotateCcw, Wind } from 'lucide-react';
import { calculateCraftScore, FLAVOURS, HOOKAHS } from '../../data/loungeData';
import { CoalPlacementMode, HookahSessionState } from '../../types/hookah';
import { HookahSvg } from '../HookahSvg';
import { soundEngine } from '../../audio/soundEngine';

interface Stage6SmokeSessionProps {
  session: HookahSessionState;
  onChangeCoalMode: (mode: CoalPlacementMode) => void;
  onRecordPuff: () => void;
  onPurge: () => void;
  onResetSession: () => void;
}

interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  maxAlpha: number;
  life: number;
  maxLife: number;
  seed: number;
  rgb: [number, number, number];
}

export const Stage6SmokeSession: React.FC<Stage6SmokeSessionProps> = ({
  session,
  onChangeCoalMode,
  onRecordPuff,
  onPurge,
  onResetSession,
}) => {
  const smokeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<SmokeParticle[]>([]);

  const [inhaling, setInhaling] = useState(false);
  const [smokeCharge, setSmokeCharge] = useState(0); // 0..100
  const [vaseSmoke, setVaseSmoke] = useState(0.15);
  const [showCraftBreakdown, setShowCraftBreakdown] = useState(false);

  const chargeRef = useRef(0);
  const inhalingRef = useRef(false);

  const hookah = HOOKAHS.find((h) => h.id === session.selectedHookahId)!;
  const activeFlavours = session.selectedFlavours
    .map((id) => FLAVOURS.find((f) => f.id === id))
    .filter((f): f is NonNullable<typeof f> => Boolean(f));

  const smokeRgb: [number, number, number] =
    activeFlavours.length === 2
      ? [
          Math.round((activeFlavours[0].smokeRgb[0] + activeFlavours[1].smokeRgb[0]) / 2),
          Math.round((activeFlavours[0].smokeRgb[1] + activeFlavours[1].smokeRgb[1]) / 2),
          Math.round((activeFlavours[0].smokeRgb[2] + activeFlavours[1].smokeRgb[2]) / 2),
        ]
      : activeFlavours[0]?.smokeRgb ?? [242, 240, 245];

  const craft = calculateCraftScore(session);

  // Heat Status based on coal placement & puffing
  const heatStatus: { label: string; tone: string } =
    session.coalPlacementMode === 'center' && session.bowlHeat > 80
      ? { label: 'Harsh / Overheating', tone: 'text-red-400' }
      : session.coalPlacementMode === 'edge'
      ? { label: 'Smooth & Cool', tone: 'text-sky-300' }
      : { label: 'Thick Clouds', tone: 'text-amber-300' };

  const spawnExhaleCloud = useCallback(
    (intensity: number) => {
      const canvas = smokeCanvasRef.current;
      if (!canvas) return;
      const count = Math.round(28 + intensity * 46);
      const originX = canvas.width * 0.58;
      const originY = canvas.height * 0.6;

      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.72 + (Math.random() - 0.5) * 0.95;
        const speed = 1.4 + Math.random() * 2.8 * (0.5 + intensity * 0.7);
        particlesRef.current.push({
          x: originX + (Math.random() - 0.5) * 26,
          y: originY + (Math.random() - 0.5) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.5,
          radius: 14 + Math.random() * 26,
          alpha: 0,
          maxAlpha: 0.14 + Math.random() * 0.18 * (0.6 + intensity * 0.5),
          life: 0,
          maxLife: 130 + Math.random() * 110,
          seed: Math.random() * 100,
          rgb: smokeRgb,
        });
      }
    },
    [smokeRgb]
  );

  const spawnPurgePlume = useCallback(() => {
    const canvas = smokeCanvasRef.current;
    if (!canvas) return;
    const originX = canvas.width * 0.45;
    const originY = canvas.height * 0.54;
    for (let i = 0; i < 24; i++) {
      particlesRef.current.push({
        x: originX,
        y: originY + (Math.random() - 0.5) * 10,
        vx: -2.8 - Math.random() * 2.2,
        vy: -0.4 + (Math.random() - 0.5) * 1.1,
        radius: 10 + Math.random() * 16,
        alpha: 0,
        maxAlpha: 0.22,
        life: 0,
        maxLife: 85 + Math.random() * 45,
        seed: Math.random() * 100,
        rgb: [235, 240, 248],
      });
    }
  }, []);

  const startInhale = useCallback(() => {
    if (inhalingRef.current) return;
    inhalingRef.current = true;
    setInhaling(true);
    soundEngine.startInhaleBubble();
  }, []);

  const stopInhale = useCallback(() => {
    if (!inhalingRef.current) return;
    inhalingRef.current = false;
    setInhaling(false);
    soundEngine.stopInhaleBubble();

    const charged = chargeRef.current;
    if (charged > 12) {
      soundEngine.playExhaleWhoosh();
      spawnExhaleCloud(charged / 100);
      onRecordPuff();
    }
    chargeRef.current = 0;
    setSmokeCharge(0);
  }, [onRecordPuff, spawnExhaleCloud]);

  // Spacebar Hold-to-Inhale keyboard listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        startInhale();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        stopInhale();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      soundEngine.stopInhaleBubble();
    };
  }, [startInhale, stopInhale]);

  // Charge Smoke Meter during Inhale + Subtle Ambient Bowl Wisps + Volumetric Fluid Particle Loop
  useEffect(() => {
    let rafId = 0;
    const canvas = smokeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    let lastTime = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (inhalingRef.current) {
        chargeRef.current = Math.min(100, chargeRef.current + dt * 52);
        setSmokeCharge(chargeRef.current);
        setVaseSmoke((v) => Math.min(0.95, v + dt * 0.55));
      } else {
        setVaseSmoke((v) => Math.max(0.18, v - dt * 0.12));
      }

      // Continuous delicate heat wisp rising from hot coals on bowl
      if (Math.random() < (inhalingRef.current ? 0.35 : 0.14)) {
        particlesRef.current.push({
          x: canvas.width * 0.5 + (Math.random() - 0.5) * 20,
          y: canvas.height * 0.25,
          vx: (Math.random() - 0.5) * 0.28,
          vy: -0.55 - Math.random() * 0.45,
          radius: 7 + Math.random() * 10,
          alpha: 0,
          maxAlpha: inhalingRef.current ? 0.11 : 0.06,
          life: 0,
          maxLife: 95 + Math.random() * 50,
          seed: Math.random() * 100,
          rgb: smokeRgb,
        });
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Update & Draw Volumetric Curl-Turbulence Smoke Particles
      particlesRef.current = particlesRef.current.filter((p) => {
        p.life += 1;
        const progress = p.life / p.maxLife;
        if (progress >= 1) return false;

        // Fluid drag + curl-like swirling drift
        const curl = Math.sin(now * 0.0018 + p.seed + p.y * 0.014) * 0.045;
        p.vx = p.vx * 0.985 + curl;
        p.vy = p.vy * 0.988 - 0.014;
        p.x += p.vx;
        p.y += p.vy;
        p.radius += 0.36;

        // Smooth fade-in and exponential dissipation
        const fadeIn = Math.min(1, progress * 6);
        const fadeOut = Math.pow(1 - progress, 1.35);
        p.alpha = p.maxAlpha * fadeIn * fadeOut;

        const [r, g, b] = p.rgb;
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${p.alpha})`);
        grad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${p.alpha * 0.42})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();

        return true;
      });

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [smokeRgb]);

  const handlePurgeClick = () => {
    soundEngine.playPurgeWhoosh();
    spawnPurgePlume();
    setVaseSmoke(0.05);
    onPurge();
  };

  return (
    <div className="relative flex h-full w-full flex-col justify-between px-6 pt-5 pb-6 md:px-10">
      {/* Volumetric Smoke Overlay Canvas */}
      <canvas
        ref={smokeCanvasRef}
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      />

      {/* Top HUD */}
      <div className="relative z-30 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wider text-amber-400/90 uppercase">
            Stage 06 · Majlis Lounge Session
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold tracking-wide text-amber-50 md:text-3xl">
            {activeFlavours.map((f) => f.name).join(' + ')}
          </h2>
          <p className="mt-1 text-xs text-stone-300/85">
            {hookah.name} · {session.sessionPuffs} puff{session.sessionPuffs === 1 ? '' : 's'} taken
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowCraftBreakdown((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-black/65 px-3.5 py-2 text-xs font-semibold text-amber-200 backdrop-blur-md hover:bg-amber-950/50 whitespace-nowrap shrink-0"
          >
            <Award className="h-4 w-4 text-amber-400" />
            Craft Score: <span className="font-mono-tabular text-amber-300">{craft.totalScore}/100</span>
          </button>

          <button
            type="button"
            onClick={onResetSession}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/65 px-3.5 py-2 text-xs font-medium text-stone-200 backdrop-blur-md hover:bg-white/10 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Prepare New Hookah
          </button>
        </div>
      </div>

      {/* Center Lounge Table View + Optional Craft Score Drawer */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center">
        <HookahSvg
          hookahId={session.selectedHookahId!}
          className="h-72 w-56 drop-shadow-[0_18px_32px_rgba(0,0,0,0.9)] md:h-80 md:w-64"
          waterFilled={session.waterFilled}
          iceCubesAdded={session.iceCubesAdded}
          selectedBowlId={session.selectedBowlId}
          foilApplied={true}
          coals={session.coals}
          coalPlacementMode={session.coalPlacementMode}
          inhaling={inhaling}
          inhaleIntensity={inhaling ? Math.max(0.35, smokeCharge / 100) : 0}
          bowlHeat={session.bowlHeat}
          smokeDensityInVase={vaseSmoke}
          smokeTintRgb={smokeRgb}
          showHose={true}
        />

        {/* Craft Score Breakdown Modal Overlay */}
        {showCraftBreakdown && (
          <div className="absolute right-0 top-0 z-40 w-full max-w-xs rounded-2xl border border-amber-500/35 bg-black/85 p-4 backdrop-blur-xl shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div>
                <p className="text-xs text-stone-400">Session Craft Assessment</p>
                <p className="font-display text-base font-semibold text-amber-200">
                  {craft.grade}
                </p>
              </div>
              <span className="font-mono-tabular text-2xl font-bold text-amber-400">
                {craft.totalScore}
              </span>
            </div>

            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-stone-300">Pipe &amp; Bowl Pairing</span>
                <span className="font-mono-tabular font-semibold text-stone-100">{craft.pairingScore}/25</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-300">Fluffy Tobacco Pack</span>
                <span className="font-mono-tabular font-semibold text-stone-100">{craft.packScore}/25</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-300">Foil Tension &amp; Holes</span>
                <span className="font-mono-tabular font-semibold text-stone-100">{craft.foilScore}/25</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-300">Coal Prep &amp; Heat</span>
                <span className="font-mono-tabular font-semibold text-stone-100">{craft.coalScore}/25</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowCraftBreakdown(false)}
              className="mt-3.5 w-full rounded-lg bg-white/10 py-1.5 text-xs font-medium text-stone-200 hover:bg-white/15"
            >
              Close Summary
            </button>
          </div>
        )}
      </div>

      {/* Bottom Interactive Control Deck */}
      <div className="relative z-30 grid grid-cols-1 items-center gap-3 rounded-2xl border border-white/10 bg-black/70 px-4 py-3 backdrop-blur-md md:grid-cols-12">
        {/* Left: Coal Placement Heat Management */}
        <div className="flex flex-col gap-1.5 md:col-span-5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-stone-200">
              <Flame className="h-3.5 w-3.5 text-orange-400" />
              Coal Heat Position
            </span>
            <span className={`font-medium ${heatStatus.tone}`}>{heatStatus.label}</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-stone-900/90 p-1">
            {(
              [
                { id: 'edge', label: 'Edge · Smooth' },
                { id: 'balanced', label: 'Rim · Clouds' },
                { id: 'center', label: 'Center · High' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  soundEngine.playCoalClack();
                  onChangeCoalMode(opt.id);
                }}
                className={`rounded-md px-2 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  session.coalPlacementMode === opt.id
                    ? 'bg-amber-500 text-stone-950 font-semibold'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Center: Hold-to-Inhale Action + Smoke Density Meter */}
        <div className="flex flex-col items-center gap-1.5 md:col-span-5">
          <div className="flex w-full items-center justify-between text-[11px] text-stone-300">
            <span>Smoke Density Charge</span>
            <span className="font-mono-tabular text-amber-300">{Math.round(smokeCharge)}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-stone-800">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-orange-400 to-amber-200 transition-all duration-75"
              style={{ width: `${smokeCharge}%` }}
            />
          </div>

          <button
            type="button"
            onPointerDown={startInhale}
            onPointerUp={stopInhale}
            onPointerLeave={stopInhale}
            onPointerCancel={stopInhale}
            className={`mt-1 w-full rounded-xl px-5 py-2.5 text-sm font-semibold transition-all select-none ${
              inhaling
                ? 'bg-orange-500 text-stone-950 shadow-[0_0_28px_rgba(249,115,22,0.5)] scale-[0.98]'
                : 'bg-amber-500 text-stone-950 hover:bg-amber-400'
            }`}
          >
            {inhaling ? 'Inhaling... Release to Exhale Cloud' : 'Hold to Take a Puff (or Spacebar)'}
          </button>
        </div>

        {/* Right: Purge Stale Smoke */}
        <div className="flex items-center justify-end md:col-span-2">
          <button
            type="button"
            onClick={handlePurgeClick}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-950/40 px-3 py-3 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-900/55 whitespace-nowrap"
          >
            <Wind className="h-4 w-4" />
            Purge Vase
          </button>
        </div>
      </div>
    </div>
  );
};
