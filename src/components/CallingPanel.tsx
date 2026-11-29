import { useMemo, useState } from 'react';
import {
  Check,
  Mic,
  Phone,
  PhoneCall,
  PhoneOff,
  Search,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { CallFlowState, Contact, PhoneNumberOption } from '../types/bujji';
import { filterContactsForSearch, sanitizeTelHref } from '../utils/contactMatcher';
import { getContactOrigin, getOriginBadgeLabel } from '../utils/contactStorage';

interface CallingPanelProps {
  contacts: Contact[];
  callState: CallFlowState;
  isListeningForAnswer: boolean;
  onSelectContact: (contact: Contact) => void;
  onSelectPhone: (contact: Contact, phone: PhoneNumberOption) => void;
  onConfirmCall: () => void;
  onCancelCall: () => void;
  onResetCallFlow: () => void;
  onOpenContactEditor: () => void;
}

export function CallingPanel({
  contacts,
  callState,
  isListeningForAnswer,
  onSelectContact,
  onSelectPhone,
  onConfirmCall,
  onCancelCall,
  onResetCallFlow,
  onOpenContactEditor,
}: CallingPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredContacts = useMemo(
    () => filterContactsForSearch(searchQuery, contacts),
    [searchQuery, contacts],
  );

  return (
    <section
      aria-label="Calling Contacts"
      className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 flex flex-col gap-5"
    >
      <div className="border-b border-slate-100 pb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-950">
            ఫోన్ చేయండి · Call a Contact
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            నమూనా &amp; స్థానిక కాంటాక్టులు · Demo &amp; locally saved contacts
          </p>
        </div>

        <button
          type="button"
          data-skip-first-tap="true"
          onClick={onOpenContactEditor}
          aria-label="కొత్త కాంటాక్ట్ జతచేయండి లేదా మార్చండి (Add or edit contacts)"
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-300 bg-blue-50 text-blue-900 text-sm font-bold inline-flex items-center gap-1.5 hover:bg-blue-100 cursor-pointer whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>జతచేయి / మార్చు · Add / Edit</span>
        </button>
      </div>

      {/* Listening for Contact Name */}
      {callState.status === 'awaiting_contact_name' && (
        <div
          aria-live="polite"
          className="rounded-2xl border-2 border-blue-600 bg-blue-50 p-5 space-y-3"
        >
          <p className="text-xl sm:text-2xl font-bold text-slate-950">
            ఎవరికి ఫోన్ చేయాలి?
          </p>
          <p className="text-sm text-slate-700">
            Who would you like to call? Say a name (e.g., “అమ్మ”, “రవి”, “Nanna”) or tap a contact below.
          </p>
          {isListeningForAnswer && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl bg-blue-900 text-white px-4 py-3 flex items-center gap-2.5"
            >
              <Mic className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-base font-bold">
                పేరు చెప్పండి... వింటున్నాను (Listening for name)
              </span>
            </div>
          )}
        </div>
      )}

      {/* Confirmation State: Single Contact */}
      {callState.status === 'confirm_single' &&
        callState.selectedContact &&
        callState.selectedPhone && (
          <div
            aria-live="polite"
            className="rounded-2xl border-2 border-blue-600 bg-blue-50 p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <UserCheck className="w-7 h-7 text-blue-800 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-xl sm:text-2xl font-bold text-slate-950 leading-snug">
                  {callState.selectedContact.relationshipTe
                    ? `${callState.selectedContact.relationshipTe}, ${callState.selectedContact.teluguName} గారికి ఫోన్ చేయాలా?`
                    : `${callState.selectedContact.teluguName} గారికి ఫోన్ చేయాలా?`}
                </p>
                <p className="text-base text-slate-700">
                  {callState.selectedContact.relationshipEn
                    ? `${callState.selectedContact.relationshipEn}, `
                    : ''}
                  {callState.selectedContact.name} — {callState.selectedPhone.labelEn}
                </p>
                <p className="text-lg font-bold text-blue-950 tabular-nums">
                  {callState.selectedPhone.number}
                </p>
              </div>
            </div>

            {isListeningForAnswer && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl bg-blue-900 text-white px-4 py-3 flex items-center gap-2.5"
              >
                <Mic className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-base font-bold">
                  {(callState.retryCount ?? 0) > 0
                    ? 'అవునా, వద్దా? వింటున్నాను...'
                    : 'అవును లేదా వద్దు అని చెప్పండి... (Listening)'}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={sanitizeTelHref(callState.selectedPhone.number)}
                onClick={() => window.setTimeout(() => onConfirmCall(), 80)}
                aria-label={`అవును, ${callState.selectedContact.teluguName} గారికి ఫోన్ చేయండి (Yes, call ${callState.selectedContact.name})`}
                className="min-h-[60px] px-5 py-3 rounded-xl bg-emerald-700 text-white text-xl font-bold inline-flex items-center justify-center gap-2 hover:bg-emerald-800 active:scale-[0.98] transition-transform"
              >
                <Check className="w-6 h-6" aria-hidden="true" />
                <span>అవును · Yes, Call</span>
              </a>

              <button
                type="button"
                onClick={onCancelCall}
                aria-label="వద్దు, ఫోన్ చేయొద్దు (No, cancel call)"
                className="min-h-[60px] px-5 py-3 rounded-xl bg-red-700 text-white text-xl font-bold inline-flex items-center justify-center gap-2 hover:bg-red-800 active:scale-[0.98] transition-transform cursor-pointer"
              >
                <X className="w-6 h-6" aria-hidden="true" />
                <span>వద్దు · Cancel</span>
              </button>
            </div>
          </div>
        )}

      {/* Duplicate Contact Disambiguation */}
      {callState.status === 'disambiguate_contact' && callState.duplicateMatches && (
        <div
          aria-live="polite"
          className="rounded-2xl border-2 border-amber-500 bg-amber-50 p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <Users className="w-7 h-7 text-amber-900 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xl font-bold text-slate-950">
                మొదటిది లేదా రెండోది? ఎవరికి ఫోన్ చేయాలి?
              </p>
              <p className="text-sm text-slate-700 mt-0.5">
                Multiple contacts matched “{callState.query}”. Say “మొదటిది” (First) or “రెండోది” (Second), or tap below:
              </p>
            </div>
          </div>

          {isListeningForAnswer && (
            <div className="rounded-xl bg-amber-900 text-white px-4 py-3 flex items-center gap-2.5">
              <Mic className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-base font-bold">
                మొదటిది లేదా రెండోది? వింటున్నాను...
              </span>
            </div>
          )}

          <div className="space-y-2.5">
            {callState.duplicateMatches.map((match, idx) => (
              <button
                key={match.id}
                type="button"
                onClick={() => onSelectContact(match)}
                className="w-full min-h-[64px] p-4 rounded-xl border border-amber-300 bg-white text-left flex items-center justify-between gap-3 hover:border-blue-600 cursor-pointer"
              >
                <div>
                  <p className="text-lg font-bold text-slate-950">
                    {idx === 0 ? '1. మొదటిది · ' : idx === 1 ? '2. రెండోది · ' : `${idx + 1}. `}
                    {match.teluguName} ({match.name})
                  </p>
                  <p className="text-sm text-slate-600">
                    {match.relationshipTe} · {match.relationshipEn}
                  </p>
                </div>
                <Phone className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onCancelCall}
            aria-label="వద్దు, ఫోన్ రద్దు చేయండి (Cancel call selection)"
            className="min-h-[48px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-base font-semibold hover:bg-slate-100 cursor-pointer"
          >
            వద్దు · Cancel
          </button>
        </div>
      )}

      {/* Multiple Phone Numbers Selection */}
      {callState.status === 'choose_number' && callState.selectedContact && (
        <div
          aria-live="polite"
          className="rounded-2xl border-2 border-blue-600 bg-blue-50 p-5 space-y-4"
        >
          <div>
            <p className="text-xl font-bold text-slate-950">
              {callState.selectedContact.teluguName} గారి ఏ నంబర్? మొదటిది లేదా రెండోది?
            </p>
            <p className="text-sm text-slate-700 mt-1">
              {callState.selectedContact.name} has multiple numbers. Say “మొదటిది” (First) or “రెండోది” (Second), or tap below:
            </p>
          </div>

          {isListeningForAnswer && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl bg-blue-900 text-white px-4 py-3 flex items-center gap-2.5"
            >
              <Mic className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-base font-bold">
                మొదటిది లేదా రెండోది? వింటున్నాను...
              </span>
            </div>
          )}

          <div className="space-y-2.5">
            {callState.selectedContact.phones.map((phone, idx) => (
              <button
                key={phone.id}
                type="button"
                onClick={() => onSelectPhone(callState.selectedContact!, phone)}
                aria-label={`${idx + 1}. ${phone.labelTe} (${phone.labelEn}), ${phone.number}`}
                className="w-full min-h-[64px] p-4 rounded-xl border border-blue-300 bg-white text-left flex items-center justify-between gap-3 hover:border-blue-700 cursor-pointer"
              >
                <div>
                  <p className="text-base font-bold text-slate-950">
                    {idx === 0 ? '1. మొదటిది · ' : idx === 1 ? '2. రెండోది · ' : `${idx + 1}. `}
                    {phone.labelTe} ({phone.labelEn})
                  </p>
                  <p className="text-lg font-semibold text-blue-900 tabular-nums">
                    {phone.number}
                  </p>
                </div>
                <Phone className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onCancelCall}
            aria-label="వద్దు, ఫోన్ రద్దు చేయండి (Cancel phone selection)"
            className="min-h-[48px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-base font-semibold hover:bg-slate-100 cursor-pointer"
          >
            వద్దు · Cancel
          </button>
        </div>
      )}

      {/* Confirmed & Ready to Dial via tel: */}
      {callState.status === 'ready_to_dial' &&
        callState.selectedContact &&
        callState.selectedPhone && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-5 space-y-4"
          >
            <div className="space-y-1">
              <p className="text-xl font-bold text-emerald-950">
                సరే, ఫోన్ చేస్తున్నాను · {callState.selectedContact.teluguName}
              </p>
              <p className="text-base text-emerald-900">
                Calling {callState.selectedContact.name} ({callState.selectedPhone.labelEn})
              </p>
              <p className="text-2xl font-bold text-slate-950 tabular-nums pt-1">
                {callState.selectedPhone.number}
              </p>
              {callState.fallbackReason === 'tel_blocked' && (
                <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950">
                  {typeof navigator !== 'undefined' &&
                  /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ? (
                    <>
                      <p className="text-base sm:text-lg font-bold">
                        ఫోన్ డయలర్ తెరవడానికి కింద ఉన్న ఆకుపచ్చ బటన్ నొక్కండి
                      </p>
                      <p className="text-xs sm:text-sm text-amber-900">
                        Browser blocked automatic dialing from voice. Tap Open Dialer below to place the call.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-base sm:text-lg font-bold">
                        ఈ పరికరంలో ఫోన్ లేదు, ఫోన్లో ప్రయత్నించండి
                      </p>
                      <p className="text-xs sm:text-sm text-amber-900">
                        No phone dialer app opened on this device. Please try on a mobile phone.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={sanitizeTelHref(callState.selectedPhone.number)}
                aria-label={`${callState.selectedContact.teluguName} కోసం ఫోన్ డయలర్ తెరవండి (Open phone dialer for ${callState.selectedContact.name})`}
                className="min-h-[56px] px-6 py-3 rounded-xl bg-emerald-700 text-white text-lg font-bold inline-flex items-center justify-center gap-2.5 hover:bg-emerald-800"
              >
                <PhoneCall className="w-6 h-6" aria-hidden="true" />
                <span>ఫోన్ డయలర్ తెరవండి · Open Dialer</span>
              </a>

              <button
                type="button"
                onClick={onResetCallFlow}
                aria-label="పూర్తయింది, వేరే కాంటాక్ట్ ఎంచుకోండి (Done, return to contact list)"
                className="min-h-[56px] px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 text-base font-semibold hover:bg-slate-100 cursor-pointer"
              >
                వేరే కాంటాక్ట్ · Done
              </button>
            </div>
          </div>
        )}

      {/* Missing Phone / Unknown Contact / Cancelled Notice */}
      {(callState.status === 'missing_phone' ||
        callState.status === 'unknown_contact' ||
        callState.status === 'cancelled') && (
        <div className="rounded-2xl border border-slate-300 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <PhoneOff className="w-6 h-6 text-slate-700 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-base font-bold text-slate-950">
                {callState.status === 'cancelled'
                  ? 'సరే, ఫోన్ చేయలేదు · Call Cancelled'
                  : callState.status === 'missing_phone'
                    ? 'ఈ కాంటాక్ట్‌కు ఫోన్ నంబర్ లేదు · No Phone Number'
                    : 'కాంటాక్ట్ దొరకలేదు · Contact Not Found'}
              </p>
              <p className="text-sm text-slate-600">
                కింద ఉన్న కాంటాక్టులలో ఒకరిని ఎంచుకోండి.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onResetCallFlow}
            aria-label="సమాచారం క్లియర్ చేయండి (Clear notice)"
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            సరే · Clear
          </button>
        </div>
      )}

      {/* Search Contacts */}
      <div className="relative">
        <Search
          className="w-5 h-5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="పేరు లేదా బంధుత్వం వెతకండి (ఉదా: అమ్మ, Nanna, Doctor)"
          aria-label="నమూనా కాంటాక్టులు వెతకండి (Search demo contacts)"
          className="w-full min-h-[48px] pl-11 pr-4 py-2 rounded-xl border border-slate-300 bg-white text-base text-slate-950 placeholder:text-slate-400"
        />
      </div>

      {/* Contact List */}
      <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
        {filteredContacts.length === 0 ? (
          <div className="p-6 text-center space-y-1 bg-slate-50">
            <p className="text-base font-bold text-slate-900">
              ఆ పేరుతో కాంటాక్ట్ దొరకలేదు
            </p>
            <p className="text-sm text-slate-600">
              No demonstration contacts match “{searchQuery}”.
            </p>
          </div>
        ) : (
          filteredContacts.map((contact) => {
            const hasPhone = contact.phones.length > 0;
            const phoneSummary =
              contact.phones.length === 0
                ? 'నంబర్ లేదు · No number'
                : contact.phones.length === 1
                  ? contact.phones[0].number
                  : `${contact.phones.length} నంబర్లు · ${contact.phones.length} numbers`;

            const origin = getContactOrigin(contact);
            const originBadge = getOriginBadgeLabel(origin);

            return (
              <button
                key={contact.id}
                type="button"
                onClick={() => onSelectContact(contact)}
                aria-label={`${contact.relationshipTe} ${contact.teluguName}, ${contact.name}, ${phoneSummary} కు ఫోన్ చేయడానికి ఎంచుకోండి`}
                className="w-full min-h-[64px] px-4 py-3.5 bg-white hover:bg-blue-50/60 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-lg font-bold text-slate-950 truncate">
                      {contact.relationshipTe
                        ? `${contact.relationshipTe} · ${contact.teluguName}`
                        : contact.teluguName}
                    </p>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-600 shrink-0">
                      {originBadge.en}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 truncate">
                    <span>{contact.relationshipEn}</span>
                    {contact.relationshipEn && <span aria-hidden="true"> · </span>}
                    <span>{contact.name}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{phoneSummary}</span>
                  </p>
                </div>

                <span
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 shrink-0 ${
                    hasPhone
                      ? 'bg-blue-50 text-blue-800 border border-blue-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>ఫోన్</span>
                </span>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
