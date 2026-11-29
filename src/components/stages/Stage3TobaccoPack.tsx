import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, RotateCcw, Sparkles } from 'lucide-react';
import { BOWLS, FLAVOURS } from '../../data/loungeData';
import { BowlId, FlavourId } from '../../types/hookah';
import { soundEngine } from '../../audio/soundEngine';

interface TobaccoPinch {
  flavourId: FlavourId;
  x: number;
  y: number;
  angle: number;
  scale: number;
}

interface Stage3TobaccoPackProps {
  selectedBowlId: BowlId;
  selectedFlavours: FlavourId[];
  tobaccoFillPercent: number;
  tobaccoPinches: TobaccoPinch[];
  onToggleFlavour: (id: FlavourId) => void;
  onAddPinch: (flavourId: FlavourId, x: number, y: number) => void;
  onFluffOrRemove: () => void;
  onResetPack: () => void;
  onPrevStage: () => void;
  onNextStage: () => void;
}

export const Stage3TobaccoPack: React.FC<Stage3TobaccoPackProps> = ({
  selectedBowlId,
  selectedFlavours,
  tobaccoFillPercent,
  tobaccoPinches,
  onToggleFlavour,
  onAddPinch,
  onFluffOrRemove,
  onResetPack,
  onPrevStage,
  onNextStage,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activePourFlavour, setActivePourFlavour] = useState<FlavourId>(
    selectedFlavours[0] ?? 'double-apple'
  );
  const [isDraggingJar, setIsDraggingJar] = useState<FlavourId | null>(null);

  const bowl = BOWLS.find((b) => b.id === selectedBowlId)!;
  const isPhunnel = selectedBowlId === 'glazed-phunnel' || selectedBowlId === 'silicone-vortex';

  // Keep activePourFlavour synced with selectedFlavours
  useEffect(() => {
    if (selectedFlavours.length > 0 && !selectedFlavours.includes(activePourFlavour)) {
      setActivePourFlavour(selectedFlavours[0]);
    }
  }, [selectedFlavours, activePourFlavour]);

  const handleSelectJar = (id: FlavourId) => {
    onToggleFlavour(id);
    setActivePourFlavour(id);
  };

  const dropPinchAt = (flavourId: FlavourId, clientX?: number, clientY?: number) => {
    if (!selectedFlavours.includes(flavourId)) {
      if (selectedFlavours.length < 2) {
        onToggleFlavour(flavourId);
      } else {
        flavourId = selectedFlavours[0];
      }
    }

    let nx = (Math.random() - 0.5) * 1.1;
    let ny = (Math.random() - 0.5) * 1.1;

    if (clientX !== undefined && clientY !== undefined && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const r = rect.width * 0.36;
      nx = Math.max(-0.85, Math.min(0.85, (clientX - cx) / r));
      ny = Math.max(-0.85, Math.min(0.85, (clientY - cy) / r));
    }

    // Keep outside phunnel central spire
    if (isPhunnel && Math.hypot(nx, ny) < 0.25) {
      const ang = Math.random() * Math.PI * 2;
      nx = Math.cos(ang) * 0.42;
      ny = Math.sin(ang) * 0.42;
    }

    soundEngine.playTobaccoPinch();
    onAddPinch(flavourId, nx, ny);
  };

  // Render Top-Down 2.5D Bowl & Shredded Shisha Leaves on HTML5 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const outerR = w * 0.42;
    const innerR = w * 0.34;

    ctx.clearRect(0, 0, w, h);

    // Subtle soft table drop shadow
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 8, outerR + 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fill();
    ctx.restore();

    // Outer Bowl Rim
    const rimGrad = ctx.createRadialGradient(cx - 24, cy - 24, innerR * 0.6, cx, cy, outerR);
    rimGrad.addColorStop(0, bowl.rimColor);
    rimGrad.addColorStop(0.8, bowl.primaryColor);
    rimGrad.addColorStop(1, '#141110');

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();

    // Inner Bowl Cavity
    const cavityGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, innerR);
    cavityGrad.addColorStop(0, '#0E0B0A');
    cavityGrad.addColorStop(0.85, '#1D1512');
    cavityGrad.addColorStop(1, '#090706');

    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fillStyle = cavityGrad;
    ctx.fill();

    // Internal airflow holes for Egyptian / Stoneware
    if (!isPhunnel) {
      const holeCoords =
        selectedBowlId === 'stoneware'
          ? [
              [0, 0],
              [0, -0.45],
              [0, 0.45],
              [-0.45, 0],
              [0.45, 0],
              [-0.32, -0.32],
              [0.32, 0.32],
            ]
          : [
              [0, 0],
              [-0.42, -0.25],
              [0.42, -0.25],
              [-0.3, 0.38],
              [0.3, 0.38],
            ];
      holeCoords.forEach(([hx, hy]) => {
        ctx.beginPath();
        ctx.arc(cx + hx * innerR * 0.72, cy + hy * innerR * 0.72, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = '#040303';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    }

    // Clip Tobacco Pinches inside Inner Bowl Ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, innerR - 3, 0, Math.PI * 2);
    ctx.clip();

    tobaccoPinches.forEach((pinch) => {
      const flav = FLAVOURS.find((f) => f.id === pinch.flavourId);
      if (!flav) return;

      const px = cx + pinch.x * (innerR * 0.74);
      const py = cy + pinch.y * (innerR * 0.74);

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(pinch.angle);
      ctx.scale(pinch.scale, pinch.scale);

      // Molasses sheen base blob
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fillStyle = flav.molassesColor;
      ctx.globalAlpha = 0.72;
      ctx.fill();

      // Organic shredded tobacco leaf strands
      ctx.globalAlpha = 0.94;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + (pinch.angle % 0.7);
        const len = 10 + (i % 3) * 5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * -4, Math.sin(a) * -4);
        ctx.quadraticCurveTo(
          Math.cos(a + 0.4) * len * 0.6,
          Math.sin(a + 0.4) * len * 0.6,
          Math.cos(a) * len,
          Math.sin(a) * len
        );
        ctx.strokeStyle = i % 2 === 0 ? flav.baseColor : flav.highlightColor;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Specular juice glint
      ctx.beginPath();
      ctx.arc(3, -3, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fill();
      ctx.restore();
    });

    ctx.restore();

    // Central Phunnel Spire / Vortex Cone rendered ON TOP of tobacco
    if (isPhunnel) {
      const spireGrad = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, 24);
      spireGrad.addColorStop(0, bowl.rimColor);
      spireGrad.addColorStop(0.7, bowl.primaryColor);
      spireGrad.addColorStop(1, '#090706');

      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fillStyle = spireGrad;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#050404';
      ctx.fill();
    }

    // Overpacked dense shadow overlay
    if (tobaccoFillPercent > 95) {
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }, [bowl, isPhunnel, selectedBowlId, tobaccoPinches, tobaccoFillPercent]);

  const isOptimal = tobaccoFillPercent >= 85 && tobaccoFillPercent <= 95;
  const isOverpacked = tobaccoFillPercent > 95;

  return (
    <div className="relative flex h-full w-full flex-col justify-between px-6 pt-5 pb-6 md:px-10">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wider text-amber-400/90 uppercase">
            Stage 03 · Shisha Preparation
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold tracking-wide text-amber-50 md:text-3xl">
            Pack Your Flavour Blend
          </h2>
          <p className="mt-1 text-sm text-stone-300/85">
            Choose 1 or mix 2 flavours, then click or drag pinches into the chillam until reaching the 85%–95% Fluffy Pack zone.
          </p>
        </div>

        {/* Active Mix Summary */}
        <div className="rounded-xl border border-amber-500/20 bg-black/60 px-4 py-2.5 text-xs backdrop-blur-md">
          <span className="text-stone-400">Selected Blend ({selectedFlavours.length}/2):</span>{' '}
          <span className="font-semibold text-amber-200">
            {selectedFlavours.length > 0
              ? selectedFlavours
                  .map((id) => FLAVOURS.find((f) => f.id === id)?.name)
                  .join(' + ')
              : 'Pick a jar below'}
          </span>
        </div>
      </div>

      {/* Main Two-Column Workbench */}
      <div className="my-auto grid grid-cols-1 items-center gap-5 py-2 md:grid-cols-12">
        {/* Left: Top-Down Chillam Canvas + Fill Meter */}
        <div className="flex flex-col items-center md:col-span-5">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const fId = (e.dataTransfer.getData('text/flavour-id') as FlavourId) || isDraggingJar || activePourFlavour;
              if (fId) dropPinchAt(fId, e.clientX, e.clientY);
              setIsDraggingJar(null);
            }}
            className="relative flex flex-col items-center"
          >
            <canvas
              ref={canvasRef}
              width={290}
              height={290}
              onClick={(e) => {
                if (selectedFlavours.length === 0) return;
                dropPinchAt(activePourFlavour, e.clientX, e.clientY);
              }}
              className="h-56 w-56 cursor-pointer rounded-full transition-transform active:scale-[0.98] md:h-64 md:w-64"
              title="Click to sprinkle a pinch of shisha"
            />
            <span className="mt-1 text-[11px] text-stone-400">
              Click bowl directly or drag from flavour jars to pack
            </span>
          </div>

          {/* Fluffy Pack Fill Meter */}
          <div className="mt-3 w-full max-w-xs rounded-xl border border-white/10 bg-black/65 px-3.5 py-2.5 backdrop-blur-md">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-stone-200">Bowl Fill Density</span>
              <span
                className={`font-mono-tabular font-semibold ${
                  isOverpacked
                    ? 'text-red-400'
                    : isOptimal
                    ? 'text-emerald-400'
                    : 'text-amber-300'
                }`}
              >
                {Math.round(tobaccoFillPercent)}%
              </span>
            </div>

            <div className="relative h-3 w-full overflow-hidden rounded-full bg-stone-800">
              {/* Optimal Zone Marker (85% - 95% out of 115%) */}
              <div
                className="absolute top-0 bottom-0 border-x border-emerald-400/70 bg-emerald-500/25"
                style={{ left: `${(85 / 115) * 100}%`, width: `${(10 / 115) * 100}%` }}
              />
              <div
                className={`h-full transition-all duration-150 ${
                  isOverpacked
                    ? 'bg-red-500'
                    : isOptimal
                    ? 'bg-emerald-400'
                    : 'bg-amber-500'
                }`}
                style={{ width: `${Math.min(100, (tobaccoFillPercent / 115) * 100)}%` }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2">
              {isOverpacked ? (
                <span className="flex items-center gap-1 text-[11px] font-medium text-red-400">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  Too dense — restricts airflow!
                </span>
              ) : isOptimal ? (
                <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  Optimal Fluffy Pack (85%–95%)
                </span>
              ) : (
                <span className="text-[11px] text-stone-400">
                  Target: 85%–95% airy fluffy pack
                </span>
              )}

              <div className="flex items-center gap-1.5">
                {tobaccoPinches.length > 0 && (
                  <button
                    type="button"
                    onClick={onFluffOrRemove}
                    className="rounded border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] text-stone-300 hover:bg-white/10"
                  >
                    Fluff / -1
                  </button>
                )}
                {tobaccoPinches.length > 0 && (
                  <button
                    type="button"
                    onClick={onResetPack}
                    className="rounded border border-white/10 p-1 text-stone-400 hover:text-stone-200"
                    title="Empty bowl"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: 6 Open Shisha Tobacco Jars */}
        <div className="md:col-span-7">
          <div className="rounded-2xl border border-amber-500/20 bg-black/55 p-4 backdrop-blur-md">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-stone-200 uppercase">
                Apothecary Flavour Jars (Mix up to 2)
              </span>
              {selectedFlavours.length > 0 && (
                <button
                  type="button"
                  onClick={() => dropPinchAt(activePourFlavour)}
                  className="rounded-lg bg-amber-500/20 border border-amber-400/50 px-3 py-1 text-xs font-medium text-amber-200 hover:bg-amber-500/30 whitespace-nowrap shrink-0"
                >
                  + Add Pinch ({FLAVOURS.find((f) => f.id === activePourFlavour)?.name})
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {FLAVOURS.map((flav) => {
                const isSelected = selectedFlavours.includes(flav.id);
                const isActivePour = activePourFlavour === flav.id && isSelected;

                return (
                  <div
                    key={flav.id}
                    draggable
                    onDragStart={(e) => {
                      setIsDraggingJar(flav.id);
                      e.dataTransfer.setData('text/flavour-id', flav.id);
                    }}
                    onDragEnd={() => setIsDraggingJar(null)}
                    onClick={() => {
                      if (isSelected) {
                        setActivePourFlavour(flav.id);
                        dropPinchAt(flav.id);
                      } else {
                        handleSelectJar(flav.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectJar(flav.id);
                      }
                    }}
                    className={`group relative flex flex-col rounded-xl border p-2.5 transition-all cursor-pointer select-none ${
                      isActivePour
                        ? 'border-amber-400 bg-amber-950/35 shadow-[0_0_18px_rgba(245,158,11,0.18)]'
                        : isSelected
                        ? 'border-amber-500/50 bg-stone-900/80'
                        : 'border-white/10 bg-stone-950/60 hover:border-amber-500/40 hover:bg-stone-900/70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {/* Open Jar Texture Swatch */}
                      <div
                        className="relative h-10 w-10 shrink-0 rounded-full border-2 border-amber-500/40 shadow-inner"
                        style={{
                          background: `radial-gradient(circle at 35% 35%, ${flav.highlightColor}, ${flav.baseColor} 65%, ${flav.molassesColor} 100%)`,
                        }}
                      >
                        <div className="absolute inset-1 rounded-full border border-white/15" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-stone-100">
                          {flav.name}
                        </p>
                        <p className="truncate text-[10px] text-stone-400">
                          {flav.notes}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-stone-400">
                      <span>
                        {isSelected ? 'Click to sprinkle' : 'Click to select'}
                      </span>
                      {isSelected && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFlavour(flav.id);
                          }}
                          className="text-stone-400 underline hover:text-amber-300"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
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
          Back to Chillam
        </button>

        <button
          type="button"
          disabled={tobaccoFillPercent < 40}
          onClick={onNextStage}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 whitespace-nowrap shrink-0 transition-all hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-stone-700 disabled:text-stone-400"
        >
          Apply Aluminum Foil
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
