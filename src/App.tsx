import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CloudRain,
  Coins,
  Flag,
  Heart,
  Home,
  MessageSquare,
  Moon,
  Package,
  PackageCheck,
  ShieldCheck,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CheatPhoneModal } from './components/CheatPhoneModal';
import { MiniMap } from './components/MiniMap';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { PrivacyPolicyView } from './components/PrivacyPolicyView';
import { ShopHotelModal, type CityModalKind } from './components/ShopHotelModal';
import { TouchControls, type DrivingControlKey } from './components/TouchControls';
import { CityGameEngine } from './game/CityGameEngine';

import type {
  CheatExecutionResult,
  FoodItemId,
  HudSnapshot,
  PurchaseResult,
  ShopItemId,
  TapriItemId,
  WorldLayout,
} from './game/types';

function checkPrivacyRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const { pathname, search, hash } = window.location;
  const params = new URLSearchParams(search);
  return (
    /\/privacy(?:-policy)?(?:\.html)?\/?$/i.test(pathname) ||
    params.has('privacy') ||
    /^#\/?privacy(?:-policy)?$/i.test(hash)
  );
}

const INITIAL_HUD: HudSnapshot = {
  playerX: -2.4,
  playerY: 0.02,
  playerZ: 5.2,
  playerYaw: 0.25,
  cameraYaw: 0.34,
  speed: 0,
  zoneName: 'Sharma Villa Courtyard',
  actionState: 'idle',
  inWater: false,
  superJumpActive: false,
  isNight: false,
  isRaining: false,
  cameraViewMode: 'Follow',
  nearbyVehicle: null,
  activeVehicle: null,
  vehicles: [],
  trafficCars: [],
  npcs: [],
  coinDots: [],
  nitroActive: false,
  nitroCooldown: 0,
  canPaintVehicle: false,
  hp: 100,
  maxHp: 100,
  medkits: 1,
  coins: 1250,
  cashAnimSeq: 0,
  lastCashDelta: 0,
  lastCashReason: '',
  outfitName: 'Classic Green & White Cap',
  isEating: false,
  propertyOwned: false,
  nearbyPoi: null,
  dogJoined: false,
  dogX: -6.2,
  dogZ: 3.6,
  nearbyDog: false,
  deliveryStage: 'none',
  distanceToDelivery: 58,
  checkpointActive: false,
  checkpointX: 0,
  checkpointZ: 86,
  checkpointTimeLeft: 0,
  distanceToCheckpoint: 0,
  mission: {
    activeId: null,
    title: '',
    objective: '',
    timeLeft: 0,
    targetText: '🎯 Target: Find Work in Courtyard',
    stepCount: 0,
    chaiWaliSpawned: false,
    sharmaJiSpawned: false,
    sprintFirstDone: false,
    waypoints: [],
    activeVehicleHealth: null,
    canDeliverNow: false,
    deliverLabel: '',
  },
  npcBubble: null,
  nearbyInteractable: null,
};

