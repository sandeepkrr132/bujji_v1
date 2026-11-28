export const TELUGU_SUFFIXES = [
  'గారికి',
  'గారిని',
  'గారు',
  'కి',
  'కు',
  'ని',
  'gariki',
  'garu',
  'ki',
  'ku',
] as const;

export function stripTeluguSuffixes(token: string): string {
  let cleaned = token.trim().toLowerCase();
  let changed = true;
  while (changed) {
    changed = false;
    for (const suffix of TELUGU_SUFFIXES) {
      if (cleaned.endsWith(suffix) && cleaned.length > suffix.length + 1) {
        cleaned = cleaned.slice(0, -suffix.length).trim();
        changed = true;
      }
    }
  }
  return cleaned;
}