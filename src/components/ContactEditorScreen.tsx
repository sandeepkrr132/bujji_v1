import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Edit3,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { Contact, ContactOrigin, PhoneNumberOption, PhoneType } from '../types/bujji';
import {
  getContactOrigin,
  getOriginBadgeLabel,
  isContactPickerSupported,
  pickContactsFromDevice,
  validatePhoneNumber,
  type ImportedPhoneContactDraft,
} from '../utils/contactStorage';

interface ContactEditorScreenProps {
  contacts: Contact[];
  onSaveContact: (contact: Contact) => void;
  onDeleteContact: (contactId: string) => void;
  onResetToDemo: () => void;
  onDeleteAllMyContacts: () => void;
  onBack: () => void;
}

interface EditorPhoneDraft {
  id: string;
  type: PhoneType;
  number: string;
}

interface ContactFormDraft {
  editingId: string | null;
  origin: ContactOrigin;
  name: string;
  teluguName: string;
  relationshipEn: string;
  relationshipTe: string;
  aliasesInput: string;
  phones: EditorPhoneDraft[];
}

const RELATIONSHIP_PRESETS: Array<{ en: string; te: string }> = [
  { en: 'Amma', te: 'అమ్మ' },
  { en: 'Nanna', te: 'నాన్న' },
  { en: 'Wife', te: 'భార్య' },
  { en: 'Husband', te: 'భర్త' },
  { en: 'Brother', te: 'అన్న' },
  { en: 'Sister', te: 'అక్క' },
  { en: 'Son', te: 'కొడుకు' },
  { en: 'Daughter', te: 'కూతురు' },
  { en: 'Doctor', te: 'డాక్టర్' },
];

const PHONE_TYPE_LABELS: Record<PhoneType, { te: string; en: string }> = {
  mobile: { te: 'మొబైల్', en: 'Mobile' },
  home: { te: 'ఇంటి నంబర్', en: 'Home' },
  work: { te: 'ఆఫీస్', en: 'Work' },
};

function createEmptyDraft(origin: ContactOrigin = 'custom'): ContactFormDraft {
  return {
    editingId: null,
    origin,
    name: '',
    teluguName: '',
    relationshipEn: '',
    relationshipTe: '',
    aliasesInput: '',
    phones: [
      {
        id: `phone-${Date.now()}-0`,
        type: 'mobile',
        number: '',
      },
    ],
  };
}

function createDraftFromImported(imported: ImportedPhoneContactDraft): ContactFormDraft {
  return {
    editingId: null,
    origin: 'phone',
    name: imported.name,
    teluguName: imported.teluguName,
    relationshipEn: '',
    relationshipTe: '',
    aliasesInput: imported.name.toLowerCase(),
    phones: imported.phones.map((p, idx) => ({
      id: p.id || `phone-import-${Date.now()}-${idx}`,
      type: p.type,
      number: p.number,
    })),
  };
}

function createDraftFromContact(contact: Contact): ContactFormDraft {
  const existingOrigin = getContactOrigin(contact);
  return {
    editingId: contact.id,
    origin: existingOrigin === 'demo' ? 'custom' : existingOrigin,
    name: contact.name,
    teluguName: contact.teluguName,
    relationshipEn: contact.relationshipEn,
    relationshipTe: contact.relationshipTe,
    aliasesInput: contact.aliases.join(', '),
    phones:
      contact.phones.length > 0
        ? contact.phones.map((p) => ({
            id: p.id,
            type: p.type,
            number: p.number,
          }))
        : [
            {
              id: `phone-${Date.now()}-0`,
              type: 'mobile',
              number: '',
            },
          ],
  };
}

function originBadgeClass(origin: ContactOrigin): string {
  switch (origin) {
    case 'demo':
      return 'bg-slate-100 text-slate-700 border-slate-300';
    case 'phone':
      return 'bg-emerald-50 text-emerald-900 border-emerald-300';
    case 'custom':
    default:
      return 'bg-blue-50 text-blue-900 border-blue-300';
  }
}

