import { useState } from 'react';
import { Download, Smartphone, Store, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../pwa/useOnlineStatus';
import { usePWAInstall } from '../pwa/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Suppress install prompt when already running in standalone app mode
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) setShowGuide(true);
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => void handleClick()}
        title={isInstallable ? 'Install App on Phone' : 'Install on Phone / Store Guide'}
        aria-label="Install app on phone or view store publishing guide"
        className="flex h-8 items-center gap-1 rounded-lg border border-emerald-400/75 bg-[#0f241c]/92 px-2 font-display text-[10px] font-bold uppercase text-emerald-200 shadow-md transition-colors hover:bg-[#17382b] active:scale-95"
      >
        <Download className="h-3.5 w-3.5 text-emerald-300" />
        <span>{isInstallable ? 'Install' : isIOS ? 'iOS App' : 'App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div
            className="w-full max-w-sm rounded-3xl border-2 border-emerald-400/70 bg-[#0f1722] p-5 text-left shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
            onPointerDown={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Phone Install and App Store Publishing Guide"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Store className="h-5 w-5 text-emerald-400" />
                <h2 className="font-display text-base font-bold text-white">
                  Phone App &amp; Store Ready
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2.5 text-xs text-slate-200">
              <div className="rounded-2xl border border-slate-700/80 bg-[#15202e] p-3">
                <div className="flex items-center gap-1.5 font-display text-xs font-bold text-amber-300">
                  <Smartphone className="h-4 w-4" />
                  <span>
                    {isIOS
                      ? 'Install on iPhone / iPad (Safari)'
                      : 'Install Directly on Android / Vivo Phone'}
                  </span>
                </div>
                {isIOS ? (
                  <p className="mt-1 leading-relaxed text-slate-300">
                    1. Tap the <strong>Share</strong> icon in Safari toolbar.
                    <br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </p>
                ) : (
                  <p className="mt-1 leading-relaxed text-slate-300">
                    Open browser menu (⋮) and tap <strong>Install app</strong> /{' '}
                    <strong>Add to Home screen</strong> to play full-screen with offline caching.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-emerald-500/40 bg-[#10231c] p-3">
                <div className="font-display text-xs font-bold text-emerald-300">
                  Publish to Vivo App Store, Play Store &amp; App Store
                </div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-slate-300">
                  <li>
                    <strong>Vivo App Store / Google Play:</strong> Package the live deployed HTTPS
                    URL into a signed <code>.apk</code> / <code>.aab</code> using{' '}
                    <strong>PWABuilder</strong> (TWA) or <strong>Capacitor Android</strong>.
                  </li>
                  <li>
                    <strong>Apple App Store:</strong> Wrap the built <code>dist/</code> folder with{' '}
                    <strong>Capacitor iOS</strong> and archive in Xcode for App Store Connect.
                  </li>
                </ul>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 flex h-10 w-full items-center justify-center rounded-xl border border-emerald-300/70 bg-emerald-600 font-display text-xs font-extrabold tracking-wider uppercase text-white hover:bg-emerald-500 active:scale-95"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="pointer-events-none fixed top-3 left-1/2 z-40 -translate-x-1/2 flex items-center gap-2 rounded-lg border border-amber-300/70 bg-amber-600/95 px-3 py-1 text-[11px] font-bold text-white shadow-lg">
      <WifiOff className="h-3.5 w-3.5 text-white shrink-0" />
      <span>Offline Mode — Cached Game Ready</span>
    </div>
  );
}
