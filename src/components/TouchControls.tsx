import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bike,
  Building2,
  Car,
  ChevronDown,
  ChevronUp,
  Coffee,
  Flag,
  Flame,
  Footprints,
  Hand,
  HeartPulse,
  LogOut,
  MessageSquare,
  PackageCheck,
  Palette,
  ShoppingBag,
  Smartphone,
  UtensilsCrossed,
} from 'lucide-react';
import type { NearbyInteractable, VehicleSummary } from '../game/types';

export type DrivingControlKey =
  | 'steerLeft'
  | 'steerRight'
  | 'accelerate'
  | 'brakeReverse'
  | 'flyUp'
  | 'flyDown';

interface TouchControlsProps {
  runActive: boolean;
  superJumpActive: boolean;
  medkits: number;
  hp: number;
  activeVehicle: VehicleSummary | null;
  nearbyVehicle: VehicleSummary | null;
  nearbyPoi: 'shop' | 'hotel' | 'tapri' | 'property' | null;
  nearbyDog: boolean;
  nearbyInteractable: NearbyInteractable;
  canDeliverNow: boolean;
  deliverLabel: string;
  hasActiveMission: boolean;
  nitroActive: boolean;
  nitroCooldown: number;
  canPaintVehicle: boolean;
  onJoystickChange: (x: number, y: number) => void;
  onToggleRun: () => void;
  onJump: () => void;
  onPunch: () => void;
  onHeal: () => void;
  onOpenPoi: (poi: 'shop' | 'hotel' | 'tapri' | 'property') => void;
  onPetTomy: () => void;
  onInteractMission: () => void;
  onDeliverMission: () => void;
  onEnterExit: () => void;
  onTriggerNitro: () => void;
  onCycleVehiclePaint: () => void;
  onDrivingControl: (control: DrivingControlKey, active: boolean) => void;
  onOpenPhone: () => void;
}

const KNOB_MAX_RADIUS = 40;

interface HoldButtonProps {
  onChange: (active: boolean) => void;
  className: string;
  activeClassName: string;
  ariaLabel: string;
  children: React.ReactNode;
}

function HoldTouchButton({
  onChange,
  className,
  activeClassName,
  ariaLabel,
  children,
}: HoldButtonProps) {
  const [pressed, setPressed] = useState(false);

  const handleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setPressed(true);
    onChange(true);
  };

  const handleUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }
    setPressed(false);
    onChange(false);
  };

  return (
    <button
      type="button"
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      aria-label={ariaLabel}
      className={`${className} ${pressed ? activeClassName : ''}`}
    >
      {children}
    </button>
  );
}

