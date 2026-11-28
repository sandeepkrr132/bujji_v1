import type { Contact } from '../types/bujji';

export type ContactMatchResult =
  | { status: 'matched'; contact: Contact }
  | { status: 'duplicate'; matches: Contact[]; query: string }
  | { status: 'not_found'; query: string };

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[.,!?;:'"“”‘’()\-–—।॥]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripCommonSuffixes(token: string): string {
  const suffixes = ['గారికి', 'గారిని', 'గారు', 'కి', 'కు', 'ని', 'gariki', 'garu', 'ki', 'ku'];
  let cleaned = normalizeToken(token);
  let changed = true;
  while (changed) {
    changed = false;
    for (const suffix of suffixes) {
      if (cleaned.endsWith(suffix) && cleaned.length > suffix.length + 1) {
        cleaned = cleaned.slice(0, -suffix.length).trim();
        changed = true;
      }
    }
  }
  return cleaned;
}

/**
 * Computes Levenshtein edit distance over Unicode code points (important for Telugu script).
 */
export function levenshteinDistance(source: string, target: string): number {
  const a = Array.from(source);
  const b = Array.from(target);
  const m = a.length;
  const n = b.length;

  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        curr[j - 1] + 1,
        prev[j] + 1,
        prev[j - 1] + cost,
      );
    }
    for (let j = 0; j <= n; j += 1) {
      prev[j] = curr[j];
    }
  }

  return prev[n];
}

function getContactSearchFields(contact: Contact): string[] {
  return [
    contact.name,
    contact.teluguName,
    contact.relationshipEn,
    contact.relationshipTe,
    ...contact.aliases,
  ]
    .map(normalizeToken)
    .filter(Boolean);
}

function scoreSingleQuery(fields: string[], query: string): number {
  if (!query) return 0;

  if (fields.includes(query)) {
    return 100;
  }

  for (const field of fields) {
    const words = field.split(' ');
    if (words.includes(query)) {
      return 85;
    }
    const fieldLen = Array.from(field).length;
    if (field.includes(query) || (fieldLen >= 3 && query.includes(field))) {
      return 70;
    }
  }

  // Fuzzy edit-distance matching for minor speech recognition typos on Telugu or English text
  const queryLen = Array.from(query).length;
  if (queryLen >= 2) {
    let bestFuzzyScore = 0;
    for (const field of fields) {
      const candidates = [field, ...field.split(' ')].filter(Boolean);
      for (const candidate of candidates) {
        const candLen = Array.from(candidate).length;
        const maxLen = Math.max(queryLen, candLen);
        const minLen = Math.min(queryLen, candLen);
        if (minLen < 2) continue;

        const maxAllowedDist = maxLen <= 4 ? 1 : maxLen <= 8 ? 2 : 3;
        if (Math.abs(queryLen - candLen) > maxAllowedDist) continue;

        const dist = levenshteinDistance(query, candidate);
        if (dist > 0 && dist <= maxAllowedDist && dist < minLen) {
          const score = 50 - dist * 10;
          if (score > bestFuzzyScore) {
            bestFuzzyScore = score;
          }
        }
      }
    }
    if (bestFuzzyScore > 0) {
      return bestFuzzyScore;
    }
  }

  return 0;
}

function scoreContactMatch(contact: Contact, rawQuery: string): number {
  const fields = getContactSearchFields(contact);
  const direct = normalizeToken(rawQuery);
  const stripped = stripCommonSuffixes(rawQuery);

  const directScore = scoreSingleQuery(fields, direct);
  const strippedScore = stripped !== direct ? scoreSingleQuery(fields, stripped) : 0;

  return Math.max(directScore, strippedScore);
}

export function matchContacts(query: string, contacts: Contact[]): ContactMatchResult {
  const normalized = normalizeToken(query);
  const cleaned = stripCommonSuffixes(query);
  if (!normalized) {
    return { status: 'not_found', query: '' };
  }

  const scored = contacts
    .map((contact) => ({
      contact,
      score: scoreContactMatch(contact, normalized),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 0) {
    return { status: 'not_found', query: cleaned || normalized };
  }

  const topScore = scored[0].score;
  const topMatches = scored
    .filter((entry) => entry.score === topScore)
    .map((entry) => entry.contact);

  if (topMatches.length > 1) {
    return {
      status: 'duplicate',
      matches: topMatches,
      query: cleaned || normalized,
    };
  }

  return {
    status: 'matched',
    contact: topMatches[0],
  };
}

export function filterContactsForSearch(query: string, contacts: Contact[]): Contact[] {
  const cleaned = normalizeToken(query);
  if (!cleaned) return contacts;

  return contacts.filter((contact) => scoreContactMatch(contact, cleaned) > 0);
}

export function sanitizeTelHref(phoneNumber: string): string {
  const sanitized = phoneNumber.replace(/[^\d+]/g, '');
  return `tel:${sanitized}`;
}
