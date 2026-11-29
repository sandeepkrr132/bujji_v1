import { type ReactNode, forwardRef } from 'react';

interface DialogButton {
  label: string;
  onClick: () => void;
  href?: string;
  icon: ReactNode;
  variant: 'primary' | 'secondary' | 'danger';
  size?: 'large' | 'medium';
  ariaLabel: string;
}

interface ConfirmationDialogProps {
  title: string;
  subtitle: string;
  buttons: DialogButton[];
  headerNote?: string;
  className?: string;
}

const VARIANT_STYLES: Record<DialogButton['variant'], string> = {
  primary: 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white',
  secondary: 'bg-blue-700 hover:bg-blue-600 border-blue-300 text-white',
  danger: 'bg-red-600 hover:bg-red-500 border-red-300 text-white',
};

const SIZE_STYLES: Record<'large' | 'medium', string> = {
  large: 'w-full h-full min-h-[120px] rounded-3xl border-4 focus-visible:outline-amber-300 flex flex-col items-center justify-center gap-2 p-4 text-center',
  medium: 'w-full h-full min-h-[96px] rounded-3xl border-4 focus-visible:outline-amber-300 flex flex-col items-center justify-center gap-1 p-4 text-center',
};

const ConfirmationDialog = forwardRef<HTMLDivElement, ConfirmationDialogProps>(
  (
    {
      title,
      subtitle,
      buttons,
      headerNote = 'స్క్రీన్ మీద పెద్ద బటన్ నొక్కండి · Tap a big button',
      className = '',
    },
    ref,
  ) => {
    return (
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmation-title"
        className={`fixed inset-0 z-50 bg-slate-950 text-white flex flex-col p-4 sm:p-6 gap-4 ${className}`}
      >
        <div className="text-center space-y-1.5 pt-1" aria-live="polite">
          <p className="text-base sm:text-lg font-semibold text-amber-300">
            {headerNote}
          </p>
          <h2 id="confirmation-title" className="text-2xl sm:text-4xl font-bold leading-snug">
            {title}
          </h2>
          <p className="text-lg sm:text-xl font-semibold text-blue-200">
            {subtitle}
          </p>
        </div>

        <div className="flex-1 grid gap-4 min-h-0" style={{ gridTemplateRows: `repeat(${buttons.length}, 1fr)` }}>
          {buttons.map((button, idx) => {
            const sharedClass = `cursor-pointer active:scale-[0.99] transition-transform ${VARIANT_STYLES[button.variant]} ${SIZE_STYLES[button.size ?? 'large']}`;
            const content = (
              <>
                <span className={button.size === 'medium' ? 'w-8 h-8' : 'w-14 h-14 sm:w-16 sm:h-16'} aria-hidden="true">
                  {button.icon}
                </span>
                <span className={`font-bold ${button.size === 'medium' ? 'text-2xl sm:text-3xl' : 'text-4xl sm:text-5xl'}`}>
                  {button.label}
                </span>
              </>
            );

            if (button.href) {
              return (
                <a
                  key={idx}
                  href={button.href}
                  onClick={() => window.setTimeout(() => button.onClick(), 80)}
                  aria-label={button.ariaLabel}
                  className={sharedClass}
                >
                  {content}
                </a>
              );
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={button.onClick}
                aria-label={button.ariaLabel}
                className={sharedClass}
              >
                {content}
              </button>
            );
          })}
        </div>
      </div>
    );
  },
);

ConfirmationDialog.displayName = 'ConfirmationDialog';

export { ConfirmationDialog };