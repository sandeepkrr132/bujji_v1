import type {
  OrdinalChoiceResult,
  VoiceCommandIntent,
  YesNoResult,
} from '../types/bujji';

const WAKE_WORDS = [
  'హే బుజ్జి',
  'బుజ్జి',
  'hey bujji',
  'hi bujji',
  'bujji',
  'bujjee',
];

const CALL_KEYWORDS = [
  'ఫోన్ చేయి',
  'ఫోన్ చెయ్యి',
  'ఫోన్ చేయండి',
  'కాల్ చేయి',
  'కాల్ చెయ్యి',
  'కాల్ చేయండి',
  'ఫోన్',
  'కాల్',
  'phone cheyyi',
  'phone cheyi',
  'call cheyyi',
  'call cheyi',
  'make a call to',
  'call to',
  'dial to',
  'call',
  'phone',
  'dial',
  'ring',
];

const READ_MESSAGE_KEYWORDS = [
  'మెసేజ్ చదువు',
  'మెసేజ్ చదవండి',
  'మెసేజెస్ చదువు',
  'సందేశం చదువు',
  'సందేశం చదవండి',
  'వార్త చదువు',
  'message chaduvu',
  'messages chaduvu',
  'read my latest message',
  'read latest message',
  'read my message',
  'read message',
  'read messages',
  'read sms',
  'latest message',
  'మెసేజ్',
  'message',
];

const YES_WORDS = [
  'అవును',
  'ఔను',
  'అవునండి',
  'అవునండీ',
  'సరే',
  'చేయి',
  'చెయ్యి',
  'yes',
  'haan',
  'ho',
];

const NO_WORDS = [
  'వద్దు',
  'వద్దండి',
  'వద్దండీ',
  'కాదు',
  'వద్దులే',
  'no',
  'stop',
];

const FIRST_OPTION_WORDS = [
  'మొదటిది',
  'మొదటి',
  'ఒకటి',
  'ఒకటోది',
  'ఒకటవది',
  'ఫస్ట్',
  'first',
  'one',
  '1',
  '1st',
  'modatidi',
  'modati',
  'okati',
];

const SECOND_OPTION_WORDS = [
  'రెండోది',
  'రెండవది',
  'రెండో',
  'రెండు',
  'సెకండ్',
  'second',
  'two',
  '2',
  '2nd',
  'rendodi',
  'rendavadi',
  'rendu',
];

const STOP_KEYWORDS = ['ఆపు', 'ఆపండి', 'నిలుపు', 'stop', 'quiet', 'silence'];
const REPEAT_KEYWORDS = ['మళ్ళీ చదువు', 'మళ్ళీ చెప్పు', 'మళ్లీ చదువు', 'repeat', 'read again'];

export function normalizeSpeechText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.,!?;:'"“”‘’()\-–—।॥/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripWakeWords(text: string): string {
  let cleaned = text;
  for (const wake of WAKE_WORDS) {
    const escaped = wake.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(`^${escaped}\\b`, 'i'), '').trim();
    cleaned = cleaned.replace(new RegExp(`^${escaped}`, 'i'), '').trim();
  }
  return cleaned;
}

function stripTeluguCallSuffixes(query: string): string {
  let result = query.trim();
  const suffixes = [
    'గారికి',
    'గారిని',
    'కి',
    'కు',
    'ని',
    'gariki',
    'garu',
    'ki',
    'ku',
  ];

  let changed = true;
  while (changed) {
    changed = false;
    for (const suffix of suffixes) {
      if (result.endsWith(suffix) && result.length > suffix.length + 1) {
        result = result.slice(0, -suffix.length).trim();
        changed = true;
      }
    }
  }

  return result;
}

export function parseYesNoResponse(rawText: string): YesNoResult {
  const normalized = normalizeSpeechText(rawText);
  if (!normalized) return 'unclear';

  const tokens = normalized.split(' ').filter(Boolean);

  const hasYes =
    YES_WORDS.includes(normalized) ||
    tokens.some((token) => YES_WORDS.includes(token));
  const hasNo =
    NO_WORDS.includes(normalized) ||
    tokens.some((token) => NO_WORDS.includes(token));

  if (hasYes && hasNo) return 'unclear';
  if (hasYes) return 'yes';
  if (hasNo) return 'no';
  return 'unclear';
}

export function parseOrdinalOrCancelResponse(
  rawText: string,
  optionKeywords?: string[][],
): OrdinalChoiceResult {
  const normalized = normalizeSpeechText(rawText);
  if (!normalized) return { type: 'unclear' };

  const tokens = normalized.split(' ').filter(Boolean);

  const hasCancel =
    NO_WORDS.includes(normalized) ||
    tokens.some((token) => NO_WORDS.includes(token));

  const hasFirst =
    FIRST_OPTION_WORDS.includes(normalized) ||
    tokens.some((token) => FIRST_OPTION_WORDS.includes(token));

  const hasSecond =
    SECOND_OPTION_WORDS.includes(normalized) ||
    tokens.some((token) => SECOND_OPTION_WORDS.includes(token));

  if (hasFirst && !hasSecond && !hasCancel) {
    return { type: 'choice', index: 0 };
  }
  if (hasSecond && !hasFirst && !hasCancel) {
    return { type: 'choice', index: 1 };
  }
  if (hasCancel && !hasFirst && !hasSecond) {
    return { type: 'cancel' };
  }

  if (optionKeywords && optionKeywords.length > 0) {
    const matchedIndices: number[] = [];
    optionKeywords.forEach((keywords, idx) => {
      const normalizedKeywords = keywords.map(normalizeSpeechText).filter(Boolean);
      const matched = normalizedKeywords.some(
        (kw) =>
          normalized === kw ||
          tokens.includes(kw) ||
          (kw.length >= 3 && normalized.includes(kw)),
      );
      if (matched) {
        matchedIndices.push(idx);
      }
    });

    if (matchedIndices.length === 1 && !hasCancel) {
      return { type: 'choice', index: matchedIndices[0] };
    }
  }

  return { type: 'unclear' };
}

export function parseVoiceCommand(rawTranscript: string): VoiceCommandIntent {
  const normalized = normalizeSpeechText(rawTranscript);
  if (!normalized) {
    return { type: 'unknown', rawText: rawTranscript };
  }

  const withoutWake = stripWakeWords(normalized);
  const candidate = withoutWake || normalized;

  if (STOP_KEYWORDS.some((kw) => candidate === kw || candidate.startsWith(`${kw} `))) {
    return { type: 'stop' };
  }

  if (REPEAT_KEYWORDS.some((kw) => candidate.includes(kw))) {
    return { type: 'repeat' };
  }

  if (YES_WORDS.some((kw) => candidate === kw)) {
    return { type: 'confirm' };
  }

  if (NO_WORDS.some((kw) => candidate === kw)) {
    return { type: 'cancel' };
  }

  if (READ_MESSAGE_KEYWORDS.some((kw) => candidate.includes(kw))) {
    return { type: 'read_message' };
  }

  const matchedCallKeyword = CALL_KEYWORDS.find((kw) => candidate.includes(kw));
  if (matchedCallKeyword) {
    let extractedQuery = candidate;
    for (const kw of CALL_KEYWORDS) {
      if (extractedQuery.includes(kw)) {
        extractedQuery = extractedQuery.replace(kw, ' ');
      }
    }
    extractedQuery = extractedQuery.replace(/\s+/g, ' ').trim();
    extractedQuery = stripTeluguCallSuffixes(extractedQuery);

    return {
      type: 'call',
      query: extractedQuery,
    };
  }

  return { type: 'unknown', rawText: rawTranscript.trim() };
}
