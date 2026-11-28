export function HeaderGreeting() {
  return (
    <header className="w-full border-b border-slate-200 bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-baseline gap-3">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-950">
              బుజ్జి
            </h1>
            <span className="text-lg sm:text-xl font-semibold text-slate-600">
              Bujji
            </span>
          </div>
          <p className="text-base sm:text-lg font-semibold text-slate-800">
            నమస్కారం! నేను మీ తెలుగు వాయిస్ సహాయకుడిని.
          </p>
        </div>

        <p className="text-xs sm:text-sm font-medium text-slate-600">
          ఫోన్ &amp; మెసేజ్ సహాయకుడు · నమూనా డేటా (Demo Mode)
        </p>
      </div>
    </header>
  );
}