export function TouchControls({
  runActive,
  superJumpActive,
  medkits,
  hp,
  activeVehicle,
  nearbyVehicle,
  nearbyPoi,
  nearbyDog,
  nearbyInteractable,
  canDeliverNow,
  deliverLabel,
  hasActiveMission,
  nitroActive,
  nitroCooldown,
  canPaintVehicle,
  onJoystickChange,
  onToggleRun,
  onJump,
  onPunch,
  onHeal,
  onOpenPoi,
  onPetTomy,
  onInteractMission,
  onDeliverMission,
  onEnterExit,
  onTriggerNitro,
  onCycleVehiclePaint,
  onDrivingControl,
  onOpenPhone,
}: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joystickActive, setJoystickActive] = useState(false);

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > KNOB_MAX_RADIUS) {
      dx = (dx / dist) * KNOB_MAX_RADIUS;
      dy = (dy / dist) * KNOB_MAX_RADIUS;
    }
    setKnobOffset({ x: dx, y: dy });
    onJoystickChange(dx / KNOB_MAX_RADIUS, -dy / KNOB_MAX_RADIUS);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setJoystickActive(true);
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== e.pointerId) return;
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handleStickEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }
    setJoystickActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onJoystickChange(0, 0);
  };

  const isFlyingVehicle =
    activeVehicle?.category === 'hoverbike' || activeVehicle?.type === 'helicopter';

  const interactButtonLabel =
    nearbyInteractable === 'chai_wali'
      ? 'Talk: Chai Wali'
      : nearbyInteractable === 'sharma_ji'
        ? 'Talk: Sharma Ji'
        : 'Start Sprint';

  const enterHighlighted = Boolean(nearbyVehicle || nearbyInteractable || canDeliverNow);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-3 pb-4 sm:px-7 sm:pb-6">
      {/* BOTTOM-LEFT: Virtual Joystick (or Steer Left/Right) + PHONE (Mission App) */}
      {activeVehicle ? (
        <div className="pointer-events-auto flex flex-col items-start gap-2 touch-none select-none">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onOpenPhone();
            }}
            title="Open Mission App & Cheat Phone (P)"
            aria-label="Open Mission App and Cheat Phone"
            className="flex h-10 items-center gap-1.5 rounded-xl border-2 border-emerald-400/80 bg-[#0f1722]/92 px-3 text-white shadow-[0_6px_18px_rgba(0,0,0,0.48)] transition-transform duration-100 hover:bg-[#172536] active:scale-94"
          >
            <Smartphone className="h-4 w-4 text-emerald-400" />
            <span className="font-display text-[10px] font-bold tracking-wider uppercase text-slate-100">
              Phone
            </span>
          </button>

          <div className="flex items-end gap-2.5">
            <HoldTouchButton
              onChange={(active) => onDrivingControl('steerLeft', active)}
              ariaLabel="Steer Left"
              className="flex h-[64px] w-[66px] sm:h-[68px] sm:w-[72px] flex-col items-center justify-center rounded-2xl border-2 border-white/30 bg-[#0f161d]/88 text-white shadow-[0_8px_22px_rgba(0,0,0,0.48)] transition-transform duration-75"
              activeClassName="scale-95 border-amber-400 bg-amber-500/90 text-slate-950"
            >
              <ArrowLeft className="h-6 w-6" />
              <span className="font-display text-[10px] font-bold tracking-wider uppercase">Left</span>
            </HoldTouchButton>

            <HoldTouchButton
              onChange={(active) => onDrivingControl('steerRight', active)}
              ariaLabel="Steer Right"
              className="flex h-[64px] w-[66px] sm:h-[68px] sm:w-[72px] flex-col items-center justify-center rounded-2xl border-2 border-white/30 bg-[#0f161d]/88 text-white shadow-[0_8px_22px_rgba(0,0,0,0.48)] transition-transform duration-75"
              activeClassName="scale-95 border-amber-400 bg-amber-500/90 text-slate-950"
            >
              <ArrowRight className="h-6 w-6" />
              <span className="font-display text-[10px] font-bold tracking-wider uppercase">Right</span>
            </HoldTouchButton>
          </div>
        </div>
      ) : (
        <div className="pointer-events-auto flex items-end gap-2.5 touch-none select-none">
          <div
            ref={baseRef}
            onPointerDown={handleStickDown}
            onPointerMove={handleStickMove}
            onPointerUp={handleStickEnd}
            onPointerCancel={handleStickEnd}
            className={`relative flex h-[112px] w-[112px] sm:h-[130px] sm:w-[130px] items-center justify-center rounded-full border-2 touch-none select-none transition-colors duration-150 ${
              joystickActive
                ? 'border-amber-400/80 bg-[#0f161d]/82'
                : 'border-white/25 bg-[#0f161d]/68'
            } shadow-[0_8px_24px_rgba(0,0,0,0.45)]`}
            role="slider"
            aria-label="Virtual movement joystick"
            aria-valuetext="Move Villa Sharma"
          >
            <span className="pointer-events-none absolute top-2 left-1/2 h-2 w-0.5 -translate-x-1/2 rounded-full bg-white/35" />
            <span className="pointer-events-none absolute bottom-2 left-1/2 h-2 w-0.5 -translate-x-1/2 rounded-full bg-white/35" />
            <span className="pointer-events-none absolute left-2 top-1/2 h-0.5 w-2 -translate-y-1/2 rounded-full bg-white/35" />
            <span className="pointer-events-none absolute right-2 top-1/2 h-0.5 w-2 -translate-y-1/2 rounded-full bg-white/35" />
            <div className="pointer-events-none h-14 w-14 rounded-full border border-white/10" />
            <div
              style={{
                transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
              }}
              className={`pointer-events-none absolute h-12 w-12 sm:h-14 sm:w-14 rounded-full border-2 shadow-[0_4px_14px_rgba(0,0,0,0.5)] transition-colors duration-100 ${
                joystickActive
                  ? 'border-amber-300 bg-amber-400/95'
                  : 'border-white/60 bg-slate-100/90'
              }`}
            />
          </div>

          {/* PHONE (Mission App + Cheat Dialer) on Bottom-Left */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onOpenPhone();
            }}
            title="Open Mission App & Cheat Phone (P)"
            aria-label="Open Mission App and Cheat Phone"
            className="relative mb-1 flex h-12 w-12 sm:h-13 sm:w-13 flex-col items-center justify-center rounded-2xl border-2 border-emerald-400/85 bg-[#0f1722]/92 text-white shadow-[0_8px_22px_rgba(0,0,0,0.5)] transition-transform duration-100 hover:bg-[#172536] active:scale-92"
          >
            {!hasActiveMission && (
              <span className="absolute -top-1 -right-1 rounded-full bg-amber-400 px-1 text-[8px] font-extrabold text-slate-950 shadow">
                !
              </span>
            )}
            <Smartphone className="h-4 w-4 text-emerald-400" />
            <span className="font-display mt-0.5 text-[8px] font-bold tracking-wider uppercase text-slate-100">
              Phone
            </span>
          </button>
        </div>
      )}

      {/* RIGHT SIDE: ENTER, JUMP, RUN, PUNCH OR Driving Pedals + Nitro/Paint/Deliver */}
      {activeVehicle ? (
        <div className="pointer-events-auto flex flex-col items-end gap-2 touch-none select-none">
          {/* Top Utility Row: DELIVER, NITRO, PAINT, FLY UP/DOWN, EXIT */}
          <div className="flex flex-wrap items-center justify-end gap-1.5 max-w-[260px] sm:max-w-[340px]">
            {canDeliverNow && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onDeliverMission();
                }}
                aria-label={deliverLabel || 'Deliver'}
                className="flex h-10 items-center gap-1.5 rounded-xl border-2 border-emerald-300 bg-emerald-500 px-3 font-display text-[11px] font-extrabold tracking-wider uppercase text-slate-950 shadow-[0_6px_18px_rgba(16,185,129,0.5)] transition-transform active:scale-94 hover:bg-emerald-400"
              >
                <PackageCheck className="h-4 w-4" />
                <span>{deliverLabel || 'Deliver'}</span>
              </button>
            )}

            {canPaintVehicle && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onCycleVehiclePaint();
                }}
                aria-label="Switch Vehicle Paint Color"
                className="flex h-10 items-center gap-1 rounded-xl border-2 border-amber-300/85 bg-[#291f0c]/92 px-2.5 font-display text-[10px] font-bold tracking-wider uppercase text-amber-200 shadow-md transition-transform active:scale-94 hover:bg-[#3a2c12]"
              >
                <Palette className="h-3.5 w-3.5 text-amber-300" />
                <span>Color</span>
              </button>
            )}

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onTriggerNitro();
              }}
              disabled={nitroCooldown > 0 && !nitroActive}
              aria-label="Nitro Speed Boost"
              className={`flex h-10 items-center gap-1 rounded-xl border-2 px-2.5 font-display text-[10px] font-extrabold tracking-wider uppercase shadow-md transition-transform active:scale-94 ${
                nitroActive
                  ? 'border-cyan-200 bg-cyan-400 text-slate-950'
                  : nitroCooldown > 0
                    ? 'border-slate-600 bg-[#141d26]/85 text-slate-400'
                    : 'border-cyan-400 bg-[#0d2738]/92 text-cyan-200 hover:bg-[#143a52]'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{nitroActive ? 'Boost!' : nitroCooldown > 0 ? `${nitroCooldown}s` : 'Nitro'}</span>
            </button>

            {isFlyingVehicle && (
              <>
                <HoldTouchButton
                  onChange={(active) => onDrivingControl('flyDown', active)}
                  ariaLabel="Fly Down"
                  className="flex h-10 w-12 flex-col items-center justify-center rounded-xl border border-cyan-300/60 bg-[#0d2230]/90 text-cyan-200 shadow-md transition-transform"
                  activeClassName="scale-95 bg-cyan-500 text-slate-950"
                >
                  <ChevronDown className="h-4 w-4" />
                  <span className="font-display text-[8px] font-bold uppercase">Down</span>
                </HoldTouchButton>
                <HoldTouchButton
                  onChange={(active) => onDrivingControl('flyUp', active)}
                  ariaLabel="Fly Up"
                  className="flex h-10 w-12 flex-col items-center justify-center rounded-xl border border-cyan-300/75 bg-[#0d2a3d]/90 text-cyan-200 shadow-md transition-transform"
                  activeClassName="scale-95 bg-cyan-400 text-slate-950"
                >
                  <ChevronUp className="h-4 w-4" />
                  <span className="font-display text-[8px] font-bold uppercase">Fly</span>
                </HoldTouchButton>
              </>
            )}

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onEnterExit();
              }}
              aria-label="Exit Vehicle"
              className="flex h-10 items-center gap-1.5 rounded-xl border-2 border-rose-400/80 bg-[#2a1218]/92 px-3 font-display text-xs font-bold tracking-wider uppercase text-rose-100 shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform active:scale-95 hover:bg-[#3d1721]"
            >
              <LogOut className="h-4 w-4 text-rose-300" />
              <span>Exit</span>
            </button>
          </div>

          <div className="flex items-end gap-2.5">
            <HoldTouchButton
              onChange={(active) => onDrivingControl('brakeReverse', active)}
              ariaLabel="Brake and Reverse Pedal"
              className="flex h-[74px] w-[58px] sm:w-[62px] flex-col items-center justify-center rounded-2xl border-2 border-rose-400/75 bg-[#241318]/90 text-rose-100 shadow-[0_8px_22px_rgba(0,0,0,0.5)] transition-transform duration-75"
              activeClassName="scale-95 border-rose-300 bg-rose-600 text-white"
            >
              <ArrowDown className="h-5 w-5 mb-0.5 text-rose-300" />
              <span className="font-display text-[10px] font-bold tracking-wider uppercase">Brake</span>
              <span className="text-[9px] opacity-75">Rev</span>
            </HoldTouchButton>

            <HoldTouchButton
              onChange={(active) => onDrivingControl('accelerate', active)}
              ariaLabel="Accelerator Pedal"
              className="flex h-[94px] w-[64px] sm:w-[68px] flex-col items-center justify-center rounded-2xl border-2 border-emerald-400 bg-emerald-600/95 text-white shadow-[0_10px_24px_rgba(16,185,129,0.38)] transition-transform duration-75"
              activeClassName="scale-95 border-emerald-200 bg-emerald-400 text-slate-950"
            >
              <ArrowUp className="h-6 w-6 mb-0.5" />
              <span className="font-display text-[11px] font-bold tracking-wider uppercase">Gas</span>
            </HoldTouchButton>
          </div>
        </div>
      ) : (
        <div className="pointer-events-auto flex flex-col items-end gap-2 touch-none select-none">
          {/* Contextual Open-World Interaction Row */}
          <div className="flex flex-wrap items-center justify-end gap-1.5 max-w-[235px] sm:max-w-[310px]">
            {canDeliverNow && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onDeliverMission();
                }}
                aria-label={deliverLabel || 'Deliver'}
                className="flex h-10 items-center gap-1.5 rounded-xl border-2 border-emerald-300 bg-emerald-500 px-3 font-display text-[11px] font-extrabold tracking-wide uppercase text-slate-950 shadow-[0_6px_18px_rgba(16,185,129,0.5)] transition-transform active:scale-94 hover:bg-emerald-400"
              >
                <PackageCheck className="h-4 w-4" />
                <span>{deliverLabel || 'Deliver'}</span>
              </button>
            )}

            {nearbyInteractable && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onInteractMission();
                }}
                aria-label={interactButtonLabel}
                className={`flex h-10 items-center gap-1.5 rounded-xl border-2 px-3 font-display text-[11px] font-extrabold tracking-wide uppercase shadow-md transition-transform active:scale-94 ${
                  nearbyInteractable === 'sprint_flag'
                    ? 'border-amber-300 bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'border-emerald-300 bg-emerald-600 text-white hover:bg-emerald-500'
                }`}
              >
                {nearbyInteractable === 'sprint_flag' ? (
                  <Flag className="h-4 w-4" />
                ) : (
                  <MessageSquare className="h-4 w-4" />
                )}
                <span>{interactButtonLabel}</span>
              </button>
            )}

            {nearbyDog && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onPetTomy();
                }}
                aria-label="Pet Tomy"
                title="Pet Tomy so Tomy follows you"
                className="flex h-10 items-center gap-1.5 rounded-xl border-2 border-amber-300 bg-amber-500 px-3 font-display text-[11px] font-extrabold tracking-wide text-slate-950 shadow-[0_6px_18px_rgba(245,158,11,0.48)] transition-transform active:scale-94 hover:bg-amber-400"
              >
                <span>PET TOMY 🐕</span>
              </button>
            )}

            {nearbyPoi === 'shop' && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onOpenPoi('shop');
                }}
                aria-label="Open General Store"
                className="flex h-10 items-center gap-1.5 rounded-xl border-2 border-amber-300 bg-amber-500 px-3 font-display text-[11px] font-extrabold tracking-wider uppercase text-slate-950 shadow-md transition-transform active:scale-94 hover:bg-amber-400"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Shop</span>
              </button>
            )}

            {nearbyPoi === 'hotel' && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onOpenPoi('hotel');
                }}
                aria-label="Open Sharma Hotel and Dhaba Menu"
                className="flex h-10 items-center gap-1.5 rounded-xl border-2 border-emerald-300 bg-emerald-600 px-3 font-display text-[11px] font-extrabold tracking-wider uppercase text-white shadow-md transition-transform active:scale-94 hover:bg-emerald-500"
              >
                <UtensilsCrossed className="h-4 w-4" />
                <span>Eat Food</span>
              </button>
            )}

            {nearbyPoi === 'tapri' && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onOpenPoi('tapri');
                }}
                aria-label="Open Desi Chai Tapri"
                className="flex h-10 items-center gap-1.5 rounded-xl border-2 border-orange-300 bg-orange-600 px-3 font-display text-[11px] font-extrabold tracking-wider uppercase text-white shadow-md transition-transform active:scale-94 hover:bg-orange-500"
              >
                <Coffee className="h-4 w-4" />
                <span>Chai Tapri</span>
              </button>
            )}

            {nearbyPoi === 'property' && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onOpenPoi('property');
                }}
                aria-label="Open City Cafe Property"
                className="flex h-10 items-center gap-1.5 rounded-xl border-2 border-purple-300 bg-purple-600 px-3 font-display text-[11px] font-extrabold tracking-wider uppercase text-white shadow-md transition-transform active:scale-94 hover:bg-purple-500"
              >
                <Building2 className="h-4 w-4" />
                <span>City Cafe</span>
              </button>
            )}

            {medkits > 0 && hp < 100 && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onHeal();
                }}
                aria-label="Use Medkit"
                className="flex h-10 items-center gap-1 rounded-xl border-2 border-emerald-300 bg-[#0f241c]/92 px-2.5 font-display text-[10px] font-bold uppercase text-emerald-200 shadow-md transition-transform active:scale-94"
              >
                <HeartPulse className="h-3.5 w-3.5" />
                <span>Heal ({medkits})</span>
              </button>
            )}
          </div>

          {/* Persistent Classic Bottom-Right Controls: ENTER, JUMP, RUN, PUNCH */}
          <div className="relative h-[136px] w-[144px] sm:h-[146px] sm:w-[158px]">
            {/* ENTER Button (Top-Left of right cluster, always accessible!) */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onEnterExit();
              }}
              aria-label={nearbyVehicle ? `Enter ${nearbyVehicle.label}` : 'Enter Vehicle or Interact'}
              className={`absolute left-[2px] top-[2px] flex h-[54px] w-[54px] sm:h-[58px] sm:w-[58px] flex-col items-center justify-center rounded-full border-2 font-display text-[9px] sm:text-[10px] font-bold tracking-wider uppercase shadow-[0_6px_18px_rgba(0,0,0,0.48)] transition-transform duration-100 active:scale-92 ${
                enterHighlighted
                  ? 'border-emerald-300 bg-emerald-600 text-white shadow-[0_6px_18px_rgba(16,185,129,0.5)] hover:bg-emerald-500'
                  : 'border-emerald-400/45 bg-[#0f1c1a]/90 text-emerald-200 hover:bg-[#162a26]'
              }`}
            >
              {nearbyVehicle?.category === 'bike' ? (
                <Bike className="h-4 w-4 mb-0.5" />
              ) : (
                <Car className="h-4 w-4 mb-0.5" />
              )}
              <span>Enter</span>
            </button>

            {/* RUN Sprint Toggle (Bottom-Left of right cluster) */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onToggleRun();
              }}
              aria-pressed={runActive}
              aria-label="Toggle Sprint Run"
              className={`absolute left-0 bottom-[6px] flex h-[54px] w-[54px] sm:h-[58px] sm:w-[58px] flex-col items-center justify-center rounded-full border-2 font-display text-[9px] sm:text-[10px] font-bold tracking-wider uppercase shadow-[0_6px_18px_rgba(0,0,0,0.48)] transition-transform duration-100 active:scale-92 ${
                runActive
                  ? 'border-emerald-300 bg-emerald-600 text-white'
                  : 'border-white/30 bg-[#0f161d]/88 text-slate-100 hover:bg-[#1a2632]'
              }`}
            >
              <Footprints className="h-4 w-4 mb-0.5" />
              <span>Run</span>
            </button>

            {/* JUMP Button (Top-Right above Punch) */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onJump();
              }}
              aria-label="Jump"
              className={`absolute right-[4px] top-0 flex h-[56px] w-[56px] sm:h-[60px] sm:w-[60px] flex-col items-center justify-center rounded-full border-2 font-display text-[9px] sm:text-[10px] font-bold tracking-wider uppercase text-white shadow-[0_6px_18px_rgba(0,0,0,0.48)] transition-transform duration-100 active:scale-92 ${
                superJumpActive
                  ? 'border-amber-300 bg-amber-600/95 hover:bg-amber-500'
                  : 'border-sky-300/80 bg-[#122638]/92 hover:bg-[#17334c]'
              }`}
            >
              <ArrowUp className={`h-4 w-4 ${superJumpActive ? 'text-amber-100' : 'text-sky-300'}`} />
              <span>{superJumpActive ? 'Super' : 'Jump'}</span>
            </button>

            {/* PUNCH Button (Bottom-Right Primary Action) */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onPunch();
              }}
              aria-label="Punch"
              className="absolute right-0 bottom-0 flex h-[66px] w-[66px] sm:h-[72px] sm:w-[72px] flex-col items-center justify-center rounded-full border-2 border-amber-300 bg-[#b45309]/95 font-display text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase text-white shadow-[0_8px_22px_rgba(217,119,6,0.42)] transition-transform duration-75 hover:bg-[#d97706] active:scale-92"
            >
              <Hand className="h-5 w-5 mb-0.5" />
              <span>Punch</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
