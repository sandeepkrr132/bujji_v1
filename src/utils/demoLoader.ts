import type { Contact, VoiceMessage } from '../types/bujji';

const DEMO_CONTACTS_URL = '/demo-contacts.json';
const DEMO_MESSAGES_URL = '/demo-messages.json';

let cachedContacts: Contact[] | null = null;
let cachedMessages: VoiceMessage[] | null = null;

export async function loadDemoContacts(): Promise<Contact[]> {
  if (cachedContacts) return cachedContacts as Contact[];
  try {
    const response = await fetch(DEMO_CONTACTS_URL);
    if (!response.ok) throw new Error('Failed to load demo contacts');
    cachedContacts = await response.json();
    return cachedContacts as Contact[];
  } catch {
    // Fallback to minimal hardcoded contacts if fetch fails
    return getFallbackContacts();
  }
}

export async function loadDemoMessages(): Promise<VoiceMessage[]> {
  if (cachedMessages) return cachedMessages as VoiceMessage[];
  try {
    const response = await fetch(DEMO_MESSAGES_URL);
    if (!response.ok) throw new Error('Failed to load demo messages');
    cachedMessages = await response.json();
    return cachedMessages as VoiceMessage[];
  } catch {
    // Fallback to minimal hardcoded messages if fetch fails
    return getFallbackMessages();
  }
}

function getFallbackContacts(): Contact[] {
  return [
    {
      id: 'contact-amma',
      name: 'Lakshmi',
      teluguName: 'లక్ష్మి',
      relationshipEn: 'Amma',
      relationshipTe: 'అమ్మ',
      aliases: ['amma', 'ammaa', 'mother', 'mom'],
      phones: [{ id: 'amma-mobile', type: 'mobile', labelTe: 'మొ Dumas', labelEn: 'Mobile', number: '+91 98480 12345' }],
      isDemo: true,
      origin: 'demo',
    },
    {
      id: 'contact-nanna',
      name: 'Venkateswara Rao',
      teluguName: 'వెంకటేశ్వర రావు',
      relationshipEn: 'Nanna',
      relationshipTe: 'నాన్న',
      aliases: ['nanna', 'father', 'dad'],
      phones: [
        { id: 'nanna-mobile', type: 'mobile', labelTe: 'మొ Dumas', labelEn: 'Mobile', number: '+91 98480 23456' },
        { id: 'nanna-home', type: 'home', labelTe: 'ఇంటి నంబర్', labelEn: 'Home', number: '+91 40 2345 6789' },
      ],
      isDemo: true,
      origin: 'demo',
    },
  ];
}

function getFallbackMessages(): VoiceMessage[] {
  return [
    {
      id: 'msg-demo-1',
      contactId: 'contact-amma',
      senderEn: 'Amma (Lakshmi)',
      senderTe: 'అమ్మ (లక్ష్మి)',
      shortSenderTe: 'అమ్మ',
      receivedLabel: 'నమూనా మెసేజ్ · ఉదయం 10:15',
      content: 'నాన్నా, మధ్యాహ్నం భోజనం సమయానికి తిను. మందులు వేసుకోవడం మర్చిపోకు.',
      source: 'demo',
    },
    {
      id: 'msg-demo-2',
      contactId: 'contact-nanna',
      senderEn: 'Nanna (Venkateswara Rao)',
      senderTe: 'నాన్న (వెంకటేశ్వర రావు)',
      shortSenderTe: 'నాన్న',
      receivedLabel: 'నమూనా మెసేజ్ · ఉదయం 11:30',
      content: 'రాత్రికి ఇంటికి వచ్చేటప్పుడు మందుల దుకాణం దగ్గర నా బీపీ టాబ్లెట్లు, కంటి చుక్కల మందు తీసుకురా.',
      source: 'demo',
    },
  ];
}

export function clearDemoCache(): void {
  cachedContacts = null;
  cachedMessages = null;
}