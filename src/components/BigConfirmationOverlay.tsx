import { PhoneCall, PhoneOff, X } from 'lucide-react';
import type { CallFlowState, Contact, PhoneNumberOption } from '../types/bujji';
import { sanitizeTelHref } from '../utils/contactMatcher';

interface BigConfirmationOverlayProps {
  callState: CallFlowState;
  onConfirmCallViaOverlay: () => void;
  onSelectContact: (contact: Contact) => void;
  onSelectPhone: (contact: Contact, phone: PhoneNumberOption) => void;
  onCancel: () => void;
}

export function BigConfirmationOverlay({
  callState,
  onConfirmCallViaOverlay,
  onSelectContact,
  onSelectPhone,
  onCancel,
}: BigConfirmationOverlayProps) {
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
        role="dialog"
        aria-modal="true"
        aria-labelledby="big-confirm-title"
        className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col p-4 sm:p-6 gap-4"
      >
        <div className="text-center space-y-1.5 pt-1">
          <p className="text-base sm:text-lg font-semibold text-amber-300">
            స్క్రీన్ మీద పెద్ద బటన్ నొక్కండి · Tap a big button
          </p>
          <h2
            id="big-confirm-title"
            className="text-2xl sm:text-4xl font-bold leading-snug"
          >
            {contact.relationshipTe}, {contact.teluguName} గారికి ఫోన్ చేయాలా?
          </h2>
          <p className="text-lg sm:text-xl text-blue-200 font-semibold tabular-nums">
            {contact.name} · {phone.number}
          </p>
        </div>

        <div className="flex-1 grid grid-rows-2 gap-4 min-h-0">
          <a
            href={sanitizeTelHref(phone.number)}
            onClick={onConfirmCallViaOverlay}
            className="w-full h-full min-h-[120px] rounded-3xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] transition-transform text-white border-4 border-emerald-300 flex flex-col items-center justify-center gap-2 p-4 text-center"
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
            className="w-full h-full min-h-[120px] rounded-3xl bg-red-600 hover:bg-red-500 active:scale-[0.99] transition-transform text-white border-4 border-red-300 flex flex-col items-center justify-center gap-2 p-4 text-center cursor-pointer"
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
        role="dialog"
        aria-modal="true"
        aria-labelledby="big-choice-contact-title"
        className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col p-4 sm:p-6 gap-4"
      >
        <div className="text-center space-y-1.5 pt-1">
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
            className="w-full h-full min-h-[96px] rounded-3xl bg-blue-700 hover:bg-blue-600 text-white border-4 border-blue-300 flex flex-col items-center justify-center gap-1 p-4 text-center cursor-pointer"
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
            className="w-full h-full min-h-[96px] rounded-3xl bg-blue-700 hover:bg-blue-600 text-white border-4 border-blue-300 flex flex-col items-center justify-center gap-1 p-4 text-center cursor-pointer"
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
            className="w-full h-full min-h-[96px] rounded-3xl bg-red-600 hover:bg-red-500 text-white border-4 border-red-300 flex flex-col items-center justify-center gap-1 p-4 text-center cursor-pointer"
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
        role="dialog"
        aria-modal="true"
        aria-labelledby="big-choice-phone-title"
        className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col p-4 sm:p-6 gap-4"
      >
        <div className="text-center space-y-1.5 pt-1">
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
            className="w-full h-full min-h-[96px] rounded-3xl bg-blue-700 hover:bg-blue-600 text-white border-4 border-blue-300 flex flex-col items-center justify-center gap-1 p-4 text-center cursor-pointer"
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
            className="w-full h-full min-h-[96px] rounded-3xl bg-blue-700 hover:bg-blue-600 text-white border-4 border-blue-300 flex flex-col items-center justify-center gap-1 p-4 text-center cursor-pointer"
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
            className="w-full h-full min-h-[96px] rounded-3xl bg-red-600 hover:bg-red-500 text-white border-4 border-red-300 flex flex-col items-center justify-center gap-1 p-4 text-center cursor-pointer"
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
