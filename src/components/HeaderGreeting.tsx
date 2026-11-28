import { Users } from 'lucide-react';

interface HeaderGreetingProps {
  onOpenContactEditor?: () => void;
  isContactEditorOpen?: boolean;
}

export function HeaderGreeting({
  onOpenContactEditor,
  isContactEditorOpen = false,
}: HeaderGreetingProps) {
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

        <div data-skip-first-tap="true" className="flex items-center gap-2.5">
          {!isContactEditorOpen && onOpenContactEditor && (
            <button
              type="button"
              onClick={onOpenContactEditor}
              aria-label="కాంటాక్టులు జతచేయండి లేదా మార్చండి (Add or edit contacts for caregiver setup)"
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Users className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>కాంటాక్టులు · Edit Contacts</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
