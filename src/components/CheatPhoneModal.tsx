import { useCallback, useEffect, useState } from 'react';
import {
  Bike,
  Briefcase,
  Car,
  Delete,
  Flag,
  Hash,
  Phone,
  PhoneCall,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { CheatExecutionResult, MissionHudState, PurchaseResult } from '../game/types';

interface CheatPhoneModalProps {
  open: boolean;
  mission: MissionHudState;
  onClose: () => void;
  onKeyTone: (digit: string) => void;
  onDialCheat: (code: string) => CheatExecutionResult;
  onCallChaiWali: () => PurchaseResult;
  onCallSharmaJi: () => PurchaseResult;
  onStartVillaSprint: () => PurchaseResult;
  onOpenPrivacy?: () => void;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

const CHEAT_DIRECTORY: Array<{ code: string; label: string }> = [
  { code: '3333', label: 'Black Scorpio SUV' },
  { code: '5555', label: 'Ghost Rider Bike' },
  { code: '7777', label: 'Desi Auto-Rickshaw' },
  { code: '8888', label: 'Flying Helicopter' },
  { code: '9000', label: 'Flying Hover-Bike' },
  { code: '9129', label: 'Super Jump Mode' },
];

export function CheatPhoneModal({
  open,
  mission,
  onClose,
  onKeyTone,
  onDialCheat,
  onCallChaiWali,
  onCallSharmaJi,
  onStartVillaSprint,
  onOpenPrivacy,
}: CheatPhoneModalProps) {
  const [tab, setTab] = useState<'missions' | 'dialer'>('missions');
  const [digits, setDigits] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const appendDigit = useCallback(
    (d: string) => {
      onKeyTone(d);
      setFeedback(null);
      setDigits((prev) => (prev.length >= 4 ? prev : prev + d));
    },
    [onKeyTone],
  );

  const handleBackspace = useCallback(() => {
    setFeedback(null);
    setDigits((prev) => prev.slice(0, -1));
  }, []);

  const handleCall = useCallback(() => {
    if (!digits) return;
    const result = onDialCheat(digits);
    setFeedback({ ok: result.ok, text: result.message });
    if (result.ok) {
      setDigits('');
      window.setTimeout(() => {
        onClose();
      }, 650);
    }
  }, [digits, onDialCheat, onClose]);

  useEffect(() => {
    if (!open) {
      setDigits('');
      setFeedback(null);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (tab === 'dialer') {
        if (e.key === 'Backspace') {
          e.preventDefault();
          handleBackspace();
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          handleCall();
          return;
        }
        if (/^[0-9*#]$/.test(e.key)) {
          e.preventDefault();
          appendDigit(e.key);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, tab, appendDigit, handleBackspace, handleCall, onClose]);

  if (!open) return null;

  const triggerMissionCall = (fn: () => PurchaseResult) => {
    onKeyTone('1');
    const res = fn();
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      window.setTimeout(() => {
        onClose();
      }, 550);
    }
  };

  const stepProgressPct = Math.min(100, Math.round((mission.stepCount / 5000) * 100));

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4"
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Realistic Compact Smartphone Handset Frame (solid dark surfaces, no backdrop-filter) */}
      <div
        className="relative w-full max-w-[320px] rounded-[32px] border-[3px] border-slate-600/80 bg-[#0d131a] p-4 shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
        onPointerDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Sharma Phone Mission App and Cheat Dialer"
      >
        {/* Top Phone Speaker Notch & Close Button */}
        <div className="mb-2.5 flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-10 rounded-full bg-slate-700" />
            <span className="font-display text-[11px] font-semibold tracking-wider uppercase text-slate-300">
              Sharma Phone
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close phone"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* App Switcher Tabs: Mission App vs Cheat Dialer */}
        <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-700/80 bg-[#121a24] p-1">
          <button
            type="button"
            onClick={() => {
              setTab('missions');
              setFeedback(null);
            }}
            className={`flex h-8 items-center justify-center gap-1.5 rounded-lg font-display text-[11px] font-bold uppercase tracking-wide transition-colors ${
              tab === 'missions'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Briefcase className="h-3.5 w-3.5" />
            <span>Missions</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('dialer');
              setFeedback(null);
            }}
            className={`flex h-8 items-center justify-center gap-1.5 rounded-lg font-display text-[11px] font-bold uppercase tracking-wide transition-colors ${
              tab === 'dialer'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Hash className="h-3.5 w-3.5" />
            <span>Dialer</span>
          </button>
        </div>

        {tab === 'missions' ? (
          <div className="space-y-2.5">
            {/* Active Target / Current Mission Card */}
            <div className="rounded-2xl border border-slate-700/80 bg-[#141e29] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                {mission.activeId ? `Active: ${mission.title}` : 'Current Target'}
              </div>
              <div className="mt-0.5 font-display text-xs font-bold text-white">
                {mission.activeId ? mission.objective : mission.targetText}
              </div>
              <div className="mt-2">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>Gate Unlock Steps</span>
                  <span className="font-mono-tabular font-semibold text-amber-300">
                    {mission.stepCount} / 5000
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-amber-400 transition-all duration-200"
                    style={{ width: `${stepProgressPct}%` }}
                  />
                </div>
              </div>
              {feedback && (
                <p
                  className={`mt-2 text-[11px] font-medium ${
                    feedback.ok ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </div>

            {/* Call NPCs / Start Work Contracts */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-400">
                Call For Work
              </div>

              {/* Mission 1: Chai Wali */}
              <button
                type="button"
                onClick={() => triggerMissionCall(onCallChaiWali)}
                className="flex w-full items-center justify-between rounded-xl border border-emerald-500/45 bg-[#12221c] px-3 py-2 text-left transition-colors hover:border-emerald-400 hover:bg-[#162d24] active:scale-98"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5 font-display text-xs font-bold text-white">
                    <Bike className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                    <span>Chai Wali — Chai Delivery</span>
                  </div>
                  <div className="text-[10px] text-slate-300">
                    Blue Motorcycle · 3 stops in 120s · ₹150 (+₹50 &lt;60s)
                  </div>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                  <PhoneCall className="h-3.5 w-3.5" />
                </span>
              </button>

              {/* Mission 2: Sharma Ji */}
              <button
                type="button"
                onClick={() => triggerMissionCall(onCallSharmaJi)}
                className="flex w-full items-center justify-between rounded-xl border border-orange-500/45 bg-[#231912] px-3 py-2 text-left transition-colors hover:border-orange-400 hover:bg-[#2e2016] active:scale-98"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5 font-display text-xs font-bold text-white">
                    <Car className="h-3.5 w-3.5 text-yellow-400 shrink-0" />
                    <span>Sharma Ji — Tiffin Service</span>
                  </div>
                  <div className="text-[10px] text-slate-300">
                    Yellow Sedan · Villa pickup · 180s · ₹250 (+₹100 clean)
                  </div>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-600 text-white">
                  <PhoneCall className="h-3.5 w-3.5" />
                </span>
              </button>

              {/* Mission 3: Sharma Villa Sprint */}
              <button
                type="button"
                onClick={() => triggerMissionCall(onStartVillaSprint)}
                className="flex w-full items-center justify-between rounded-xl border border-amber-500/45 bg-[#211c10] px-3 py-2 text-left transition-colors hover:border-amber-400 hover:bg-[#2c2514] active:scale-98"
              >
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-1.5 font-display text-xs font-bold text-white">
                    <Flag className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                    <span>Sharma Villa Sprint</span>
                  </div>
                  <div className="text-[10px] text-slate-300">
                    Red Jeep · Outer loop 90s · {mission.sprintFirstDone ? '₹50' : '₹200 1st lap'}
                  </div>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500 text-slate-950">
                  <Flag className="h-3.5 w-3.5" />
                </span>
              </button>
            </div>

            {onOpenPrivacy && (
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#111922] py-2 text-[11px] font-semibold text-slate-300 transition-colors hover:border-sky-500/50 hover:text-sky-300"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
                <span>Privacy Policy</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Dialer LCD Screen */}
            <div className="mb-3 rounded-2xl border border-slate-700/80 bg-[#141e29] px-3.5 py-3">
              <div className="flex items-center justify-between">
                <div className="font-mono-tabular min-h-[34px] text-2xl font-bold tracking-[0.28em] text-white">
                  {digits || <span className="text-slate-500">----</span>}
                </div>
                <button
                  type="button"
                  onClick={handleBackspace}
                  disabled={!digits}
                  aria-label="Backspace digit"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-30"
                >
                  <Delete className="h-4 w-4" />
                </button>
              </div>
              {feedback ? (
                <p
                  className={`mt-1.5 text-[11px] font-medium ${
                    feedback.ok ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {feedback.text}
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Enter 4-digit cheat code &amp; press Call
                </p>
              )}
            </div>

            {/* 3x4 Numeric Keypad */}
            <div className="grid grid-cols-3 gap-2">
              {KEYPAD_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => appendDigit(key)}
                  className="flex h-11 items-center justify-center rounded-xl border border-slate-700/70 bg-[#182330] font-display text-lg font-bold text-white shadow-sm transition-transform duration-75 hover:bg-[#223143] active:scale-94"
                >
                  {key}
                </button>
              ))}
            </div>

            {/* Green Call Button */}
            <div className="mt-3 flex justify-center">
              <button
                type="button"
                onClick={handleCall}
                disabled={digits.length === 0}
                aria-label="Call cheat code"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-400 bg-emerald-600 font-display text-sm font-bold tracking-wider uppercase text-white shadow-[0_6px_18px_rgba(16,185,129,0.4)] transition-transform duration-75 hover:bg-emerald-500 active:scale-96 disabled:opacity-45"
              >
                <Phone className="h-4 w-4" />
                <span>Call</span>
              </button>
            </div>

            {/* Quick Reference Cheat Codes (Tap any row to pre-fill!) */}
            <div className="mt-3 border-t border-slate-800 pt-2">
              <div className="mb-1.5 text-[10px] font-semibold tracking-wider uppercase text-slate-400">
                Cheat Codes
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {CHEAT_DIRECTORY.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      onKeyTone(item.code[0]);
                      setDigits(item.code);
                      setFeedback(null);
                    }}
                    className="flex flex-col items-start rounded-lg border border-slate-800 bg-[#121a24] px-2 py-1 text-left transition-colors hover:border-emerald-500/50 hover:bg-[#182433]"
                  >
                    <span className="font-mono-tabular text-xs font-bold text-amber-400">
                      {item.code}
                    </span>
                    <span className="truncate text-[10px] text-slate-300 w-full">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
