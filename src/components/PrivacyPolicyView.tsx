interface PrivacyPolicyViewProps {
  onPlayGame?: () => void;
}

export function PrivacyPolicyView({ onPlayGame }: PrivacyPolicyViewProps) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-50 overflow-y-auto touch-auto select-text bg-[#0f172a] px-4 py-8 text-slate-200">
      <main className="mx-auto max-w-3xl rounded-2xl border border-slate-700/80 bg-slate-800/95 p-6 shadow-2xl sm:p-8">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Privacy Policy — Villa Sharma - Open World Adventure
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Package ID: com.rahulkushwah.villasharma
          <br />
          Effective Date: December 14, 2026
        </p>

        <p className="mt-5 text-slate-300 leading-relaxed">
          This Privacy Policy explains how{' '}
          <strong className="text-white">Villa Sharma - Open World Adventure</strong> handles
          information when you play the game on mobile or web.
        </p>

        <section className="mt-6 space-y-2">
          <h2 className="text-lg font-semibold text-white">1. Information We Collect</h2>
          <p className="text-slate-300 leading-relaxed">
            We do <strong className="text-white">not</strong> collect, store, transmit, or share any
            personal information (such as your name, email address, phone number, location, contacts,
            photos, or device identifiers). The game does not require user registration or login.
          </p>
        </section>

        <section className="mt-6 space-y-2">
          <h2 className="text-lg font-semibold text-white">2. Local Game Progress Storage</h2>
          <p className="text-slate-300 leading-relaxed">
            Your in-game progress (such as cash balance and game state) is stored strictly locally on
            your own device using browser/WebView local storage. This data never leaves your device
            and is not uploaded to any server. You can clear this data anytime by clearing the
            app&apos;s storage or uninstalling the app.
          </p>
        </section>

        <section className="mt-6 space-y-2">
          <h2 className="text-lg font-semibold text-white">
            3. Permissions &amp; Third-Party Services
          </h2>
          <p className="text-slate-300 leading-relaxed">
            Villa Sharma does not access your camera, microphone, GPS location, contacts, or files,
            and does not include third-party advertising networks or behavioral analytics trackers.
          </p>
        </section>

        <section className="mt-6 space-y-2">
          <h2 className="text-lg font-semibold text-white">4. Children&apos;s Privacy</h2>
          <p className="text-slate-300 leading-relaxed">
            Because the app does not collect any personal data from any user, it complies with
            children&apos;s privacy expectations and does not knowingly collect personal information
            from children under 13.
          </p>
        </section>

        <section className="mt-6 space-y-2">
          <h2 className="text-lg font-semibold text-white">5. Changes to This Policy</h2>
          <p className="text-slate-300 leading-relaxed">
            We may update this Privacy Policy if future game updates add new features. Any updates
            will be posted on this page with an updated effective date.
          </p>
        </section>

        <section className="mt-6 space-y-2">
          <h2 className="text-lg font-semibold text-white">6. Contact Us</h2>
          <p className="text-slate-300 leading-relaxed">
            If you have any questions about this Privacy Policy, please contact us at:{' '}
            <a
              href="mailto:rahulkushwah6246@gmail.com"
              className="text-sky-400 underline hover:text-sky-300"
            >
              rahulkushwah6246@gmail.com
            </a>
          </p>
        </section>

        {onPlayGame && (
          <div className="mt-8">
            <button
              type="button"
              onClick={onPlayGame}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 active:scale-95"
            >
              Play Villa Sharma
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
