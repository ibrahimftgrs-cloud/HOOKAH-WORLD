import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flame, RefreshCw } from 'lucide-react';
import { BowlId, CoalState } from '../../types/hookah';
import { BowlSvg } from '../BowlSvg';
import { soundEngine } from '../../audio/soundEngine';

interface Stage5CoalHeatingProps {
  selectedBowlId: BowlId;
  coals: CoalState[];
  onPlaceCoalOnBurner: (coalId: number) => void;
  onFlipBurnerCoals: () => void;
  onPlaceCoalOnBowl: (coalId: number) => void;
  onPrevStage: () => void;
  onNextStage: () => void;
}

interface EmberSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export const Stage5CoalHeating: React.FC<Stage5CoalHeatingProps> = ({
  selectedBowlId,
  coals,
  onPlaceCoalOnBurner,
  onFlipBurnerCoals,
  onPlaceCoalOnBowl,
  onPrevStage,
  onNextStage,
}) => {
  const burnerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparksRef = useRef<EmberSpark[]>([]);
  const [holdingCoalId, setHoldingCoalId] = useState<number | null>(null);

  const boxCoals = coals.filter((c) => c.location === 'box');
  const burnerCoals = coals.filter((c) => c.location === 'burner');
  const bowlCoals = coals.filter((c) => c.location === 'bowl');

  const anyNeedsFlip = burnerCoals.some((c) => c.heat >= 45 && !c.flipped);
  const readyCoalsOnBurner = burnerCoals.filter((c) => c.heat >= 98);
  const allPlacedOnBowl = bowlCoals.length === 3;

  // Render Glowing Spiral Coil Burner + 3 Heating Coconut Coals + Heat Shimmer & Sparks
  useEffect(() => {
    let rafId = 0;
    const canvas = burnerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = (time: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h * 0.62;

      ctx.clearRect(0, 0, w, h);

      // Electric Coil Burner Housing
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy + 28, 118, 36, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#141214';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glowing Heat Aura
      const pulse = 0.78 + Math.sin(time * 0.005) * 0.14;
      const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, 120);
      aura.addColorStop(0, `rgba(251, 146, 60, ${0.42 * pulse})`);
      aura.addColorStop(0.55, `rgba(220, 38, 38, ${0.22 * pulse})`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.beginPath();
      ctx.arc(cx, cy - 10, 125, 0, Math.PI * 2);
      ctx.fillStyle = aura;
      ctx.fill();

      // Spiral Heating Element Rings
      ctx.lineCap = 'round';
      for (let r = 82; r >= 22; r -= 20) {
        ctx.beginPath();
        ctx.ellipse(cx, cy + 12, r, r * 0.34, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(249, 115, 22, ${0.75 + pulse * 0.2})`;
        ctx.lineWidth = 6.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(cx, cy + 12, r, r * 0.34, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(254, 240, 138, ${0.5 * pulse})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Draw Heating Coconut Cubes on Coil
      const slots = [
        { x: cx - 50, y: cy - 4 },
        { x: cx + 48, y: cy - 4 },
        { x: cx - 1, y: cy + 18 },
      ];

      burnerCoals.forEach((coal) => {
        const pos = slots[coal.burnerSlot % 3];
        const heatNorm = coal.heat / 100;

        // Spawn occasional ember sparks when heating
        if (heatNorm > 0.25 && Math.random() < 0.18 * heatNorm) {
          sparksRef.current.push({
            x: pos.x + (Math.random() - 0.5) * 24,
            y: pos.y - 10,
            vx: (Math.random() - 0.5) * 0.6,
            vy: -0.9 - Math.random() * 1.1,
            life: 0,
            maxLife: 32 + Math.random() * 24,
          });
        }

        // Ember Glow Under Cube
        if (heatNorm > 0.1) {
          const cg = ctx.createRadialGradient(pos.x, pos.y, 4, pos.x, pos.y, 32);
          cg.addColorStop(0, `rgba(251, 146, 60, ${0.65 * heatNorm})`);
          cg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, 32, 0, Math.PI * 2);
          ctx.fillStyle = cg;
          ctx.fill();
        }

        // Isometric Cube with Bottom-Up Heat Gradient
        const s = 17;
        const glowTop = heatNorm > 0.72 ? `rgba(254, 215, 170, ${(heatNorm - 0.6) * 1.6})` : 'rgba(28, 25, 23, 1)';
        const glowMid = `rgb(${Math.round(28 + 220 * heatNorm)}, ${Math.round(24 + 85 * heatNorm)}, ${Math.round(24 + 18 * heatNorm)})`;

        // Left Face
        const leftGrad = ctx.createLinearGradient(0, pos.y - s, 0, pos.y + s);
        leftGrad.addColorStop(0, coal.flipped ? glowMid : '#1C1917');
        leftGrad.addColorStop(1 - Math.min(0.95, heatNorm), '#292524');
        leftGrad.addColorStop(1, '#F97316');

        ctx.beginPath();
        ctx.moveTo(pos.x - s, pos.y - 6);
        ctx.lineTo(pos.x, pos.y + 2);
        ctx.lineTo(pos.x, pos.y + 20);
        ctx.lineTo(pos.x - s, pos.y + 12);
        ctx.closePath();
        ctx.fillStyle = leftGrad;
        ctx.fill();

        // Right Face
        ctx.beginPath();
        ctx.moveTo(pos.x + s, pos.y - 6);
        ctx.lineTo(pos.x, pos.y + 2);
        ctx.lineTo(pos.x, pos.y + 20);
        ctx.lineTo(pos.x + s, pos.y + 12);
        ctx.closePath();
        ctx.fillStyle = glowMid;
        ctx.fill();

        // Top Face
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y - 14);
        ctx.lineTo(pos.x + s, pos.y - 6);
        ctx.lineTo(pos.x, pos.y + 2);
        ctx.lineTo(pos.x - s, pos.y - 6);
        ctx.closePath();
        ctx.fillStyle = heatNorm > 0.85 ? '#FB923C' : coal.flipped ? glowMid : glowTop;
        ctx.fill();
        ctx.strokeStyle = heatNorm > 0.8 ? 'rgba(254,240,138,0.65)' : 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Readiness badge text under cube
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = heatNorm >= 0.98 ? '#6EE7B7' : '#FDE68A';
        ctx.fillText(`${Math.round(coal.heat)}%`, pos.x, pos.y + 34);
      });

      // Rising Heat Shimmer Waves + Ember Sparks
      sparksRef.current = sparksRef.current.filter((sp) => {
        sp.x += sp.vx + Math.sin(time * 0.01 + sp.life) * 0.2;
        sp.y += sp.vy;
        sp.life += 1;
        const alpha = 1 - sp.life / sp.maxLife;
        if (alpha <= 0) return false;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(253, 186, 116, ${alpha})`;
        ctx.fill();
        return true;
      });

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [burnerCoals]);

  const handleBoxCoalClick = (coalId: number) => {
    soundEngine.playCoalClack();
    soundEngine.playCoalSizzle();
    onPlaceCoalOnBurner(coalId);
    setHoldingCoalId(null);
  };

  const handlePlaceNextReadyOnBowl = () => {
    const ready = readyCoalsOnBurner[0];
    if (!ready) return;
    soundEngine.playCoalClack();
    soundEngine.playCoalSizzle();
    onPlaceCoalOnBowl(ready.id);
  };

  return (
    <div className="relative flex h-full w-full flex-col justify-between px-6 pt-5 pb-6 md:px-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wider text-amber-400/90 uppercase">
            Stage 05 · Coal Burner Station
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold tracking-wide text-amber-50 md:text-3xl">
            Ignite 3 Coconut Charcoal Cubes
          </h2>
          <p className="mt-1 text-sm text-stone-300/85">
            Place all 3 black coconut cubes onto the spiral heater, flip them halfway, then transfer red-hot coals onto your chillam.
          </p>
        </div>

        <div className="rounded-xl border border-amber-500/25 bg-black/60 px-4 py-2.5 text-xs backdrop-blur-md">
          <span className="text-stone-400">Tongs Status:</span>{' '}
          <span className="font-semibold text-amber-300">
            {allPlacedOnBowl
              ? 'All 3 Coals Placed'
              : readyCoalsOnBurner.length > 0
              ? `${readyCoalsOnBurner.length} Red-Hot Ready`
              : burnerCoals.length > 0
              ? 'Heating on Coils...'
              : 'Pick Coals from Box'}
          </span>
        </div>
      </div>

      {/* Main 3-Column Station: Coal Box -> Electric Coil Burner -> Foil Chillam */}
      <div className="my-auto grid grid-cols-1 items-center gap-4 py-2 md:grid-cols-12">
        {/* Left: Coconut Charcoal Box */}
        <div className="flex flex-col rounded-2xl border border-white/10 bg-black/55 p-4 backdrop-blur-md md:col-span-3">
          <p className="text-xs font-semibold tracking-wide text-stone-200 uppercase">
            Coconut Coal Box
          </p>
          <p className="mt-0.5 text-[11px] text-stone-400">
            Click a cube with tongs to place on coil
          </p>

          <div className="mt-4 flex min-h-[120px] flex-wrap items-center justify-center gap-3 rounded-xl border border-amber-900/40 bg-[#18120F] p-3">
            {boxCoals.length === 0 ? (
              <span className="text-xs text-stone-500">All 3 coals on burner / bowl</span>
            ) : (
              boxCoals.map((coal) => (
                <button
                  key={coal.id}
                  type="button"
                  draggable
                  onDragStart={() => setHoldingCoalId(coal.id)}
                  onClick={() => handleBoxCoalClick(coal.id)}
                  className="group flex h-14 w-14 flex-col items-center justify-center rounded-lg border border-stone-700 bg-stone-900 transition-all hover:-translate-y-1 hover:border-amber-400/70"
                  title="Pick up with tongs"
                >
                  <div className="h-7 w-7 rounded-sm bg-gradient-to-br from-stone-700 to-stone-950 shadow-inner ring-1 ring-white/10 group-hover:ring-amber-400/50" />
                  <span className="mt-1 text-[10px] text-stone-400">Cube {coal.id}</span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Center: Glowing Electric Spiral Burner */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (holdingCoalId !== null) handleBoxCoalClick(holdingCoalId);
          }}
          className="flex flex-col items-center justify-center rounded-2xl border border-orange-500/25 bg-black/50 p-3 backdrop-blur-md md:col-span-5"
        >
          <canvas
            ref={burnerCanvasRef}
            width={300}
            height={210}
            className="h-48 w-full max-w-[300px]"
          />

          <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
            {anyNeedsFlip && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playCoalClack();
                  onFlipBurnerCoals();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-amber-500/20 px-3.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/35"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Flip Coals for Even Heat
              </button>
            )}

            {readyCoalsOnBurner.length > 0 && (
              <button
                type="button"
                onClick={handlePlaceNextReadyOnBowl}
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-1.5 text-xs font-semibold text-stone-950 hover:bg-orange-400"
              >
                <Flame className="h-3.5 w-3.5" />
                Place Glowing Coal on Foil ({bowlCoals.length}/3)
              </button>
            )}
          </div>
        </div>

        {/* Right: Foil-Wrapped Chillam Receiving Coals */}
        <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-black/55 p-4 backdrop-blur-md md:col-span-4">
          <p className="text-xs font-semibold tracking-wide text-stone-200 uppercase">
            Foil-Covered Chillam
          </p>
          <p className="mt-0.5 text-[11px] text-stone-400">
            {allPlacedOnBowl
              ? 'Wispy heat smoke rising — ready to lounge'
              : 'Coals rest evenly around outer rim'}
          </p>

          <div
            onClick={() => {
              if (readyCoalsOnBurner.length > 0) handlePlaceNextReadyOnBowl();
            }}
            className={`relative mt-3 flex h-44 w-full items-center justify-center rounded-xl border border-white/10 bg-stone-950/60 ${
              readyCoalsOnBurner.length > 0 ? 'cursor-pointer ring-1 ring-orange-400/50 hover:bg-stone-900/70' : ''
            }`}
          >
            {/* Subtle Rising Wispy Heat Smoke when >= 1 coal is placed */}
            {bowlCoals.length > 0 && (
              <div className="pointer-events-none absolute top-3 flex gap-2 opacity-65">
                <div className="h-10 w-3 animate-pulse rounded-full bg-stone-300/20 blur-md" />
                <div className="h-12 w-4 animate-pulse rounded-full bg-amber-100/20 blur-md" />
                <div className="h-9 w-3 animate-pulse rounded-full bg-stone-300/20 blur-md" />
              </div>
            )}

            <BowlSvg
              bowlId={selectedBowlId}
              className="h-36 w-36"
              foilApplied={true}
              coals={coals}
              coalPlacementMode="balanced"
              bowlHeat={bowlCoals.length * 22}
            />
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
          Back to Foil
        </button>

        <button
          type="button"
          disabled={!allPlacedOnBowl}
          onClick={onNextStage}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 whitespace-nowrap shrink-0 transition-all hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-stone-700 disabled:text-stone-400"
        >
          Begin Smoke Session
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
