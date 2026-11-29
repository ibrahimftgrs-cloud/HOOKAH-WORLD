import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Lock,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeSweetSpotRange,
  FLAVOURS,
  getOrderCriteriaStatus,
  SECRET_MIXES,
} from '../data/loungeData';
import {
  CustomMixRecipe,
  FlavourId,
  HookahSessionState,
  OrderEvaluationResult,
  VipOrderTicket,
} from '../types/hookah';

interface VipOrderTicketCardProps {
  order: VipOrderTicket;
  session: HookahSessionState;
  patienceRatioRef: React.MutableRefObject<number>;
  evaluation: OrderEvaluationResult | null;
  onServeOrder: () => void;
  onNextGuest: () => void;
}

function formatTimer(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

interface VipPatienceDisplayProps {
  orderId: string;
  patienceSeconds: number;
  patienceRatioRef: React.MutableRefObject<number>;
  paused: boolean;
  onTickPercent?: (pct: number) => void;
}

const VipPatienceCountdown: React.FC<
  VipPatienceDisplayProps & { barRef: React.RefObject<HTMLDivElement | null> }
> = React.memo(({ orderId, patienceSeconds, patienceRatioRef, paused, barRef }) => {
  const [remainingSeconds, setRemainingSeconds] = useState(patienceSeconds);

  useEffect(() => {
    setRemainingSeconds(patienceSeconds);
    patienceRatioRef.current = 1;
    if (barRef.current) {
      barRef.current.style.transform = 'scaleX(1)';
      barRef.current.className =
        'h-full w-full origin-left transition-transform duration-300 bg-emerald-400';
    }
  }, [orderId, patienceSeconds, patienceRatioRef, barRef]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setRemainingSeconds((prev) => {
        const next = Math.max(0, prev - 1);
        const ratio = next / patienceSeconds;
        patienceRatioRef.current = ratio;
        if (barRef.current) {
          barRef.current.style.transform = `scaleX(${ratio})`;
          const pct = ratio * 100;
          barRef.current.className = `h-full w-full origin-left transition-transform duration-300 ${
            pct > 45 ? 'bg-emerald-400' : pct > 20 ? 'bg-amber-400' : 'bg-rose-500'
          }`;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paused, patienceSeconds, patienceRatioRef, barRef]);

  if (paused) return null;
  return (
    <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-stone-300">
      <Clock className="h-3 w-3 text-amber-400" />
      {formatTimer(remainingSeconds)}
    </span>
  );
});

export const VipOrderTicketCard: React.FC<VipOrderTicketCardProps> = React.memo(({
  order,
  session,
  patienceRatioRef,
  evaluation,
  onServeOrder,
  onNextGuest,
}) => {
  const [minimized, setMinimized] = useState(false);
  const patienceBarRef = React.useRef<HTMLDivElement | null>(null);

  const criteria = useMemo(() => getOrderCriteriaStatus(session, order), [session, order]);

  return (
    <aside
      aria-label="VIP Guest Order Ticket"
      className="pointer-events-auto fixed top-16 left-4 z-20 w-[290px] rounded-2xl border border-amber-500/35 bg-[#121214]/95 shadow-[0_14px_40px_rgba(0,0,0,0.85)]"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Custom SVG Guest Avatar */}
          <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0 rounded-full border border-amber-400/50">
            <rect width="36" height="36" rx="18" fill={order.avatarColor} fillOpacity="0.22" />
            <circle cx="18" cy="14" r="6" fill={order.avatarColor} />
            <path d="M7 33c1.5-6.2 6-9.5 11-9.5s9.5 3.3 11 9.5" fill={order.avatarColor} fillOpacity="0.85" />
            <text
              x="18"
              y="16.5"
              textAnchor="middle"
              fill="#FFFBEB"
              fontSize="7.5"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {order.avatarInitials}
            </text>
          </svg>

          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-amber-200">{order.guestName}</p>
            <p className="truncate text-[11px] text-stone-400">{order.guestTitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <VipPatienceCountdown
            orderId={order.id}
            patienceSeconds={order.patienceSeconds}
            patienceRatioRef={patienceRatioRef}
            paused={Boolean(evaluation)}
            barRef={patienceBarRef}
          />
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            aria-label={minimized ? 'Expand order ticket' : 'Minimize order ticket'}
            className="rounded-lg p-1 text-stone-400 hover:bg-white/10 hover:text-stone-100"
          >
            {minimized ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Patience Timer Bar (compositor-only scaleX, updated directly via ref) */}
      {!evaluation && !minimized && (
        <div className="h-1 w-full overflow-hidden bg-stone-800">
          <div
            ref={patienceBarRef}
            className="h-full w-full origin-left bg-emerald-400 transition-transform duration-300"
            style={{ transform: 'scaleX(1)' }}
          />
        </div>
      )}

      {!minimized && !evaluation && (
        <div className="flex flex-col gap-2.5 p-3">
          <p className="text-[11px] leading-relaxed text-stone-200">{order.cravingText}</p>

          <div className="flex flex-col gap-1.5 text-[11px]">
            {[
              { label: order.pipeStyleLabel, ok: criteria.pipeMatch },
              { label: order.bowlLabel, ok: criteria.bowlMatch },
              { label: order.flavourLabel, ok: criteria.flavourMatch },
              { label: order.heatLabel, ok: criteria.heatMatch },
              ...(order.preferIceOrMintVase
                ? [{ label: 'Ice / Mint / LED Vase', ok: criteria.vaseMatch }]
                : []),
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-2 rounded-lg bg-black/45 px-2.5 py-1.5"
              >
                <span className={item.ok ? 'text-emerald-200' : 'text-stone-300'}>{item.label}</span>
                <span
                  className={`font-mono-tabular text-[10px] font-semibold whitespace-nowrap ${
                    item.ok ? 'text-emerald-400' : 'text-stone-500'
                  }`}
                >
                  {item.ok ? 'Matched' : 'Pending'}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="font-mono-tabular text-[11px] text-amber-300">
              Est. Tip ${order.baseTip}+
            </span>
            {session.stage === 6 ? (
              <button
                type="button"
                onClick={onServeOrder}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-stone-950 whitespace-nowrap shrink-0 hover:bg-emerald-400"
              >
                <Award className="h-3.5 w-3.5" />
                Serve Guest
              </button>
            ) : (
              <span className="text-[11px] text-stone-400">Reach Stage 6 to serve</span>
            )}
          </div>
        </div>
      )}

      {/* Completed Order Evaluation Scorecard */}
      {!minimized && evaluation && (
        <div className="flex flex-col gap-2.5 p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((starIdx) => (
                <Star
                  key={starIdx}
                  className={`h-4 w-4 ${
                    starIdx <= evaluation.stars
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-stone-700'
                  }`}
                />
              ))}
            </div>
            <div className="font-mono-tabular text-xs font-semibold text-emerald-300">
              +${evaluation.totalTip} · +{evaluation.xpEarned} XP
            </div>
          </div>

          <p className="text-[11px] italic leading-relaxed text-stone-200">
            "{evaluation.guestQuote}"
          </p>

          <div className="flex flex-col gap-1 text-[11px]">
            {evaluation.breakdown.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-stone-300">
                  {row.passed ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <X className="h-3 w-3 text-rose-400" />
                  )}
                  {row.label}
                </span>
                <span className="truncate text-[10px] text-stone-400">{row.detail}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onNextGuest}
            className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-400"
          >
            Next VIP Guest
          </button>
        </div>
      )}
    </aside>
  );
});

interface RecipeBookModalProps {
  open: boolean;
  discoveredIds: string[];
  customMixes: CustomMixRecipe[];
  currentFlavours: FlavourId[];
  onClose: () => void;
  onLoadMix: (flavours: FlavourId[]) => void;
  onSaveCustomMix: (name: string) => void;
  onDeleteCustomMix: (id: string) => void;
}

export const RecipeBookModal: React.FC<RecipeBookModalProps> = React.memo(({
  open,
  discoveredIds,
  customMixes,
  currentFlavours,
  onClose,
  onLoadMix,
  onSaveCustomMix,
  onDeleteCustomMix,
}) => {
  const [mixName, setMixName] = useState('');

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = mixName.trim();
    if (!trimmed) return;
    onSaveCustomMix(trimmed);
    setMixName('');
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="flex max-h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-500/35 bg-[#121214] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-base font-semibold text-amber-200">
              Lounge Secret Mix &amp; House Recipe Book
            </h2>
            <span className="font-mono-tabular text-xs text-stone-400">
              {discoveredIds.length} / {SECRET_MIXES.length} Discovered
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto p-5">
          {/* Save Current Blend Section */}
          <form
            onSubmit={handleSave}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-black/50 p-3.5"
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-amber-300">Save Current Bowl Blend</p>
              <p className="mt-0.5 truncate text-[11px] text-stone-300">
                {currentFlavours
                  .map((id) => FLAVOURS.find((f) => f.id === id)?.name)
                  .filter(Boolean)
                  .join(' + ')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={32}
                value={mixName}
                onChange={(e) => setMixName(e.target.value)}
                placeholder="Name your house blend..."
                className="w-48 rounded-lg border border-white/15 bg-[#18181B] px-3 py-1.5 text-xs text-stone-100 placeholder:text-stone-500 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!mixName.trim()}
                className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-stone-950 whitespace-nowrap hover:bg-amber-400 disabled:bg-stone-700 disabled:text-stone-400"
              >
                Save My Mix
              </button>
            </div>
          </form>

          {/* Saved Custom House Blends */}
          {customMixes.length > 0 && (
            <section>
              <h3 className="mb-2.5 text-xs font-semibold text-stone-200">
                My Custom House Blends ({customMixes.length})
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {customMixes.map((mix) => (
                  <div
                    key={mix.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/45 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-amber-200">{mix.name}</p>
                      <p className="truncate text-[11px] text-stone-400">
                        {mix.flavours
                          .map((id) => FLAVOURS.find((f) => f.id === id)?.name)
                          .filter(Boolean)
                          .join(' + ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadMix(mix.flavours);
                          onClose();
                        }}
                        className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/35"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomMix(mix.id)}
                        aria-label={`Delete ${mix.name}`}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 12 Secret Signature Combos */}
          <section>
            <h3 className="mb-2.5 text-xs font-semibold text-stone-200">
              12 Secret Signature Combos
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SECRET_MIXES.map((recipe) => {
                const unlocked = discoveredIds.includes(recipe.id);
                return (
                  <div
                    key={recipe.id}
                    className={`flex flex-col justify-between gap-2 rounded-xl border p-3 ${
                      unlocked
                        ? 'border-amber-400/45 bg-amber-950/25'
                        : 'border-white/10 bg-black/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-stone-100">
                          {unlocked ? (
                            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-stone-500" />
                          )}
                          <span>{recipe.name}</span>
                        </p>
                        <p className="mt-0.5 text-[10px] text-amber-300/85">{recipe.profile}</p>
                      </div>
                      {unlocked && (
                        <button
                          type="button"
                          onClick={() => {
                            onLoadMix(recipe.flavours);
                            onClose();
                          }}
                          className="rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-200 whitespace-nowrap hover:bg-amber-500/35"
                        >
                          Pack Mix
                        </button>
                      )}
                    </div>

                    {unlocked ? (
                      <div className="text-[11px] text-stone-300">
                        <p className="font-medium text-emerald-300">
                          {recipe.flavours
                            .map((id) => {
                              const spec = FLAVOURS.find((f) => f.id === id);
                              return spec ? `${spec.brandName} ${spec.name}` : id;
                            })
                            .join(' + ')}
                        </p>
                        <p className="mt-1 text-stone-400">{recipe.description}</p>
                      </div>
                    ) : (
                      <p className="text-[11px] italic text-stone-400">
                        Hint: {recipe.clue}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
});

interface BowlTemperatureGaugeProps {
  session: HookahSessionState;
}

export const BowlTemperatureGauge: React.FC<BowlTemperatureGaugeProps> = React.memo(({ session }) => {
  const sweet = computeSweetSpotRange(session.selectedFlavours, session.selectedCoalTypeId);
  const minTemp = 90;
  const maxTemp = 240;
  const span = maxTemp - minTemp;

  const pct = Math.max(0, Math.min(100, ((session.bowlHeat - minTemp) / span) * 100));
  const sweetStartPct = ((sweet.min - minTemp) / span) * 100;
  const sweetWidthPct = ((sweet.max - sweet.min) / span) * 100;

  const isTooHot = session.bowlHeat > sweet.max;
  const isWarming = session.bowlHeat < sweet.min;
  const statusText = isTooHot
    ? 'Overheated · Tap Ash / Purge'
    : isWarming
    ? 'Warming Up'
    : 'Sweet Spot · Lush Clouds';
  const statusColor = isTooHot
    ? 'text-rose-400'
    : isWarming
    ? 'text-sky-300'
    : 'text-emerald-400';

  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-white/10 bg-black/55 px-3 py-2">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="flex items-center gap-1 font-medium text-stone-200">
          <Flame className="h-3.5 w-3.5 text-orange-400" />
          Bowl Heat
        </span>
        <span className={`font-semibold ${statusColor}`}>{statusText}</span>
        <span className="font-mono-tabular text-amber-200">{Math.round(session.bowlHeat)}°C</span>
      </div>

      {/* Horizontal Temperature Track with Green Sweet Spot */}
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-stone-800">
        {/* Green Sweet Spot Zone */}
        <div
          className="absolute inset-y-0 bg-emerald-500/45 border-x border-emerald-400/70"
          style={{ left: `${sweetStartPct}%`, width: `${sweetWidthPct}%` }}
        />
        {/* Live Needle Marker (GPU-composited translateX) */}
        <div
          className="pointer-events-none absolute inset-0 transition-transform duration-150"
          style={{ transform: `translateX(${pct}%)` }}
        >
          <div
            className={`h-full w-1.5 -translate-x-1/2 rounded-full ${
              isTooHot ? 'bg-rose-400' : isWarming ? 'bg-sky-300' : 'bg-emerald-300'
            }`}
          />
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] text-stone-400">
        <span>{sweet.label}</span>
        <span className="font-mono-tabular">
          Target {sweet.min}–{sweet.max}°C
        </span>
      </div>
    </div>
  );
});