export default function App() {
  const [showPrivacy, setShowPrivacy] = useState<boolean>(() => checkPrivacyRoute());

  useEffect(() => {
    const syncRoute = () => setShowPrivacy(checkPrivacyRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  if (showPrivacy) {
    return (
      <PrivacyPolicyView
        onPlayGame={() => {
          const cleanPath = window.location.pathname.replace(
            /\/privacy(?:-policy)?(?:\.html)?\/?$/i,
            '/',
          );
          window.history.replaceState(null, '', cleanPath || '/');
          setShowPrivacy(false);
        }}
      />
    );
  }

  return <GameScreen />;
}

function GameScreen() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CityGameEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cashAnimTimerRef = useRef<number | null>(null);
  const lastSeenCashSeqRef = useRef<number>(0);

  const [layout, setLayout] = useState<WorldLayout | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [runActive, setRunActive] = useState(false);
  const [audioOn, setAudioOn] = useState(true);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [cityModal, setCityModal] = useState<CityModalKind | null>(null);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [cashFloat, setCashFloat] = useState<{ seq: number; delta: number } | null>(null);

  const showToast = useCallback((ok: boolean, text: string) => {
    setToast({ ok, text });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    const engine = new CityGameEngine(
      host,
      (worldLayout) => setLayout(worldLayout),
      (snapshot) => {
        setHud(snapshot);
        if (snapshot.cashAnimSeq > lastSeenCashSeqRef.current && snapshot.lastCashDelta > 0) {
          lastSeenCashSeqRef.current = snapshot.cashAnimSeq;
          setCashFloat({ seq: snapshot.cashAnimSeq, delta: snapshot.lastCashDelta });
          if (cashAnimTimerRef.current !== null) {
            window.clearTimeout(cashAnimTimerRef.current);
          }
          cashAnimTimerRef.current = window.setTimeout(() => {
            setCashFloat(null);
          }, 1600);
        }
      },
      (ok, text) => showToast(ok, text),
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [showToast]);

  // Pause keyboard driving inputs while any modal is open
  useEffect(() => {
    engineRef.current?.setPhoneOpen(phoneOpen || cityModal !== null || privacyModalOpen);
  }, [phoneOpen, cityModal, privacyModalOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyP' && !e.repeat) {
        setCityModal(null);
        setPhoneOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (cashAnimTimerRef.current !== null) {
        window.clearTimeout(cashAnimTimerRef.current);
      }
    };
  }, []);

  const handleJoystick = useCallback((x: number, y: number) => {
    engineRef.current?.setJoystick(x, y);
  }, []);

  const handleToggleRun = useCallback(() => {
    setRunActive((prev) => {
      const next = !prev;
      engineRef.current?.setRunToggle(next);
      return next;
    });
  }, []);

  const handleJump = useCallback(() => {
    engineRef.current?.triggerJump();
  }, []);

  const handlePunch = useCallback(() => {
    engineRef.current?.triggerPunch();
  }, []);

  const handleHeal = useCallback(() => {
    engineRef.current?.triggerHeal();
  }, []);

  const handlePetTomy = useCallback(() => {
    engineRef.current?.petTomy();
  }, []);

  const handleInteractMission = useCallback(() => {
    engineRef.current?.interactWithNearbyMission();
  }, []);

  const handleDeliverMission = useCallback(() => {
    engineRef.current?.completeMissionDelivery();
  }, []);

  const handleEnterExit = useCallback(() => {
    engineRef.current?.enterOrExitVehicle();
  }, []);

  const handleTriggerNitro = useCallback(() => {
    engineRef.current?.triggerNitro();
  }, []);

  const handleCycleVehiclePaint = useCallback(() => {
    engineRef.current?.cycleVehiclePaint();
  }, []);

  const handleDrivingControl = useCallback((control: DrivingControlKey, active: boolean) => {
    engineRef.current?.setDrivingControl(control, active);
  }, []);

  const handleToggleAudio = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setAudioOn(engine.toggleAudio());
  }, []);

  const handleToggleDayNight = useCallback(() => {
    engineRef.current?.toggleDayNight();
  }, []);

  const handleToggleRain = useCallback(() => {
    engineRef.current?.toggleRain();
  }, []);

  const handleCycleCamera = useCallback(() => {
    engineRef.current?.cycleCameraDistance();
  }, []);

  const handleStartRace = useCallback(() => {
    engineRef.current?.startCheckpointRace();
  }, []);

  const handleReturnHome = useCallback(() => {
    engineRef.current?.resetToCompound();
  }, []);

  const handleKeyTone = useCallback((digit: string) => {
    engineRef.current?.playKeypadTone(digit);
  }, []);

  const handleDialCheat = useCallback(
    (code: string): CheatExecutionResult => {
      const engine = engineRef.current;
      if (!engine) {
        return { ok: false, code, message: 'Engine initializing...' };
      }
      const res = engine.executeCheatCode(code);
      if (res.ok) {
        showToast(true, res.message);
      }
      return res;
    },
    [showToast],
  );

  const handleCallChaiWali = useCallback((): PurchaseResult => {
    return engineRef.current?.startChaiDeliveryMission(true) ?? { ok: false, message: 'Not ready' };
  }, []);

  const handleCallSharmaJi = useCallback((): PurchaseResult => {
    return engineRef.current?.startTiffinServiceMission(true) ?? { ok: false, message: 'Not ready' };
  }, []);

  const handleStartVillaSprint = useCallback((): PurchaseResult => {
    return engineRef.current?.startVillaSprintMission() ?? { ok: false, message: 'Not ready' };
  }, []);

  const handleBuyShopItem = useCallback((item: ShopItemId): PurchaseResult => {
    return engineRef.current?.buyShopItem(item) ?? { ok: false, message: 'Not ready' };
  }, []);

  const handleBuyFoodItem = useCallback((item: FoodItemId): PurchaseResult => {
    return engineRef.current?.buyFoodItem(item) ?? { ok: false, message: 'Not ready' };
  }, []);

  const handleBuyTapriItem = useCallback((item: TapriItemId): PurchaseResult => {
    return engineRef.current?.buyTapriItem(item) ?? { ok: false, message: 'Not ready' };
  }, []);

  const handleBuyProperty = useCallback((): PurchaseResult => {
    return engineRef.current?.buyCityCafeProperty() ?? { ok: false, message: 'Not ready' };
  }, []);

  const handleStartDelivery = useCallback((): PurchaseResult => {
    return engineRef.current?.startFoodDelivery() ?? { ok: false, message: 'Not ready' };
  }, []);

  const hpPercent = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const hpBarColor =
    hpPercent > 55 ? 'bg-emerald-400' : hpPercent > 28 ? 'bg-amber-400' : 'bg-rose-500';

  const bubbleBorderClass =
    hud.npcBubble?.tone === 'chai'
      ? 'border-emerald-400/80 bg-[#0d2219]/95 text-emerald-100'
      : hud.npcBubble?.tone === 'tiffin'
        ? 'border-orange-400/80 bg-[#26170d]/95 text-orange-100'
        : hud.npcBubble?.tone === 'sprint'
          ? 'border-cyan-400/80 bg-[#0d202d]/95 text-cyan-100'
          : 'border-amber-300/80 bg-[#1f190d]/95 text-amber-100';

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#121922] select-none">
      <OfflineIndicator />
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={canvasHostRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Sharma Villa 3D Indian GTA Open-World Viewport"
      />

      {/* TOP-LEFT: Villa Sharma Nameplate, Tomy Badge & Circular City Mini-Map */}
      <div className="pointer-events-none fixed top-3 left-3 z-20 sm:top-4 sm:left-4">
        <MiniMap layout={layout} hud={hud} />
      </div>

      {/* TOP-CENTER: NPC Speech Bubbles, Mission Prompts, Race Timer & Toasts */}
      <div className="pointer-events-none fixed top-3 left-1/2 z-30 flex w-[235px] sm:w-[325px] -translate-x-1/2 flex-col items-center gap-1.5 sm:top-4">
        {/* NPC Voice-Line Speech Bubble */}
        {hud.npcBubble && (
          <div
            className={`w-full rounded-xl border-2 px-3 py-1.5 text-center shadow-[0_8px_24px_rgba(0,0,0,0.6)] ${bubbleBorderClass}`}
          >
            <div className="font-display text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              {hud.npcBubble.speaker}
            </div>
            <div className="text-[11px] font-medium leading-snug">{hud.npcBubble.text}</div>
          </div>
        )}

        {/* Contextual Mission Giver Prompt */}
        {hud.nearbyInteractable && !hud.activeVehicle && (
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-300/80 bg-[#0e221b]/95 px-3 py-1 font-display text-[11px] font-bold text-emerald-100 shadow-md">
            <MessageSquare className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
            <span>
              {hud.nearbyInteractable === 'chai_wali'
                ? 'Chai Wali: Press E / Punch for Chai Delivery'
                : hud.nearbyInteractable === 'sharma_ji'
                  ? 'Sharma Ji: Press E / Punch for Tiffin Service'
                  : 'Sprint Flag: Press E / Punch for Villa Sprint'}
            </span>
          </div>
        )}

        {/* Contextual Delivery Prompt */}
        {hud.mission.canDeliverNow && (
          <div className="flex items-center gap-1.5 rounded-xl border-2 border-emerald-300 bg-emerald-600/95 px-3 py-1 font-display text-[11px] font-extrabold text-white shadow-md whitespace-nowrap">
            <PackageCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Press E / F: {hud.mission.deliverLabel}</span>
          </div>
        )}

        {/* Timed Checkpoint / Speed Challenge Countdown */}
        {hud.checkpointActive && (
          <div className="flex items-center gap-2 rounded-xl border-2 border-cyan-300 bg-[#0d2230]/95 px-3 py-1 font-display text-[11px] font-extrabold text-cyan-100 shadow-md whitespace-nowrap">
            <Flag className="h-3.5 w-3.5 text-amber-300" />
            <span className="font-mono-tabular">
              ★ RACE: {hud.checkpointTimeLeft}s · {hud.distanceToCheckpoint}m (+₹250)
            </span>
          </div>
        )}

        {/* Side Hotel Tiffin Drop-Off Badge */}
        {hud.deliveryStage === 'dropoff' && (
          <div className="flex items-center gap-1.5 rounded-xl border border-sky-400/80 bg-[#0d2233]/94 px-3 py-1 font-display text-[10px] font-bold text-sky-200 shadow-md whitespace-nowrap">
            <Package className="h-3.5 w-3.5 text-sky-400" />
            <span className="font-mono-tabular">
              Hotel Drop-Off (D): {hud.distanceToDelivery}m · +₹200
            </span>
          </div>
        )}

        {/* Contextual Tomy Interaction Prompt */}
        {hud.nearbyDog && !hud.dogJoined && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-amber-300/80 bg-[#241b0c]/95 px-3 py-1 font-display text-[11px] font-bold text-amber-200 shadow-md">
            <span>🐕 Tomy is here! Tap PET TOMY (or press T) to pet Tomy</span>
          </div>
        )}

        {/* Crisp Event Toast Notification */}
        {toast && (
          <div
            className={`max-w-full truncate rounded-lg border px-3 py-1 font-display text-[11px] font-bold tracking-wide shadow-md ${
              toast.ok
                ? 'border-emerald-400/80 bg-[#0d1f18]/95 text-emerald-200'
                : 'border-rose-400/80 bg-[#241217]/95 text-rose-200'
            }`}
          >
            {toast.text}
          </div>
        )}
      </div>

      {/* TOP-RIGHT: HP + Cash Counter (+ Floating +₹XXX), Action Controls & Mission Log Panel */}
      <div className="fixed top-3 right-3 z-20 flex flex-col items-end gap-1.5 sm:top-4 sm:right-4">
        {/* Row 1: HP Bar & Persistent Cash ₹ Wallet */}
        <div className="relative pointer-events-none flex items-center gap-2.5 rounded-xl border border-white/20 bg-[#0f161d]/92 px-2.5 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.45)] whitespace-nowrap">
          <div className="flex items-center gap-1.5">
            <Heart className="h-3.5 w-3.5 text-rose-400 shrink-0" />
            <span className="font-mono-tabular text-[11px] font-bold text-white">
              {hud.hp}
            </span>
            <div className="h-1.5 w-12 sm:w-16 overflow-hidden rounded-full bg-slate-700">
              <div
                className={`h-full transition-all duration-100 ${hpBarColor}`}
                style={{ width: `${hpPercent}%` }}
              />
            </div>
          </div>

          <span className="h-3.5 w-[1px] bg-white/15" />

          <div className="relative flex items-center gap-1 font-mono-tabular text-[11px] sm:text-xs font-extrabold text-amber-300">
            <Coins className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>₹{hud.coins}</span>

            {cashFloat && (
              <span
                key={cashFloat.seq}
                className="animate-cash-float pointer-events-none absolute -top-2 right-0 font-mono-tabular text-xs sm:text-sm font-extrabold text-emerald-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
              >
                +₹{cashFloat.delta}
              </span>
            )}
          </div>
        </div>

        {/* Row 2: CAM View, RACE, App Install */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleCycleCamera}
            title="Switch Camera View (C)"
            className="flex h-8 items-center gap-1 rounded-lg border border-white/25 bg-[#0f161d]/90 px-2 font-display text-[10px] font-bold text-slate-100 shadow-md transition-colors hover:bg-[#192530] active:scale-95"
            aria-label="Switch camera view"
          >
            <Camera className="h-3.5 w-3.5 text-sky-300" />
            <span>CAM: {hud.cameraViewMode}</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleStartRace}
            title="Start 35s Checkpoint Speed Challenge (+₹250)"
            className={`flex h-8 items-center gap-1 rounded-lg border px-2 font-display text-[10px] font-extrabold uppercase shadow-md transition-colors active:scale-95 ${
              hud.checkpointActive
                ? 'border-amber-300 bg-amber-500 text-slate-950'
                : 'border-cyan-400/70 bg-[#0f202c]/92 text-cyan-200 hover:bg-[#173245]'
            }`}
            aria-label="Start Race Checkpoint"
          >
            <Flag className="h-3.5 w-3.5" />
            <span>Race</span>
          </button>

          <PWAInstallButton />
        </div>

        {/* Row 3: Weather (Rain), Day/Night, Villa Home, Audio */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleToggleRain}
            title="Toggle Monsoon Rain Weather"
            className={`flex h-8 items-center gap-1 rounded-lg border px-2 font-display text-[10px] font-bold uppercase shadow-md transition-colors active:scale-95 ${
              hud.isRaining
                ? 'border-sky-300 bg-sky-600 text-white'
                : 'border-white/20 bg-[#0f161d]/88 text-slate-200 hover:bg-[#192530]'
            }`}
            aria-label="Toggle Rain"
          >
            <CloudRain className="h-3.5 w-3.5" />
            <span>Rain</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleToggleDayNight}
            title="Toggle Day / Night Cycle"
            className={`flex h-8 w-8 items-center justify-center rounded-lg border shadow-md transition-colors active:scale-95 ${
              hud.isNight
                ? 'border-indigo-400 bg-indigo-900/90 text-amber-200'
                : 'border-white/20 bg-[#0f161d]/88 text-amber-300 hover:bg-[#192530]'
            }`}
            aria-label="Toggle Day or Night"
          >
            {hud.isNight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleReturnHome}
            title="Return to Sharma Villa Courtyard"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#0f161d]/88 text-slate-100 shadow-md transition-colors hover:bg-[#192530] active:scale-95"
            aria-label="Return to Sharma Villa"
          >
            <Home className="h-4 w-4 text-amber-400" />
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleToggleAudio}
            title="Toggle Sound Effects"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#0f161d]/88 text-slate-100 shadow-md transition-colors hover:bg-[#192530] active:scale-95"
            aria-label={audioOn ? 'Mute sound effects' : 'Enable sound effects'}
          >
            {audioOn ? (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setPrivacyModalOpen(true)}
            title="Privacy Policy"
            className="flex h-8 items-center gap-1 rounded-lg border border-white/20 bg-[#0f161d]/88 px-2 font-display text-[10px] font-bold text-slate-200 shadow-md transition-colors hover:bg-[#192530] active:scale-95"
            aria-label="Open Privacy Policy"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
            <span>Privacy</span>
          </button>
        </div>

        {/* Row 4: Mission Log Panel */}
        <div
          className={`pointer-events-none w-[205px] sm:w-[248px] rounded-xl border px-2.5 py-2 shadow-[0_8px_20px_rgba(0,0,0,0.48)] ${
            hud.mission.activeId
              ? 'border-emerald-400/65 bg-[#0f1b17]/94'
              : 'border-white/18 bg-[#0f161d]/92'
          }`}
          aria-label="Mission Log"
        >
          {hud.mission.activeId ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-display text-[11px] font-extrabold text-emerald-300">
                  Mission: {hud.mission.title}
                </span>
                {hud.mission.timeLeft > 0 && (
                  <span className="font-mono-tabular shrink-0 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                    {hud.mission.timeLeft}s
                  </span>
                )}
              </div>
              <div className="text-[10.5px] font-medium leading-snug text-slate-100">
                Objective: {hud.mission.objective}
              </div>
              {hud.mission.activeVehicleHealth !== null && (
                <div className="pt-0.5">
                  <div className="flex items-center justify-between text-[9px] text-slate-300">
                    <span>Vehicle Condition</span>
                    <span className="font-mono-tabular font-bold">
                      {Math.round(hud.mission.activeVehicleHealth)}%
                    </span>
                  </div>
                  <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full transition-all duration-150 ${
                        hud.mission.activeVehicleHealth >= 100
                          ? 'bg-emerald-400'
                          : hud.mission.activeVehicleHealth > 40
                            ? 'bg-amber-400'
                            : 'bg-rose-500'
                      }`}
                      style={{
                        width: `${Math.max(0, Math.min(100, hud.mission.activeVehicleHealth))}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-1">
              <div className="font-display text-[11px] font-bold text-amber-200">
                {hud.mission.targetText}
              </div>
              <div className="flex items-center justify-between text-[9.5px] text-slate-300">
                <span>
                  {hud.mission.sharmaJiSpawned
                    ? 'Sharma Ji unlocked at Gate'
                    : 'Walk 5000 steps or tap Phone'}
                </span>
                <span className="font-mono-tabular font-semibold text-slate-200">
                  {hud.mission.stepCount}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Keyboard Hints */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-10 hidden -translate-x-1/2 lg:block">
        <p className="rounded-md border border-white/10 bg-[#0f161d]/80 px-3 py-1 text-[10px] font-medium tracking-wide text-slate-300 whitespace-nowrap">
          {hud.activeVehicle
            ? hud.activeVehicle.category === 'hoverbike' || hud.activeVehicle.type === 'helicopter'
              ? 'WASD Fly/Drive · N Nitro · Space/Shift Altitude · C Cam · E/F Exit · P Phone'
              : 'WASD Drive · N Nitro · C Cam · E/F Exit or Deliver · P Mission Phone'
            : hud.nearbyDog
              ? 'T Pet Tomy · WASD Move · Shift Run · Space Jump · F Punch · E/F Enter · P Phone'
              : 'WASD Move · Shift Run · Space Jump · F Punch · E/F Enter/Talk · C Cam · P Phone'}
        </p>
      </div>

      {/* Classic GTA Mobile Touch Controls */}
      <TouchControls
        runActive={runActive}
        superJumpActive={hud.superJumpActive}
        medkits={hud.medkits}
        hp={hud.hp}
        activeVehicle={hud.activeVehicle}
        nearbyVehicle={hud.nearbyVehicle}
        nearbyPoi={hud.nearbyPoi}
        nearbyDog={hud.nearbyDog}
        nearbyInteractable={hud.nearbyInteractable}
        canDeliverNow={hud.mission.canDeliverNow}
        deliverLabel={hud.mission.deliverLabel}
        hasActiveMission={hud.mission.activeId !== null}
        nitroActive={hud.nitroActive}
        nitroCooldown={hud.nitroCooldown}
        canPaintVehicle={hud.canPaintVehicle}
        onJoystickChange={handleJoystick}
        onToggleRun={handleToggleRun}
        onJump={handleJump}
        onPunch={handlePunch}
        onHeal={handleHeal}
        onOpenPoi={(poi) => setCityModal(poi)}
        onPetTomy={handlePetTomy}
        onInteractMission={handleInteractMission}
        onDeliverMission={handleDeliverMission}
        onEnterExit={handleEnterExit}
        onTriggerNitro={handleTriggerNitro}
        onCycleVehiclePaint={handleCycleVehiclePaint}
        onDrivingControl={handleDrivingControl}
        onOpenPhone={() => {
          setCityModal(null);
          setPhoneOpen(true);
        }}
      />

      {/* General Store, Sharma Hotel & Dhaba, Desi Chai Tapri & City Cafe Property Modal */}
      <ShopHotelModal
        mode={cityModal}
        coins={hud.coins}
        hp={hud.hp}
        maxHp={hud.maxHp}
        outfitName={hud.outfitName}
        propertyOwned={hud.propertyOwned}
        deliveryStage={hud.deliveryStage}
        onClose={() => setCityModal(null)}
        onBuyShopItem={handleBuyShopItem}
        onBuyFoodItem={handleBuyFoodItem}
        onBuyTapriItem={handleBuyTapriItem}
        onBuyProperty={handleBuyProperty}
        onStartDelivery={handleStartDelivery}
      />

      {/* Interactive Smartphone Mission App & Cheat Dialer Overlay */}
      <CheatPhoneModal
        open={phoneOpen}
        mission={hud.mission}
        onClose={() => setPhoneOpen(false)}
        onKeyTone={handleKeyTone}
        onDialCheat={handleDialCheat}
        onCallChaiWali={handleCallChaiWali}
        onCallSharmaJi={handleCallSharmaJi}
        onStartVillaSprint={handleStartVillaSprint}
        onOpenPrivacy={() => {
          setPhoneOpen(false);
          setPrivacyModalOpen(true);
        }}
      />

      {privacyModalOpen && (
        <PrivacyPolicyView onPlayGame={() => setPrivacyModalOpen(false)} />
      )}
    </main>
  );
}
