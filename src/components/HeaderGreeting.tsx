export function HeaderGreeting() {
  return (
    <header className="w-full border-b border-slate-200 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-baseline gap-2.5">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-950">
              బుజ్జి
            </h1>
            <span className="text-lg font-semibold text-slate-600">
              Bujji
            </span>
          </div>
          <p className="text-sm sm:text-base font-semibold text-slate-700">
            నమస్కారం! నేను బుజ్జిని · మీ తెలుగు వాయిస్ సహాయకురాలిని.
          </p>
        </div>

        <p className="text-xs sm:text-sm font-medium text-slate-600">
          నమూనా డేటా · Demo Mode
        </p>
      </div>
    </header>
  );
}
