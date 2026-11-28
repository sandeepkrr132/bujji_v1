import { useEffect, useRef } from 'react';
import { ChevronRight, PhoneCall, PhoneOff, X } from 'lucide-react';
import type {
  CallFlowState,
  Contact,
  MessagePromptState,
  PhoneNumberOption,
} from '../types/bujji';
import { sanitizeTelHref } from '../utils/contactMatcher';

interface BigConfirmationOverlayProps {
  callState: CallFlowState;
  messagePrompt: MessagePromptState;
  onConfirmCallViaOverlay: () => void;
  onSelectContact: (contact: Contact) => void;
  onSelectPhone: (contact: Contact, phone: PhoneNumberOption) => void;
  onConfirmNextMessage: () => void;
  onCancelNextMessage: () => void;
  onCancel: () => void;
}

export function BigConfirmationOverlay({
  callState,
  messagePrompt,
  onConfirmCallViaOverlay,
  onSelectContact,
  onSelectPhone,
  onConfirmNextMessage,
  onCancelNextMessage,
  onCancel,
}: BigConfirmationOverlayProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const isOpen =
    messagePrompt.requiresBigButtonFallback || Boolean(callState.requiresBigButtonFallback);

  useEffect(() => {
    if (isOpen) {
      dialogRef.current?.focus();
    }
  }, [isOpen]);

  if (messagePrompt.requiresBigButtonFallback) {
    return (
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="big-next-message-title"
        className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col p-4 sm:p-6 gap-4"
      >
        <div className="text-center space-y-1.5 pt-1" aria-live="polite">
          <p className="text-base sm:text-lg font-semibold text-amber-300">
            స్క్రీన్ మీద పెద్ద బటన్ నొక్కండి · Tap a big button
          </p>
          <h2
            id="big-next-message-title"
            className="text-2xl sm:text-4xl font-bold leading-snug"
          >
            తర్వాతది చదవనా?
          </h2>
          <p className="text-lg text-emerald-200 font-semibold">
            Read the next message?
          </p>
        </div>

        <div className="flex-1 grid grid-rows-2 gap-4 min-h-0">
          <button
            type="button"
            onClick={onConfirmNextMessage}
            aria-label="అవును, తర్వాత మెసేజ్ చదవండి (Yes, read next message)"
            className="w-full h-full min-h-[120px] rounded-3xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] transition-transform text-white border-4 border-emerald-300 focus-visible:outline-amber-300 flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer"
          >
            <ChevronRight className="w-14 h-14 sm:w-16 sm:h-16" aria-hidden="true" />
            <span className="text-4xl sm:text-5xl font-bold">అవును</span>
            <span className="text-lg sm:text-xl font-semibold text-emerald-50">
              తర్వాతది చదువు · Yes, Read Next
            </span>
          </button>

          <button
            type="button"
            onClick={onCancelNextMessage}
            aria-label="వద్దు, చదవడం ఆపండి (No, stop reading)"
            className="w-full h-full min-h-[120px] rounded-3xl bg-red-600 hover:bg-red-500 active:scale-[0.99] transition-transform text-white border-4 border-red-300 focus-visible:outline-amber-300 flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer"
          >
            <X className="w-14 h-14 sm:w-16 sm:h-16" aria-hidden="true" />
            <span className="text-4xl sm:text-5xl font-bold">వద్దు</span>
            <span className="text-lg sm:text-xl font-semibold text-red-50">
              ఆపండి · No, Stop Reading
            </span>
          </button>
        </div>
      </div>
    );
  }

  if (!callState.requiresBigButtonFallback) return null;

  if (
    (callState.status === 'confirm_single' || callState.status === 'ready_to_dial') &&
    callState.selectedContact &&
    callState.selectedPhone
  ) {
    const contact = callState.selectedContact;
    const phone = callState.selectedPhone;

    return (
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="big-confirm-title"
        className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col p-4 sm:p-6 gap-4"
      >
        <div className="text-center space-y-1.5 pt-1" aria-live="polite">
          <p className="text-base sm:text-lg font-semibold text-amber-300">
            స్క్రీన్ మీద పెద్ద బటన్ నొక్కండి · Tap a big button
          </p>
          <h2
            id="big-confirm-title"
            className="text-2xl sm:text-4xl font-bold leading-snug"
          >
            {contact.relationshipTe
              ? `${contact.relationshipTe}, ${contact.teluguName} గారికి ఫోన్ చేయాలా?`
              : `${contact.teluguName} గారికి ఫోన్ చేయాలా?`}
          </h2>
          <p className="text-lg sm:text-xl text-blue-200 font-semibold tabular-nums">
            {contact.name} · {phone.number}
          </p>
        </div>

        <div className="flex-1 grid grid-rows-2 gap-4 min-h-0">
          <a
            href={sanitizeTelHref(phone.number)}
            onClick={onConfirmCallViaOverlay}
            aria-label={`అవును, ${contact.teluguName} గారికి ఫోన్ చేయండి (Yes, call ${contact.name} at ${phone.number})`}
            className="w-full h-full min-h-[120px] rounded-3xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] transition-transform text-white border-4 border-emerald-300 focus-visible:outline-amber-300 flex flex-col items-center justify-center gap-2 p-4 text-center"
          >
            <PhoneCall className="w-14 h-14 sm:w-16 sm:h-16" aria-hidden="true" />
            <span className="text-4xl sm:text-5xl font-bold">అవును</span>
            <span className="text-lg sm:text-xl font-semibold text-emerald-50">
              ఫోన్ చేయండి · Yes, Call Now
            </span>
          </a>

          <button
            type="button"
            onClick={onCancel}
            aria-label="వద్దు, ఫోన్ చేయొద్దు (No, cancel call)"
            className="w-full h-full min-h-[120px] rounded-3xl bg-red-600 hover:bg-red-500 active:scale-[0.99] transition-transform text-white border-4 border-red-300 focus-visible:outline-amber-300 flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer"
          >
            <X className="w-14 h-14 sm:w-16 sm:h-16" aria-hidden="true" />
            <span className="text-4xl sm:text-5xl font-bold">వద్దు</span>
            <span className="text-lg sm:text-xl font-semibold text-red-50">
              ఫోన్ చేయొద్దు · No, Cancel
            </span>
          </button>
        </div>
      </div>
    );
  }

  if (
    callState.status === 'disambiguate_contact' &&
    callState.duplicateMatches &&
    callState.duplicateMatches.length >= 2
  ) {
    const first = callState.duplicateMatches[0];
    const second = callState.duplicateMatches[1];

    return (
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="big-choice-contact-title"
        className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col p-4 sm:p-6 gap-4"
      >
        <div className="text-center space-y-1.5 pt-1" aria-live="polite">
          <p className="text-base sm:text-lg font-semibold text-amber-300">
            స్క్రీన్ మీద పెద్ద బటన్ నొక్కండి · Tap a big button
          </p>
          <h2
            id="big-choice-contact-title"
            className="text-2xl sm:text-3xl font-bold leading-snug"
          >
            మొదటిది లేదా రెండోది? ఎవరికి ఫోన్ చేయాలి?
          </h2>
        </div>

        <div className="flex-1 grid grid-rows-3 gap-4 min-h-0">
          <button
            type="button"
            onClick={() => onSelectContact(first)}
            aria-label={`1. మొదటిది, ${first.teluguName} (${first.name}) ఎంచుకోండి`}
            className="w-full h-full min-h-[96px] rounded-3xl bg-blue-700 hover:bg-blue-600 text-white border-4 border-blue-300 focus-visible:outline-amber-300 flex flex-col items-center justify-center gap-1 p-4 text-center cursor-pointer"
          >
            <span className="text-2xl sm:text-3xl font-bold">
              1. మొదటిది · {first.teluguName}
            </span>
            <span className="text-base sm:text-lg text-blue-100">
              {first.name} · {first.relationshipTe}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectContact(second)}
            aria-label={`2. రెండోది, ${second.teluguName} (${second.name}) ఎంచుకోండి`}
            className="w-full h-full min-h-[96px] rounded-3xl bg-blue-700 hover:bg-blue-600 text-white border-4 border-blue-300 focus-visible:outline-amber-300 flex flex-col items-center justify-center gap-1 p-4 text-center cursor-pointer"
          >
            <span className="text-2xl sm:text-3xl font-bold">
              2. రెండోది · {second.teluguName}
            </span>
            <span className="text-base sm:text-lg text-blue-100">
              {second.name} · {second.relationshipTe}
            </span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            aria-label="వద్దు, ఫోన్ రద్దు చేయండి (Cancel call)"
            className="w-full h-full min-h-[96px] rounded-3xl bg-red-600 hover:bg-red-500 text-white border-4 border-red-300 focus-visible:outline-amber-300 flex flex-col items-center justify-center gap-1 p-4 text-center cursor-pointer"
          >
            <PhoneOff className="w-8 h-8" aria-hidden="true" />
            <span className="text-3xl font-bold">వద్దు · Cancel</span>
          </button>
        </div>
      </div>
    );
  }

  if (
    callState.status === 'choose_number' &&
    callState.selectedContact &&
    callState.selectedContact.phones.length >= 2
  ) {
    const contact = callState.selectedContact;
    const firstPhone = contact.phones[0];
    const secondPhone = contact.phones[1];

    return (
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="big-choice-phone-title"
        className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col p-4 sm:p-6 gap-4"
      >
        <div className="text-center space-y-1.5 pt-1" aria-live="polite">
          <p className="text-base sm:text-lg font-semibold text-amber-300">
            స్క్రీన్ మీద పెద్ద బటన్ నొక్కండి · Tap a big button
          </p>
          <h2
            id="big-choice-phone-title"
            className="text-2xl sm:text-3xl font-bold leading-snug"
          >
            {contact.teluguName} గారి ఏ నంబర్? మొదటిది లేదా రెండోది?
          </h2>
        </div>

        <div className="flex-1 grid grid-rows-3 gap-4 min-h-0">
          <button
            type="button"
            onClick={() => onSelectPhone(contact, firstPhone)}
            aria-label={`1. మొదటిది, ${firstPhone.labelTe} (${firstPhone.labelEn}), ${firstPhone.number}`}
            className="w-full h-full min-h-[96px] rounded-3xl bg-blue-700 hover:bg-blue-600 text-white border-4 border-blue-300 focus-visible:outline-amber-300 flex flex-col items-center justify-center gap-1 p-4 text-center cursor-pointer"
          >
            <span className="text-2xl sm:text-3xl font-bold">
              1. మొదటిది · {firstPhone.labelTe}
            </span>
            <span className="text-lg sm:text-xl text-blue-100 tabular-nums">
              {firstPhone.labelEn} · {firstPhone.number}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectPhone(contact, secondPhone)}
            aria-label={`2. రెండోది, ${secondPhone.labelTe} (${secondPhone.labelEn}), ${secondPhone.number}`}
            className="w-full h-full min-h-[96px] rounded-3xl bg-blue-700 hover:bg-blue-600 text-white border-4 border-blue-300 focus-visible:outline-amber-300 flex flex-col items-center justify-center gap-1 p-4 text-center cursor-pointer"
          >
            <span className="text-2xl sm:text-3xl font-bold">
              2. రెండోది · {secondPhone.labelTe}
            </span>
            <span className="text-lg sm:text-xl text-blue-100 tabular-nums">
              {secondPhone.labelEn} · {secondPhone.number}
            </span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            aria-label="వద్దు, ఫోన్ రద్దు చేయండి (Cancel phone selection)"
            className="w-full h-full min-h-[96px] rounded-3xl bg-red-600 hover:bg-red-500 text-white border-4 border-red-300 focus-visible:outline-amber-300 flex flex-col items-center justify-center gap-1 p-4 text-center cursor-pointer"
          >
            <PhoneOff className="w-8 h-8" aria-hidden="true" />
            <span className="text-3xl font-bold">వద్దు · Cancel</span>
          </button>
        </div>
      </div>
    );
  }

  return null;
}
