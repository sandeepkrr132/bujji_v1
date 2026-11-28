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
  'ఫోన్ చేయాలి',
  'ఫోన్ చేయి',
  'ఫోన్ చెయ్యి',
  'ఫోన్ చెయ్',
  'ఫోన్ చేయండి',
  'కాల్ చేయాలి',
  'కాల్ చేయి',
  'కాల్ చెయ్యి',
  'కాల్ చెయ్',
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

const CHECK_MESSAGES_KEYWORDS = [
  'మెసేజ్ ఉందా',
  'మెసేజ్లు ఉన్నాయా',
  'మెసేజెస్ ఉన్నాయా',
  'కొత్త మెసేజ్ ఉందా',
  'కొత్త మెసేజ్లు ఉన్నాయా',
  'సందేశం ఉందా',
  'సందేశాలు ఉన్నాయా',
  'any messages',
  'any new messages',
  'do i have messages',
  'do i have any messages',
  'check messages',
  'check my messages',
  'how many messages',
  'message unda',
  'messages unnaya',
];

const READ_ALL_KEYWORDS = [
  'అన్నీ చదువు',
  'అన్ని చదువు',
  'అన్నీ మెసేజ్లు చదువు',
  'అన్ని మెసేజ్లు చదువు',
  'అన్ని సందేశాలు చదువు',
  'read all messages',
  'read all',
  'read every message',
  'anni chaduvu',
];

const NEXT_MESSAGE_KEYWORDS = [
  'తర్వాతది చదువు',
  'తరువాతది చదువు',
  'తర్వాత మెసేజ్',
  'తర్వాతది',
  'తరువాతది',
  'నెక్స్ట్ మెసేజ్',
  'నెక్స్ట్',
  'next message',
  'next one',
  'next',
  'tarvatadi',
  'taruvathadi',
];

const PREVIOUS_MESSAGE_KEYWORDS = [
  'ముందుది చదువు',
  'ముందు మెసేజ్',
  'ముందుది',
  'వెనకది',
  'ప్రీవియస్ మెసేజ్',
  'ప్రీవియస్',
  'previous message',
  'previous one',
  'previous',
  'prev',
  'mundudi',
];

const READ_MESSAGE_KEYWORDS = [
  'మెసేజ్ చదువు',
  'మెసేజ్ చదవాలి',
  'మెసేజ్ చదవండి',
  'మెసేజెస్ చదువు',
  'మెసేజెస్ చదవాలి',
  'మెసేజ్లు చదువు',
  'మెసేజ్లు చదవాలి',
  'సందేశం చదువు',
  'సందేశం చదవాలి',
  'సందేశం చదవండి',
  'వార్త చదువు',
  'message chaduvu',
  'messages chaduvu',
  'read my latest message',
  'read latest message',
  'read my message',
  'read messages',
  'read message',
  'read sms',
  'latest message',
  'మెసేజ్',
  'సందేశం',
  'messages',
  'message',
];

const SENDER_STOPWORDS = [
  'మెసేజ్లు',
  'మెసేజెస్',
  'మెసేజ్',
  'సందేశం',
  'సందేశాలు',
  'చదవండి',
  'చదవాలి',
  'చదవాలా',
  'చదువాలి',
  'చదువు',
  'నుంచి',
  'నుండి',
  'పంపిన',
  'message',
  'messages',
  'sms',
  'chaduvu',
  'read',
  'from',
  'latest',
  'my',
  'the',
  's',
];

const YES_WORDS = [
  'అవును',
  'ఔను',
  'అవునండి',
  'అవునండీ',
  'సరే',
  'చేయి',
  'చెయ్యి',
  'చదువు',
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
const REPEAT_KEYWORDS = [
  'మళ్ళీ చదువు',
  'మళ్ళీ చెప్పు',
  'మళ్లీ చదువు',
  'మళ్ళీ',
  'మళ్లీ',
  'repeat',
  'read again',
];

export function normalizeSpeechText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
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

function stripTeluguSuffixes(query: string): string {
  let result = query.trim();
  const suffixes = [
    'గారికి',
    'గారిని',
    'గారి',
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

function extractMessageSenderQuery(candidate: string): string {
  let remaining = candidate;
  for (const stopword of SENDER_STOPWORDS) {
    const escaped = stopword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    remaining = remaining.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'gi'), ' ');
  }
  remaining = remaining.replace(/\s+/g, ' ').trim();
  return stripTeluguSuffixes(remaining);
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

const NOTHING_ELSE_PHRASES = [
  'వద్దు',
  'వద్దండి',
  'వద్దండీ',
  'వద్దులే',
  'కాదు',
  'ఏమీ లేదు',
  'ఏం లేదు',
  'ఏమీ వద్దు',
  'ఏం వద్దు',
  'లేదండి',
  'లేదు',
  'చాలు',
  'సరే చాలు',
  'ఆపు',
  'ఆపండి',
  'no',
  'nope',
  'nothing',
  'nothing else',
  'no thanks',
  'no thank you',
  'done',
  'that is all',
  'thats all',
  'stop',
];

export function isNothingElseResponse(rawText: string): boolean {
  const normalized = normalizeSpeechText(rawText);
  if (!normalized) return false;
  const withoutWake = stripWakeWords(normalized) || normalized;

  if (NOTHING_ELSE_PHRASES.includes(withoutWake)) {
    return true;
  }

  const tokens = withoutWake.split(' ').filter(Boolean);
  if (tokens.length <= 2 && tokens.every((t) => NOTHING_ELSE_PHRASES.includes(t))) {
    return true;
  }

  return false;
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

  if (REPEAT_KEYWORDS.some((kw) => candidate === kw || candidate.includes(kw))) {
    return { type: 'repeat' };
  }

  if (CHECK_MESSAGES_KEYWORDS.some((kw) => candidate.includes(kw))) {
    return { type: 'check_messages' };
  }

  if (READ_ALL_KEYWORDS.some((kw) => candidate.includes(kw))) {
    return { type: 'read_all_messages' };
  }

  if (NEXT_MESSAGE_KEYWORDS.some((kw) => candidate === kw || candidate.includes(kw))) {
    return { type: 'next_message' };
  }

  if (PREVIOUS_MESSAGE_KEYWORDS.some((kw) => candidate === kw || candidate.includes(kw))) {
    return { type: 'previous_message' };
  }

  if (YES_WORDS.some((kw) => candidate === kw)) {
    return { type: 'confirm' };
  }

  if (NO_WORDS.some((kw) => candidate === kw)) {
    return { type: 'cancel' };
  }

  if (
    READ_MESSAGE_KEYWORDS.some((kw) => candidate.includes(kw)) ||
    candidate.includes('చదువు')
  ) {
    const senderQuery = extractMessageSenderQuery(candidate);
    if (senderQuery) {
      return { type: 'read_sender_message', senderQuery };
    }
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
    extractedQuery = stripTeluguSuffixes(extractedQuery);

    return {
      type: 'call',
      query: extractedQuery,
    };
  }

  return { type: 'unknown', rawText: rawTranscript.trim() };
}