export function ContactEditorScreen({
  contacts,
  onSaveContact,
  onDeleteContact,
  onResetToDemo,
  onDeleteAllMyContacts,
  onBack,
}: ContactEditorScreenProps) {
  const [formDraft, setFormDraft] = useState<ContactFormDraft | null>(null);
  const [importQueue, setImportQueue] = useState<ImportedPhoneContactDraft[]>([]);
  const [formErrorTe, setFormErrorTe] = useState<string | null>(null);
  const [formErrorEn, setFormErrorEn] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ te: string; en: string } | null>(
    null,
  );
  const [pendingAction, setPendingAction] = useState<
    | { type: 'reset_demo' }
    | { type: 'delete_mine' }
    | { type: 'delete_one'; contact: Contact }
    | null
  >(null);

  const pickerSupported = isContactPickerSupported();
  const myContactsCount = contacts.filter((c) => getContactOrigin(c) !== 'demo').length;

  const openAddForm = () => {
    setFormErrorTe(null);
    setFormErrorEn(null);
    setPendingAction(null);
    setImportQueue([]);
    setFormDraft(createEmptyDraft('custom'));
  };

  const openEditForm = (contact: Contact) => {
    setFormErrorTe(null);
    setFormErrorEn(null);
    setPendingAction(null);
    setImportQueue([]);
    setFormDraft(createDraftFromContact(contact));
  };

  const advanceImportQueue = (queue: ImportedPhoneContactDraft[]) => {
    if (queue.length === 0) {
      setFormDraft(null);
      return;
    }
    const [next, ...rest] = queue;
    setImportQueue(rest);
    setFormErrorTe(null);
    setFormErrorEn(null);
    setFormDraft(createDraftFromImported(next));
  };

  const handleImportFromPhone = async () => {
    setStatusMessage(null);
    setFormErrorTe(null);
    setFormErrorEn(null);
    try {
      const picked = await pickContactsFromDevice();
      if (picked.length === 0) {
        setStatusMessage({
          te: 'ఫోన్ నుండి ఏ కాంటాక్ట్ ఎంచుకోలేదు.',
          en: 'No contacts were selected from the phone picker.',
        });
        return;
      }
      const [first, ...rest] = picked;
      setImportQueue(rest);
      setFormDraft(createDraftFromImported(first));
    } catch {
      setStatusMessage({
        te: 'ఫోన్ కాంటాక్టులు తెరవడంలో సమస్య వచ్చింది. మీరే కింద జత చేయవచ్చు.',
        en: 'Could not read from the phone contact picker. You can add the contact manually below.',
      });
    }
  };

  const handleSubmitForm = (event: FormEvent) => {
    event.preventDefault();
    if (!formDraft) return;

    const cleanName = formDraft.name.trim();
    if (!cleanName) {
      setFormErrorTe('దయచేసి కాంటాక్ట్ పేరు రాయండి.');
      setFormErrorEn('Please enter a contact name.');
      return;
    }

    if (formDraft.phones.length === 0) {
      setFormErrorTe('దయచేసి కనీసం ఒక ఫోన్ నంబర్ జత చేయండి.');
      setFormErrorEn('Please add at least one phone number.');
      return;
    }

    for (let i = 0; i < formDraft.phones.length; i += 1) {
      const validation = validatePhoneNumber(formDraft.phones[i].number);
      if (!validation.valid) {
        const prefix = formDraft.phones.length > 1 ? `నంబర్ ${i + 1}: ` : '';
        setFormErrorTe(`${prefix}${validation.errorTe ?? 'తప్పు ఫోన్ నంబర్.'}`);
        setFormErrorEn(
          `${formDraft.phones.length > 1 ? `Number ${i + 1}: ` : ''}${
            validation.errorEn ?? 'Invalid phone number.'
          }`,
        );
        return;
      }
    }

    const cleanTeluguName = formDraft.teluguName.trim() || cleanName;
    const cleanRelEn = formDraft.relationshipEn.trim() || 'Family / Contact';
    const cleanRelTe = formDraft.relationshipTe.trim() || cleanRelEn;
    const aliases = Array.from(
      new Set(
        formDraft.aliasesInput
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean),
      ),
    );

    const phones: PhoneNumberOption[] = formDraft.phones.map((ph, idx) => ({
      id: ph.id || `phone-${Date.now()}-${idx}`,
      type: ph.type,
      labelTe: PHONE_TYPE_LABELS[ph.type].te,
      labelEn: PHONE_TYPE_LABELS[ph.type].en,
      number: ph.number.trim(),
    }));

    const contactToSave: Contact = {
      id: formDraft.editingId ?? `contact-${formDraft.origin}-${Date.now()}`,
      name: cleanName,
      teluguName: cleanTeluguName,
      relationshipEn: cleanRelEn,
      relationshipTe: cleanRelTe,
      aliases,
      phones,
      isDemo: false,
      origin: formDraft.origin,
    };

    onSaveContact(contactToSave);
    setFormErrorTe(null);
    setFormErrorEn(null);
    setStatusMessage({
      te: `${cleanTeluguName} కాంటాక్ట్ సేవ్ అయింది.`,
      en: `Saved ${cleanName} locally on this device.`,
    });

    if (importQueue.length > 0) {
      advanceImportQueue(importQueue);
    } else {
      setFormDraft(null);
    }
  };

  return (
    <section
      aria-label="Edit contacts for caregiver setup"
      className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 flex flex-col gap-6"
    >
      {/* Top Bar with Back Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="ప్రధాన స్క్రీన్‌కు వెనుకకు వెళ్ళండి (Back to main screen)"
          className="min-h-[48px] px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-950 text-base font-bold inline-flex items-center gap-2 hover:bg-slate-100 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span>వెనుకకు · Back</span>
        </button>

        <div className="text-right">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-950">
            కాంటాక్టులు మార్చండి · Edit Contacts
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            కుటుంబ సభ్యుల సెటప్ · Caregiver setup ({contacts.length} contacts)
          </p>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 flex items-start gap-3">
        <ShieldCheck className="w-6 h-6 text-blue-800 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-0.5">
          <p className="text-sm sm:text-base font-bold text-blue-950">
            కాంటాక్టులు మీ ఫోన్‌లో (localStorage) మాత్రమే సేవ్ అవుతాయి — ఎక్కడికీ అప్‌లోడ్ కావు.
          </p>
          <p className="text-xs sm:text-sm text-blue-900">
            Saved locally in this browser only. Nothing is uploaded to any server.
          </p>
        </div>
      </div>

      {/* Action Buttons: Add Contact & Optional Phone Contact Picker */}
      {!formDraft && (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={openAddForm}
            className="min-h-[52px] px-5 py-3 rounded-xl bg-blue-700 text-white text-base font-bold inline-flex items-center gap-2 hover:bg-blue-800 cursor-pointer"
          >
            <UserPlus className="w-5 h-5" aria-hidden="true" />
            <span>కొత్త కాంటాక్ట్ జతచేయి · Add Contact</span>
          </button>

          {pickerSupported && (
            <button
              type="button"
              onClick={() => void handleImportFromPhone()}
              className="min-h-[52px] px-5 py-3 rounded-xl border-2 border-emerald-700 bg-emerald-50 text-emerald-950 text-base font-bold inline-flex items-center gap-2 hover:bg-emerald-100 cursor-pointer"
            >
              <Smartphone className="w-5 h-5" aria-hidden="true" />
              <span>ఫోన్ నుండి తెచ్చుకోండి · Import contact from phone</span>
            </button>
          )}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-950"
        >
          <p className="text-base font-bold">{statusMessage.te}</p>
          <p className="text-sm">{statusMessage.en}</p>
        </div>
      )}

      {/* Add / Edit Contact Form */}
      {formDraft && (
        <form
          onSubmit={handleSubmitForm}
          className="rounded-2xl border-2 border-blue-600 bg-slate-50 p-4 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-950">
                {formDraft.editingId
                  ? 'కాంటాక్ట్ మార్చండి · Edit Contact'
                  : formDraft.origin === 'phone'
                    ? 'ఫోన్ కాంటాక్ట్ వివరాలు చేర్చండి · Complete Imported Contact'
                    : 'కొత్త కాంటాక్ట్ · New Contact'}
              </h3>
              {formDraft.origin === 'phone' && (
                <p className="text-xs sm:text-sm text-emerald-900 font-medium">
                  బంధుత్వం మరియు వాయిస్ పేర్లు (aliases) జత చేసి సేవ్ చేయండి.
                  {importQueue.length > 0 ? ` (${importQueue.length} more waiting)` : ''}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                if (importQueue.length > 0) {
                  advanceImportQueue(importQueue);
                } else {
                  setFormDraft(null);
                  setFormErrorTe(null);
                  setFormErrorEn(null);
                }
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-100 cursor-pointer inline-flex items-center gap-1.5"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>{importQueue.length > 0 ? 'Skip · దాటివేయి' : 'రద్దు · Cancel'}</span>
            </button>
          </div>

          {formErrorTe && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-red-950"
            >
              <p className="text-base font-bold">{formErrorTe}</p>
              {formErrorEn && <p className="text-sm">{formErrorEn}</p>}
            </div>
          )}

          {/* Quick Relationship Presets */}
          <div className="space-y-2">
            <p className="text-sm font-bold text-slate-900">
              బంధుత్వం త్వరగా ఎంచుకోండి · Quick relationship preset
            </p>
            <div className="flex flex-wrap gap-2">
              {RELATIONSHIP_PRESETS.map((preset) => (
                <button
                  key={preset.en}
                  type="button"
                  onClick={() =>
                    setFormDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            relationshipEn: preset.en,
                            relationshipTe: preset.te,
                          }
                        : prev,
                    )
                  }
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:border-blue-600 hover:bg-blue-50 cursor-pointer"
                >
                  {preset.te} ({preset.en})
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="contact-name-en"
                className="block text-sm font-bold text-slate-900 mb-1"
              >
                పేరు (English / Display Name) *
              </label>
              <input
                id="contact-name-en"
                type="text"
                value={formDraft.name}
                onChange={(e) =>
                  setFormDraft((prev) => (prev ? { ...prev, name: e.target.value } : prev))
                }
                placeholder="e.g. Lakshmi"
                className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-base text-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="contact-name-te"
                className="block text-sm font-bold text-slate-900 mb-1"
              >
                తెలుగు పేరు · Telugu Name
              </label>
              <input
                id="contact-name-te"
                type="text"
                value={formDraft.teluguName}
                onChange={(e) =>
                  setFormDraft((prev) =>
                    prev ? { ...prev, teluguName: e.target.value } : prev,
                  )
                }
                placeholder="ఉదా: లక్ష్మి"
                className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-base text-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="contact-rel-te"
                className="block text-sm font-bold text-slate-900 mb-1"
              >
                బంధుత్వం (తెలుగులో) · Relationship (Telugu)
              </label>
              <input
                id="contact-rel-te"
                type="text"
                value={formDraft.relationshipTe}
                onChange={(e) =>
                  setFormDraft((prev) =>
                    prev ? { ...prev, relationshipTe: e.target.value } : prev,
                  )
                }
                placeholder="ఉదా: అమ్మ, డాక్టర్"
                className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-base text-slate-950"
              />
            </div>

            <div>
              <label
                htmlFor="contact-rel-en"
                className="block text-sm font-bold text-slate-900 mb-1"
              >
                Relationship (English)
              </label>
              <input
                id="contact-rel-en"
                type="text"
                value={formDraft.relationshipEn}
                onChange={(e) =>
                  setFormDraft((prev) =>
                    prev ? { ...prev, relationshipEn: e.target.value } : prev,
                  )
                }
                placeholder="e.g. Amma, Family Doctor"
                className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-base text-slate-950"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-aliases"
              className="block text-sm font-bold text-slate-900 mb-1"
            >
              పిలిచే పేర్లు (కామాతో వేరు చేయండి) · Aliases (comma separated)
            </label>
            <input
              id="contact-aliases"
              type="text"
              value={formDraft.aliasesInput}
              onChange={(e) =>
                setFormDraft((prev) =>
                  prev ? { ...prev, aliasesInput: e.target.value } : prev,
                )
              }
              placeholder="ఉదా: అమ్మ, అమ్మా, మా, amma, mom, lakshmi"
              className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-base text-slate-950"
            />
          </div>

          {/* One or More Phone Numbers */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">
                ఫోన్ నంబర్లు · Phone Numbers *
              </span>
              <button
                type="button"
                onClick={() =>
                  setFormDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          phones: [
                            ...prev.phones,
                            {
                              id: `phone-${Date.now()}-${prev.phones.length}`,
                              type: 'home',
                              number: '',
                            },
                          ],
                        }
                      : prev,
                  )
                }
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-blue-300 bg-white text-blue-900 text-sm font-bold inline-flex items-center gap-1.5 hover:bg-blue-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>మరో నంబర్ · Add Number</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {formDraft.phones.map((phone, idx) => (
                <div
                  key={phone.id}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-2"
                >
                  <select
                    aria-label={`Phone ${idx + 1} type`}
                    value={phone.type}
                    onChange={(e) => {
                      const nextType = e.target.value as PhoneType;
                      setFormDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              phones: prev.phones.map((p, i) =>
                                i === idx ? { ...p, type: nextType } : p,
                              ),
                            }
                          : prev,
                      );
                    }}
                    className="min-h-[48px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900"
                  >
                    <option value="mobile">మొబైల్ · Mobile</option>
                    <option value="home">ఇంటి నంబర్ · Home</option>
                    <option value="work">ఆఫీస్ · Work</option>
                  </select>

                  <input
                    type="tel"
                    value={phone.number}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              phones: prev.phones.map((p, i) =>
                                i === idx ? { ...p, number: val } : p,
                              ),
                            }
                          : prev,
                      );
                    }}
                    placeholder="+91 98480 12345"
                    aria-label={`Phone number ${idx + 1}`}
                    className="flex-1 min-w-[180px] min-h-[48px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-base text-slate-950 tabular-nums"
                  />

                  {formDraft.phones.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormDraft((prev) =>
                          prev
                            ? {
                                ...prev,
                                phones: prev.phones.filter((_, i) => i !== idx),
                              }
                            : prev,
                        )
                      }
                      aria-label={`Remove phone number ${idx + 1}`}
                      className="min-h-[48px] px-3 py-2 rounded-xl border border-red-200 bg-white text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              className="min-h-[52px] px-6 py-3 rounded-xl bg-emerald-700 text-white text-base font-bold inline-flex items-center gap-2 hover:bg-emerald-800 cursor-pointer"
            >
              <Check className="w-5 h-5" aria-hidden="true" />
              <span>సేవ్ చేయండి · Save Contact</span>
            </button>
          </div>
        </form>
      )}

      {/* Confirmation Banner for Reset / Delete */}
      {pendingAction && (
        <div
          role="alertdialog"
          aria-modal="false"
          aria-live="assertive"
          className="rounded-2xl border-2 border-red-500 bg-red-50 p-4 sm:p-5 space-y-3"
        >
          <p className="text-lg font-bold text-red-950">
            {pendingAction.type === 'reset_demo'
              ? 'డెమో కాంటాక్టులకు తిరిగి మార్చాలా? మీరు మార్చినవి పోతాయి.'
              : pendingAction.type === 'delete_mine'
                ? 'మీరు జత చేసిన మరియు ఫోన్ నుండి తెచ్చిన కాంటాక్టులన్నీ తొలగించాలా?'
                : `${pendingAction.contact.teluguName} (${pendingAction.contact.name}) కాంటాక్ట్‌ను తొలగించాలా?`}
          </p>
          <p className="text-sm text-red-900">
            {pendingAction.type === 'reset_demo'
              ? 'Reset to the original demo contacts? Custom and imported contacts will be replaced.'
              : pendingAction.type === 'delete_mine'
                ? 'Delete all contacts labeled Mine or From your phone? Demo contacts will remain.'
                : 'Are you sure you want to delete this contact?'}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                if (pendingAction.type === 'reset_demo') {
                  onResetToDemo();
                  setStatusMessage({
                    te: 'డెమో కాంటాక్టులు తిరిగి పునరుద్ధరించాము.',
                    en: 'Restored original demo contacts.',
                  });
                } else if (pendingAction.type === 'delete_mine') {
                  onDeleteAllMyContacts();
                  setStatusMessage({
                    te: 'మీ కాంటాక్టులన్నీ తొలగించాము.',
                    en: 'Deleted all custom and phone-imported contacts.',
                  });
                } else {
                  onDeleteContact(pendingAction.contact.id);
                  setStatusMessage({
                    te: `${pendingAction.contact.teluguName} తొలగించబడింది.`,
                    en: `Deleted ${pendingAction.contact.name}.`,
                  });
                }
                setPendingAction(null);
              }}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-red-700 text-white text-base font-bold hover:bg-red-800 cursor-pointer"
            >
              అవును, నిర్ధారించండి · Yes, Confirm
            </button>
            <button
              type="button"
              onClick={() => setPendingAction(null)}
              className="min-h-[48px] px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-base font-bold hover:bg-slate-100 cursor-pointer"
            >
              వద్దు · Cancel
            </button>
          </div>
        </div>
      )}

      {/* Existing Contact List */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-slate-950">
          సేవ్ చేసిన కాంటాక్టులు · Saved Contacts ({contacts.length})
        </h3>

        {contacts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center space-y-1">
            <p className="text-base font-bold text-slate-900">కాంటాక్టులు ఏవీ లేవు</p>
            <p className="text-sm text-slate-600">
              No contacts saved. Add a contact above or reset to demo contacts below.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {contacts.map((contact) => {
              const origin = getContactOrigin(contact);
              const badge = getOriginBadgeLabel(origin);
              return (
                <div
                  key={contact.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-lg font-bold text-slate-950">
                        {contact.relationshipTe
                          ? `${contact.relationshipTe} · ${contact.teluguName}`
                          : contact.teluguName}
                      </p>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-md border ${originBadgeClass(
                          origin,
                        )}`}
                      >
                        {badge.en} · {badge.te}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">
                      {contact.name}
                      {contact.relationshipEn ? ` (${contact.relationshipEn})` : ''}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      {contact.phones.length > 0 ? (
                        contact.phones.map((p) => (
                          <span
                            key={p.id}
                            className="inline-flex items-center gap-1 tabular-nums font-medium"
                          >
                            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                            {p.labelEn}: {p.number}
                          </span>
                        ))
                      ) : (
                        <span className="text-amber-800 font-medium">
                          ఫోన్ నంబర్ లేదు · No phone number
                        </span>
                      )}
                    </div>
                    {contact.aliases.length > 0 && (
                      <p className="text-xs text-slate-500">
                        Aliases: {contact.aliases.join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(contact)}
                      aria-label={`${contact.name} కాంటాక్ట్ మార్చండి (Edit ${contact.name})`}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-900 text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-slate-100 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" aria-hidden="true" />
                      <span>మార్చు · Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingAction({ type: 'delete_one', contact })}
                      aria-label={`${contact.name} కాంటాక్ట్ తొలగించండి (Delete ${contact.name})`}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-800 text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-red-100 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>తొలగించు · Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reset & Bulk Delete Actions */}
      <div className="border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setPendingAction({ type: 'reset_demo' })}
          className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm sm:text-base font-semibold inline-flex items-center gap-2 hover:bg-slate-100 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>డెమో కాంటాక్టులకు మార్చు · Reset to demo contacts</span>
        </button>

        <button
          type="button"
          disabled={myContactsCount === 0}
          onClick={() => setPendingAction({ type: 'delete_mine' })}
          className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-sm sm:text-base font-semibold inline-flex items-center gap-2 ${
            myContactsCount > 0
              ? 'border-red-300 bg-red-50 text-red-900 hover:bg-red-100 cursor-pointer'
              : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
          <span>నా కాంటాక్టులన్నీ తొలగించు · Delete all my contacts</span>
        </button>
      </div>
    </section>
  );
}
