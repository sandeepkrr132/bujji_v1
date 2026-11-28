import { DEMO_CONTACTS } from '../data/demoData';
import type { Contact, ContactOrigin, PhoneNumberOption, PhoneType } from '../types/bujji';

export const CONTACTS_STORAGE_KEY = 'bujji_caregiver_contacts_v1';

export interface ImportedPhoneContactDraft {
  name: string;
  teluguName: string;
  phones: PhoneNumberOption[];
}

interface ContactPickerEntryLike {
  name?: string[];
  tel?: string[];
}

interface NavigatorWithContacts {
  contacts?: {
    select?: (
      properties: string[],
      options?: { multiple?: boolean },
    ) => Promise<ContactPickerEntryLike[]>;
  };
}

export function getContactOrigin(contact: Contact): ContactOrigin {
  if (contact.origin) return contact.origin;
  return contact.isDemo ? 'demo' : 'custom';
}

export function getOriginBadgeLabel(origin: ContactOrigin): {
  en: string;
  te: string;
} {
  switch (origin) {
    case 'demo':
      return { en: 'Demo', te: 'నమూనా' };
    case 'phone':
      return { en: 'From your phone', te: 'ఫోన్ నుండి' };
    case 'custom':
    default:
      return { en: 'Mine', te: 'నాది' };
  }
}

export function cloneDemoContacts(): Contact[] {
  return DEMO_CONTACTS.map((c) => ({
    ...c,
    aliases: [...c.aliases],
    phones: c.phones.map((p) => ({ ...p })),
    isDemo: true,
    origin: 'demo',
  }));
}

function isValidPhoneType(val: unknown): val is PhoneType {
  return val === 'mobile' || val === 'home' || val === 'work';
}

function sanitizeStoredContact(raw: unknown): Contact | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : '';
  const name = typeof item.name === 'string' ? item.name.trim() : '';
  if (!id || !name) return null;

  const teluguName =
    typeof item.teluguName === 'string' && item.teluguName.trim()
      ? item.teluguName.trim()
      : name;
  const relationshipEn =
    typeof item.relationshipEn === 'string' ? item.relationshipEn.trim() : '';
  const relationshipTe =
    typeof item.relationshipTe === 'string' ? item.relationshipTe.trim() : relationshipEn;

  const aliases = Array.isArray(item.aliases)
    ? item.aliases
        .filter((a): a is string => typeof a === 'string')
        .map((a) => a.trim())
        .filter(Boolean)
    : [];

  const phones: PhoneNumberOption[] = Array.isArray(item.phones)
    ? item.phones
        .map((p, idx): PhoneNumberOption | null => {
          if (!p || typeof p !== 'object') return null;
          const ph = p as Record<string, unknown>;
          const number = typeof ph.number === 'string' ? ph.number.trim() : '';
          if (!number) return null;
          const type: PhoneType = isValidPhoneType(ph.type) ? ph.type : 'mobile';
          const defaultLabelTe =
            type === 'home' ? 'ఇంటి నంబర్' : type === 'work' ? 'ఆఫీస్' : 'మొబైల్';
          const defaultLabelEn =
            type === 'home' ? 'Home' : type === 'work' ? 'Work' : 'Mobile';
          return {
            id:
              typeof ph.id === 'string' && ph.id.trim()
                ? ph.id.trim()
                : `${id}-phone-${idx}`,
            type,
            labelTe:
              typeof ph.labelTe === 'string' && ph.labelTe.trim()
                ? ph.labelTe.trim()
                : defaultLabelTe,
            labelEn:
              typeof ph.labelEn === 'string' && ph.labelEn.trim()
                ? ph.labelEn.trim()
                : defaultLabelEn,
            number,
          };
        })
        .filter((p): p is PhoneNumberOption => p !== null)
    : [];

  const origin: ContactOrigin =
    item.origin === 'demo' || item.origin === 'custom' || item.origin === 'phone'
      ? item.origin
      : item.isDemo === true
        ? 'demo'
        : 'custom';

  return {
    id,
    name,
    teluguName,
    relationshipEn,
    relationshipTe,
    aliases,
    phones,
    isDemo: origin === 'demo',
    origin,
  };
}

