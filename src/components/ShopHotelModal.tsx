import { useState } from 'react';
import {
  Building2,
  Coffee,
  Coins,
  HeartPulse,
  Package,
  Shirt,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  X,
  Zap,
} from 'lucide-react';
import type {
  DeliveryStage,
  FoodItemId,
  PurchaseResult,
  ShopItemId,
  TapriItemId,
} from '../game/types';

export type CityModalKind = 'shop' | 'hotel' | 'tapri' | 'property';

interface ShopHotelModalProps {
  mode: CityModalKind | null;
  coins: number;
  hp: number;
  maxHp: number;
  outfitName: string;
  propertyOwned: boolean;
  deliveryStage: DeliveryStage;
  onClose: () => void;
  onBuyShopItem: (item: ShopItemId) => PurchaseResult;
  onBuyFoodItem: (item: FoodItemId) => PurchaseResult;
  onBuyTapriItem: (item: TapriItemId) => PurchaseResult;
  onBuyProperty: () => PurchaseResult;
  onStartDelivery: () => PurchaseResult;
}

export function ShopHotelModal({
  mode,
  coins,
  hp,
  maxHp,
  outfitName,
  propertyOwned,
  deliveryStage,
  onClose,
  onBuyShopItem,
  onBuyFoodItem,
  onBuyTapriItem,
  onBuyProperty,
  onStartDelivery,
}: ShopHotelModalProps) {
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  if (!mode) return null;

  const runAction = (res: PurchaseResult) => {
    setFeedback({ ok: res.ok, text: res.message });
  };

  const title =
    mode === 'shop'
      ? 'General Store & Outfits'
      : mode === 'hotel'
        ? 'Sharma Hotel & Dhaba'
        : mode === 'tapri'
          ? 'Desi Chai Tapri'
          : 'City Café Property';

  const accentBorder =
    mode === 'shop'
      ? 'border-amber-400/70'
      : mode === 'hotel'
        ? 'border-emerald-400/70'
        : mode === 'tapri'
          ? 'border-orange-400/70'
          : 'border-purple-400/70';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          setFeedback(null);
          onClose();
        }
      }}
    >
      <div
        className={`w-full max-w-[350px] rounded-3xl border-2 ${accentBorder} bg-[#0f1722] p-4 shadow-[0_24px_60px_rgba(0,0,0,0.82)]`}
        onPointerDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            {mode === 'shop' && <ShoppingBag className="h-5 w-5 text-amber-400" />}
            {mode === 'hotel' && <UtensilsCrossed className="h-5 w-5 text-emerald-400" />}
            {mode === 'tapri' && <Coffee className="h-5 w-5 text-orange-400" />}
            {mode === 'property' && <Building2 className="h-5 w-5 text-purple-400" />}
            <h2 className="font-display text-base font-bold text-white">{title}</h2>
          </div>

          <button
            type="button"
            onClick={() => {
              setFeedback(null);
              onClose();
            }}
            aria-label="Close menu"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Balance & HP Strip */}
        <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-800 bg-[#15202e] px-3 py-2 text-xs">
          <div className="flex items-center gap-1.5 font-mono-tabular font-bold text-amber-300">
            <Coins className="h-4 w-4 text-amber-400" />
            <span>Wallet: ₹{coins}</span>
          </div>
          <div className="font-mono-tabular font-semibold text-emerald-300">
            HP: {hp} / {maxHp}
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`mt-2.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              feedback.ok
                ? 'border-emerald-500/60 bg-emerald-950/75 text-emerald-200'
                : 'border-rose-500/60 bg-rose-950/75 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Mode-Specific Menu Items */}
        <div className="mt-3 flex flex-col gap-2">
          {mode === 'shop' && (
            <>
              <button
                type="button"
                onClick={() => runAction(onBuyShopItem('medkit'))}
                className="flex items-center justify-between rounded-2xl border border-slate-700/80 bg-[#162231] px-3.5 py-2.5 text-left transition-colors hover:border-amber-400/70 hover:bg-[#1c2b3d] active:scale-[0.99]"
              >
                <div className="flex items-center gap-2.5">
                  <HeartPulse className="h-5 w-5 text-emerald-400 shrink-0" />
                  <div>
                    <div className="font-display text-sm font-bold text-white">Medkit Pack</div>
                    <div className="text-[11px] text-slate-400">+1 Medkit for quick healing</div>
                  </div>
                </div>
                <span className="font-mono-tabular rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-300">
                  ₹100
                </span>
              </button>

              <button
                type="button"
                onClick={() => runAction(onBuyShopItem('energy_drink'))}
                className="flex items-center justify-between rounded-2xl border border-slate-700/80 bg-[#162231] px-3.5 py-2.5 text-left transition-colors hover:border-amber-400/70 hover:bg-[#1c2b3d] active:scale-[0.99]"
              >
                <div className="flex items-center gap-2.5">
                  <Zap className="h-5 w-5 text-sky-400 shrink-0" />
                  <div>
                    <div className="font-display text-sm font-bold text-white">Energy Drink</div>
                    <div className="text-[11px] text-slate-400">Instant +50 HP boost</div>
                  </div>
                </div>
                <span className="font-mono-tabular rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-300">
                  ₹80
                </span>
              </button>

              <button
                type="button"
                onClick={() => runAction(onBuyShopItem('outfit'))}
                className="flex items-center justify-between rounded-2xl border border-slate-700/80 bg-[#162231] px-3.5 py-2.5 text-left transition-colors hover:border-amber-400/70 hover:bg-[#1c2b3d] active:scale-[0.99]"
              >
                <div className="flex items-center gap-2.5">
                  <Shirt className="h-5 w-5 text-amber-400 shrink-0" />
                  <div>
                    <div className="font-display text-sm font-bold text-white">Jacket &amp; Cap Style</div>
                    <div className="text-[11px] text-slate-400">Now: {outfitName}</div>
                  </div>
                </div>
                <span className="font-mono-tabular rounded-lg bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-300">
                  ₹100
                </span>
              </button>
            </>
          )}

          {mode === 'hotel' && (
            <>
              <button
                type="button"
                onClick={() => runAction(onBuyFoodItem('samosa_chai'))}
                className="flex items-center justify-between rounded-2xl border border-slate-700/80 bg-[#162231] px-3.5 py-2.5 text-left hover:border-emerald-400/70 hover:bg-[#1c2b3d]"
              >
                <div>
                  <div className="font-display text-sm font-bold text-white">Samosa &amp; Masala Chai</div>
                  <div className="text-[11px] text-emerald-300">+20 HP · Fresh street snack</div>
                </div>
                <span className="font-mono-tabular rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300">
                  ₹30
                </span>
              </button>

              <button
                type="button"
                onClick={() => runAction(onBuyFoodItem('thali'))}
                className="flex items-center justify-between rounded-2xl border border-slate-700/80 bg-[#162231] px-3.5 py-2.5 text-left hover:border-emerald-400/70 hover:bg-[#1c2b3d]"
              >
                <div>
                  <div className="font-display text-sm font-bold text-white">Special Indian Thali</div>
                  <div className="text-[11px] text-emerald-300">+50 HP · Dal, Paneer, Roti &amp; Rice</div>
                </div>
                <span className="font-mono-tabular rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300">
                  ₹80
                </span>
              </button>

              <button
                type="button"
                onClick={() => runAction(onBuyFoodItem('feast'))}
                className="flex items-center justify-between rounded-2xl border border-slate-700/80 bg-[#162231] px-3.5 py-2.5 text-left hover:border-emerald-400/70 hover:bg-[#1c2b3d]"
              >
                <div>
                  <div className="font-display text-sm font-bold text-white">Full Sharma Feast</div>
                  <div className="text-[11px] text-emerald-300">
                    Full 100 HP · Royal Sharma Thali &amp; Sweets
                  </div>
                </div>
                <span className="font-mono-tabular rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300">
                  ₹150
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const res = onStartDelivery();
                  runAction(res);
                  if (res.ok) {
                    window.setTimeout(() => {
                      setFeedback(null);
                      onClose();
                    }, 700);
                  }
                }}
                className="mt-1 flex items-center justify-between rounded-2xl border-2 border-sky-400/75 bg-[#0e2636] px-3.5 py-2.5 text-left hover:bg-[#14344a]"
              >
                <div className="flex items-center gap-2.5">
                  <Package className="h-5 w-5 text-sky-400 shrink-0" />
                  <div>
                    <div className="font-display text-sm font-bold text-white">
                      {deliveryStage === 'dropoff' ? 'Delivery Active (Cyan D)' : 'Start Tiffin Delivery'}
                    </div>
                    <div className="text-[11px] text-sky-200">Deliver hot tiffin to East Block House</div>
                  </div>
                </div>
                <span className="font-mono-tabular rounded-lg bg-sky-500/25 px-2.5 py-1 text-xs font-bold text-sky-200">
                  +₹200
                </span>
              </button>
            </>
          )}

          {mode === 'tapri' && (
            <>
              <button
                type="button"
                onClick={() => runAction(onBuyTapriItem('cutting_chai'))}
                className="flex items-center justify-between rounded-2xl border border-slate-700/80 bg-[#162231] px-3.5 py-2.5 text-left hover:border-orange-400/75 hover:bg-[#1e293b]"
              >
                <div>
                  <div className="font-display text-sm font-bold text-white">Cutting Chai</div>
                  <div className="text-[11px] text-orange-300">+15 HP · Hot ginger-cardamom tea</div>
                </div>
                <span className="font-mono-tabular rounded-lg bg-orange-500/20 px-2.5 py-1 text-xs font-bold text-orange-300">
                  ₹15
                </span>
              </button>

              <button
                type="button"
                onClick={() => runAction(onBuyTapriItem('bun_maska'))}
                className="flex items-center justify-between rounded-2xl border border-slate-700/80 bg-[#162231] px-3.5 py-2.5 text-left hover:border-orange-400/75 hover:bg-[#1e293b]"
              >
                <div>
                  <div className="font-display text-sm font-bold text-white">Bun Maska &amp; Chai</div>
                  <div className="text-[11px] text-orange-300">+30 HP · Classic desi tapri combo</div>
                </div>
                <span className="font-mono-tabular rounded-lg bg-orange-500/20 px-2.5 py-1 text-xs font-bold text-orange-300">
                  ₹35
                </span>
              </button>

              <button
                type="button"
                onClick={() => runAction(onBuyTapriItem('kulhad_chai'))}
                className="flex items-center justify-between rounded-2xl border border-slate-700/80 bg-[#162231] px-3.5 py-2.5 text-left hover:border-orange-400/75 hover:bg-[#1e293b]"
              >
                <div>
                  <div className="font-display text-sm font-bold text-white">Special Kulhad Masala Chai</div>
                  <div className="text-[11px] text-orange-300">+45 HP · Earthy clay cup masala chai</div>
                </div>
                <span className="font-mono-tabular rounded-lg bg-orange-500/20 px-2.5 py-1 text-xs font-bold text-orange-300">
                  ₹50
                </span>
              </button>
            </>
          )}

          {mode === 'property' && (
            <div className="rounded-2xl border border-purple-500/40 bg-[#1a152b] p-4 text-center">
              <Sparkles className="mx-auto mb-2 h-8 w-8 text-purple-400" />
              <h3 className="font-display text-base font-bold text-white">
                {propertyOwned ? 'Owned by Villa Sharma!' : 'Buy City Café Business'}
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                {propertyOwned
                  ? 'Your City Café is thriving and automatically pays +₹50 passive income every 20 seconds!'
                  : 'Own this prime MG Boulevard café to earn +₹50 passive income automatically every 20 seconds.'}
              </p>

              <button
                type="button"
                disabled={propertyOwned}
                onClick={() => runAction(onBuyProperty())}
                className={`mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl font-display text-sm font-bold tracking-wider uppercase transition-transform active:scale-96 ${
                  propertyOwned
                    ? 'border border-emerald-400/60 bg-emerald-900/50 text-emerald-200 cursor-default'
                    : 'border-2 border-purple-300 bg-purple-600 text-white hover:bg-purple-500'
                }`}
              >
                {propertyOwned ? 'Property Owned ✓' : 'Buy Property · ₹800'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
