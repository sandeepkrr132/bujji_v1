import type { Contact, VoiceMessage } from '../types/bujji';
import { loadDemoContacts, loadDemoMessages, clearDemoCache } from '../utils/demoLoader';

/**
 * Demonstration contact list for prototype evaluation.
 * Loaded from public/demo-contacts.json at runtime.
 */
export async function getDemoContacts(): Promise<Contact[]> {
  return loadDemoContacts();
}

/**
 * Demonstration messages for prototype evaluation.
 * Loaded from public/demo-messages.json at runtime.
 */
export async function getDemoMessages(): Promise<VoiceMessage[]> {
  return loadDemoMessages();
}

export { clearDemoCache };