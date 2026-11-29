import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { BOWLS, evaluateHolePattern, FLAVOURS } from '../../data/loungeData';
import { BowlId, FlavourId, FoilHole } from '../../types/hookah';
import { soundEngine } from '../../audio/soundEngine';

interface Stage4FoilPiercingProps {
  selectedBowlId: BowlId;
  selectedFlavours: FlavourId[];
  foilApplied: boolean;
  foilTension: number;
  foilHoles: FoilHole[];
  onApplyFoil: () => void;
  onStretchFoil: (delta: number) => void;
  onAddHole: (hole: FoilHole) => void;
  onResetFoil: () => void;
  onPrevStage: () => void;
  onNextStage: () => void;
}

export const Stage4FoilPiercing: React.FC<Stage4FoilPiercingProps> = ({
  selectedBowlId,
  selectedFlavours,
  foilApplied,
  foilTension,
  foilHoles,
  onApplyFoil,
  onStretchFoil,
  onAddHole,
  onResetFoil,
  onPrevStage,
  onNextStage,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isStretchingDrag, setIsStretchingDrag] = useState(false);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);

  const bowl = BOWLS.find((b) => b.id === selectedBowlId)!;
  const isPhunnel = selectedBowlId === 'glazed-phunnel' || selectedBowlId === 'silicone-vortex';
  const primaryFlavour = FLAVOURS.find((f) => f.id === selectedFlavours[0]) ?? FLAVOURS[0];
  const patternEval = evaluateHolePattern(foilHoles, isPhunnel);
  const isTaut = foilApplied && foilTension >= 95;

  // Render Bowl + Foil + Wrinkles/Specular Sheen + Metallic Punctures
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const outerR = w * 0.41;
    const innerR = w * 0.34;

    ctx.clearRect(0, 0, w, h);

    // Table Drop Shadow
    ctx.beginPath();
    ctx.arc(cx, cy + 8, outerR + 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    ctx.fill();

    // Underlying Bowl Rim
    const rimGrad = ctx.createRadialGradient(cx - 24, cy - 24, innerR * 0.5, cx, cy, outerR);
    rimGrad.addColorStop(0, bowl.rimColor);
    rimGrad.addColorStop(0.85, bowl.primaryColor);
    rimGrad.addColorStop(1, '#120F0E');
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    // Underlying Packed Tobacco Preview
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fillStyle = primaryFlavour.molassesColor;
    ctx.fill();
    for (let i = 0; i < 24; i++) {
      const a = i * 0.65;
      const r = (i % 5) * 18 + 15;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 8, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? primaryFlavour.baseColor : primaryFlavour.highlightColor;
      ctx.globalAlpha = 0.65;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (!foilApplied) {
      return;
    }

    // Aluminum Foil Sheet Covering Bowl
    const foilRadius = outerR + 4;
    const sheenAngle = (foilTension / 100) * 0.4;
    const foilGrad = ctx.createLinearGradient(
      cx - foilRadius * Math.cos(sheenAngle),
      cy - foilRadius,
      cx + foilRadius * Math.cos(sheenAngle),
      cy + foilRadius
    );
    foilGrad.addColorStop(0, '#94A3B8');
    foilGrad.addColorStop(0.28, '#F1F5F9');
    foilGrad.addColorStop(0.5, '#CBD5E1');
    foilGrad.addColorStop(0.75, '#F8FAFC');
    foilGrad.addColorStop(1, '#64748B');

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, foilRadius, 0, Math.PI * 2);
    ctx.fillStyle = foilGrad;
    ctx.fill();

    // Outer crimped foil collar ring
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner bowl lip impression
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Wrinkle Creases (fade away smoothly as foilTension -> 100)
    const wrinkleAlpha = Math.max(0, (100 - foilTension) / 100) * 0.52;
    if (wrinkleAlpha > 0.02) {
      ctx.strokeStyle = `rgba(30, 41, 59, ${wrinkleAlpha})`;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
        ctx.quadraticCurveTo(
          cx + Math.cos(a + 0.18) * (foilRadius * 0.58),
          cy + Math.sin(a + 0.18) * (foilRadius * 0.58),
          cx + Math.cos(a - 0.08) * foilRadius,
          cy + Math.sin(a - 0.08) * foilRadius
        );
        ctx.stroke();
      }
    }

    // Specular Drum-Tight Sheen when tension >= 95
    if (isTaut) {
      const spec = ctx.createRadialGradient(cx - 32, cy - 32, 8, cx, cy, innerR);
      spec.addColorStop(0, 'rgba(255,255,255,0.45)');
      spec.addColorStop(0.55, 'rgba(255,255,255,0.08)');
      spec.addColorStop(1, 'rgba(15,23,42,0.16)');
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.fillStyle = spec;
      ctx.fill();
    }

    // Render Realistic Foil Punctures
    foilHoles.forEach((hole) => {
      const hx = cx + hole.x * innerR;
      const hy = cy + hole.y * innerR;

      // Metallic bevel highlight around puncture
      ctx.beginPath();
      ctx.arc(hx, hy, hole.radius + 1.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.fill();

      // Dark puncture cavity
      ctx.beginPath();
      ctx.arc(hx, hy, hole.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#09090B';
      ctx.fill();
    });

    // Subtle Stainless Needle Guide Ring on Hover
    if (isTaut && cursorPos) {
      ctx.beginPath();
      ctx.arc(cursorPos.x, cursorPos.y, 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.restore();
  }, [bowl, primaryFlavour, foilApplied, foilTension, foilHoles, isTaut, cursorPos]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;

    if (!foilApplied) {
      soundEngine.playFoilCrinkle();
      onApplyFoil();
      return;
    }

    if (!isTaut) {
      setIsStretchingDrag(true);
      soundEngine.playFoilCrinkle();
      onStretchFoil(28);
      return;
    }

    // Piercing Mode
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const innerR = canvas.width * 0.34;
    const nx = (px - cx) / innerR;
    const ny = (py - cy) / innerR;

    if (Math.hypot(nx, ny) <= 0.92) {
      soundEngine.playNeedlePoke();
      onAddHole({
        x: nx,
        y: ny,
        radius: 2.8 + Math.random() * 0.8,
      });
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
    setCursorPos({ x: px, y: py });

    if (isStretchingDrag && foilApplied && !isTaut) {
      onStretchFoil(6);
    }
  };

  const handleAutoPattern = () => {
    if (!isTaut) return;
    const preset: FoilHole[] = [];
    // Outer ring (12 holes)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      preset.push({ x: Math.cos(a) * 0.74, y: Math.sin(a) * 0.74, radius: 3 });
    }
    // Inner ring (8 holes)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8 + 0.2;
      preset.push({ x: Math.cos(a) * 0.42, y: Math.sin(a) * 0.42, radius: 3 });
    }
    if (!isPhunnel) {
      preset.push({ x: 0, y: 0, radius: 3.2 });
    }
    soundEngine.playNeedlePoke();
    preset.forEach((h) => onAddHole(h));
  };

  return (
    <div className="relative flex h-full w-full flex-col justify-between px-6 pt-5 pb-6 md:px-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wider text-amber-400/90 uppercase">
            Stage 04 · Foil Tension &amp; Perforation
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold tracking-wide text-amber-50 md:text-3xl">
            {!foilApplied
              ? 'Wrap Heavy-Duty Foil'
              : !isTaut
              ? 'Stretch Foil Drum-Tight'
              : 'Pierce Airflow Holes'}
          </h2>
          <p className="mt-1 text-sm text-stone-300/85">
            {!foilApplied
              ? 'Drag or click the silver aluminum foil roll to cover the packed chillam.'
              : !isTaut
              ? 'Drag across the foil surface to smooth wrinkles into a drum-tight seal.'
              : 'Click across the taut foil with the stainless poker to pierce 15–25 evenly spaced holes.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onResetFoil}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-xs text-stone-300 hover:bg-white/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Fresh Foil Sheet
        </button>
      </div>

      {/* Main Foil Workbench */}
      <div className="my-auto grid grid-cols-1 items-center gap-6 py-2 md:grid-cols-12">
        {/* Left Side: Foil Roll & Poker Tool */}
        <div className="flex flex-col gap-3 md:col-span-4">
          {/* Foil Roll Card */}
          <button
            type="button"
            draggable={!foilApplied}
            onDragStart={(e) => e.dataTransfer.setData('text/foil', 'apply')}
            onClick={() => {
              if (!foilApplied) {
                soundEngine.playFoilCrinkle();
                onApplyFoil();
              } else if (!isTaut) {
                soundEngine.playFoilCrinkle();
                onStretchFoil(40);
              }
            }}
            className={`flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all ${
              !foilApplied
                ? 'border-amber-400/70 bg-amber-950/35 hover:bg-amber-950/50 cursor-pointer'
                : !isTaut
                ? 'border-sky-400/60 bg-sky-950/30 hover:bg-sky-950/45 cursor-pointer'
                : 'border-white/10 bg-black/45 opacity-70'
            }`}
          >
            {/* Programmatic Silver Foil Roll SVG */}
            <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0">
              <defs>
                <linearGradient id="rollSilver" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#F8FAFC" />
                  <stop offset="50%" stopColor="#94A3B8" />
                  <stop offset="100%" stopColor="#CBD5E1" />
                </linearGradient>
              </defs>
              <rect x="8" y="14" width="38" height="36" rx="6" fill="url(#rollSilver)" />
              <ellipse cx="46" cy="32" rx="8" ry="18" fill="#64748B" stroke="#E2E8F0" strokeWidth="1.5" />
              <ellipse cx="46" cy="32" rx="3" ry="7" fill="#1E293B" />
              <path d="M 14 50 L 56 50 L 52 58 L 10 58 Z" fill="url(#rollSilver)" opacity="0.85" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-stone-100">
                {!foilApplied ? 'Heavy-Duty Aluminum Foil' : !isTaut ? 'Stretch Foil Tighter' : 'Foil Drum-Tight'}
              </p>
              <p className="mt-0.5 text-xs text-stone-400">
                {!foilApplied
                  ? 'Click or drag onto the chillam'
                  : !isTaut
                  ? `Tension: ${Math.round(foilTension)}% · Click or swipe bowl`
                  : 'Ready for needle piercing'}
              </p>
            </div>
          </button>

          {/* Airflow & Pattern Meter */}
          <div className="rounded-2xl border border-white/10 bg-black/60 p-4 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-stone-200">Airflow &amp; Hole Pattern</span>
              <span className="font-mono-tabular font-semibold text-amber-300">
                {foilHoles.length} holes · {patternEval.status}
              </span>
            </div>

            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-stone-800">
              <div
                className={`h-full transition-all duration-200 ${
                  patternEval.status === 'Optimal'
                    ? 'bg-emerald-400'
                    : patternEval.status === 'Center Torn'
                    ? 'bg-red-500'
                    : 'bg-amber-500'
                }`}
                style={{ width: `${Math.min(100, (patternEval.score / 25) * 100)}%` }}
              />
            </div>

            <p className="mt-2 text-xs leading-relaxed text-stone-300">
              {patternEval.message}
            </p>

            {isTaut && foilHoles.length < 15 && (
              <button
                type="button"
                onClick={handleAutoPattern}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Quick-Pierce Concentric Ring
              </button>
            )}
          </div>
        </div>

        {/* Center/Right: Interactive Foil Canvas */}
        <div className="flex flex-col items-center justify-center md:col-span-8">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!foilApplied) {
                soundEngine.playFoilCrinkle();
                onApplyFoil();
              }
            }}
            className="relative flex items-center justify-center"
          >
            <canvas
              ref={canvasRef}
              width={340}
              height={340}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={() => setIsStretchingDrag(false)}
              onPointerLeave={() => {
                setIsStretchingDrag(false);
                setCursorPos(null);
              }}
              className={`h-64 w-64 rounded-full touch-none md:h-76 md:w-76 ${
                isTaut ? 'cursor-crosshair' : 'cursor-pointer'
              }`}
            />

            {/* Status Pill Overlay below canvas */}
            <div className="mt-2 flex items-center gap-2 text-xs text-stone-300">
              {isTaut ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Stainless Poker Active — Click foil to poke holes
                </span>
              ) : foilApplied ? (
                <span className="text-amber-300">
                  Drag across foil surface to pull edges tight ({Math.round(foilTension)}%)
                </span>
              ) : (
                <span className="text-stone-400">
                  Click the bowl or drag the foil sheet over top
                </span>
              )}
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
          Back to Packing
        </button>

        <button
          type="button"
          disabled={!isTaut || foilHoles.length < 12}
          onClick={onNextStage}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 whitespace-nowrap shrink-0 transition-all hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-stone-700 disabled:text-stone-400"
        >
          Light 3 Coconut Coals
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