export function loadStoredContacts(): Contact[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return cloneDemoContacts();
  }

  try {
    const raw = window.localStorage.getItem(CONTACTS_STORAGE_KEY);
    if (!raw) {
      return cloneDemoContacts();
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return cloneDemoContacts();
    }
    return parsed
      .map(sanitizeStoredContact)
      .filter((c): c is Contact => c !== null);
  } catch {
    return cloneDemoContacts();
  }
}

export function saveStoredContacts(contacts: Contact[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(contacts));
  } catch {
    // Ignore localStorage quota or private-browsing errors
  }
}

export function validatePhoneNumber(raw: string): {
  valid: boolean;
  errorTe?: string;
  errorEn?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      errorTe: 'దయచేసి ఫోన్ నంబర్ రాయండి.',
      errorEn: 'Please enter a phone number.',
    };
  }

  if (!/^[+\d\s()-]+$/.test(trimmed)) {
    return {
      valid: false,
      errorTe:
        'నంబర్‌లో అక్షరాలు ఉండకూడదు. అంకెలు మాత్రమే రాయండి (ఉదా: +91 98480 12345).',
      errorEn: 'Phone number can only contain digits, +, spaces, or hyphens.',
    };
  }

  const plusCount = (trimmed.match(/\+/g) ?? []).length;
  if (plusCount > 1 || (plusCount === 1 && !trimmed.startsWith('+'))) {
    return {
      valid: false,
      errorTe: '"+ " గుర్తు నంబర్ మొదట్లో మాత్రమే ఉండాలి.',
      errorEn: 'The + symbol can only appear at the beginning.',
    };
  }

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7) {
    return {
      valid: false,
      errorTe:
        'ఫోన్ నంబర్ చాలా చిన్నదిగా ఉంది. కనీసం 7 నుండి 10 అంకెలు ఉండాలి.',
      errorEn: 'Phone number is too short. Please enter at least 7 digits.',
    };
  }

  if (digits.length > 15) {
    return {
      valid: false,
      errorTe:
        'ఫోన్ నంబర్ చాలా పెద్దదిగా ఉంది. గరిష్టంగా 15 అంకెలు మాత్రమే ఉండాలి.',
      errorEn: 'Phone number is too long (maximum 15 digits).',
    };
  }

  return { valid: true };
}

export function isContactPickerSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as unknown as NavigatorWithContacts;
  return Boolean(nav.contacts && typeof nav.contacts.select === 'function');
}

export async function pickContactsFromDevice(): Promise<ImportedPhoneContactDraft[]> {
  const nav = navigator as unknown as NavigatorWithContacts;
  if (!nav.contacts?.select) {
    return [];
  }

  const picked = await nav.contacts.select(['name', 'tel'], { multiple: true });
  if (!Array.isArray(picked)) return [];

  const drafts: ImportedPhoneContactDraft[] = [];
  picked.forEach((entry, entryIdx) => {
    const rawName = Array.isArray(entry.name) ? entry.name.find((n) => n?.trim())?.trim() : '';
    const rawTels = Array.isArray(entry.tel)
      ? entry.tel.map((t) => t?.trim() ?? '').filter(Boolean)
      : [];
    if (!rawName && rawTels.length === 0) return;

    const cleanName = rawName || rawTels[0] || `Contact ${entryIdx + 1}`;
    const phones: PhoneNumberOption[] = rawTels.map((tel, telIdx) => ({
      id: `phone-import-${Date.now()}-${entryIdx}-${telIdx}`,
      type: telIdx === 0 ? 'mobile' : 'home',
      labelTe: telIdx === 0 ? 'మొబైల్' : 'ఇతర నంబర్',
      labelEn: telIdx === 0 ? 'Mobile' : 'Other',
      number: tel,
    }));

    drafts.push({
      name: cleanName,
      teluguName: cleanName,
      phones:
        phones.length > 0
          ? phones
          : [
              {
                id: `phone-import-${Date.now()}-${entryIdx}-0`,
                type: 'mobile',
                labelTe: 'మొబైల్',
                labelEn: 'Mobile',
                number: '',
              },
            ],
    });
  });

  return drafts;
}
