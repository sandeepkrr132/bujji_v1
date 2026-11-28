export interface PhraseCatalogEntry {
  key: string;
  filePath: string;
  teluguText: string;
  description: string;
}

/**
 * Complete list of pre-recorded audio phrase keys served from /public/audio/<key>.mp3
 * (URL path /audio/<key>.mp3). When a file is present, Bujji plays it directly;
 * otherwise Bujji falls back seamlessly to browser speechSynthesis.
 */
export const PHRASE_CATALOG: PhraseCatalogEntry[] = [
  {
    key: 'greeting_intro',
    filePath: 'public/audio/greeting_intro.mp3',
    teluguText: 'నమస్కారం! మీరు "అమ్మకి ఫోన్ చేయి" లేదా "మెసేజ్ చదువు" అని చెప్పవచ్చు.',
    description: 'Initial welcome prompt',
  },
  {
    key: 'welcome_prompt',
    filePath: 'public/audio/welcome_prompt.mp3',
    teluguText: 'నమస్కారం, నేను బుజ్జిని. ఫోన్ చేయాలా, మెసేజ్ చదవాలా? బీప్ వచ్చిన తర్వాత మాట్లాడండి.',
    description: 'Spoken on first tap anywhere on screen before auto-listening',
  },
  {
    key: 'anything_else',
    filePath: 'public/audio/anything_else.mp3',
    teluguText: 'ఇంకేమైనా కావాలా?',
    description: 'Asked after every completed action before listening again',
  },
  {
    key: 'tap_again_if_needed',
    filePath: 'public/audio/tap_again_if_needed.mp3',
    teluguText: 'అవసరమైతే మళ్ళీ నొక్కండి',
    description: 'Spoken when returning to idle after two silent rounds',
  },
  {
    key: 'ask_who_to_call',
    filePath: 'public/audio/ask_who_to_call.mp3',
    teluguText: 'ఎవరికి ఫోన్ చేయాలి?',
    description: 'Asked when user says Call without a contact or when no contact matches',
  },
  {
    key: 'ask_yes_or_no',
    filePath: 'public/audio/ask_yes_or_no.mp3',
    teluguText: 'అవునా, వద్దా?',
    description: 'Retry question when confirmation answer is unclear or silent',
  },
  {
    key: 'ask_first_or_second',
    filePath: 'public/audio/ask_first_or_second.mp3',
    teluguText: 'మొదటిది లేదా రెండోది?',
    description: 'Retry question for duplicate contacts or multiple phone numbers',
  },
  {
    key: 'confirm_yes_calling',
    filePath: 'public/audio/confirm_yes_calling.mp3',
    teluguText: 'సరే, ఫోన్ చేస్తున్నాను',
    description: 'Spoken when user confirms yes before opening dialer',
  },
  {
    key: 'confirm_no_cancelled',
    filePath: 'public/audio/confirm_no_cancelled.mp3',
    teluguText: 'సరే, ఫోన్ చేయలేదు',
    description: 'Spoken when user says no or cancels the call',
  },
  {
    key: 'unclear_cancelled',
    filePath: 'public/audio/unclear_cancelled.mp3',
    teluguText: 'స్పష్టంగా వినిపించలేదు. సరే, ఫోన్ చేయలేదు.',
    description: 'Spoken after second unclear/silent confirmation attempt',
  },
  {
    key: 'tap_big_button',
    filePath: 'public/audio/tap_big_button.mp3',
    teluguText: 'స్క్రీన్ మీద పెద్ద బటన్ నొక్కండి',
    description: 'Spoken when browser blocks auto-mic or tel: and full-screen buttons appear',
  },
  {
    key: 'unknown_command',
    filePath: 'public/audio/unknown_command.mp3',
    teluguText: 'క్షమించండి, నాకు అర్థం కాలేదు. "అమ్మకి ఫోన్ చేయి" లేదా "మెసేజ్ చదువు" అని చెప్పండి.',
    description: 'Spoken when command is unrecognized',
  },
  {
    key: 'unknown_contact',
    filePath: 'public/audio/unknown_contact.mp3',
    teluguText: 'ఆ పేరుతో కాంటాక్ట్ దొరకలేదు. దయచేసి కింద ఉన్న జాబితా నుండి ఎంచుకోండి.',
    description: 'Spoken when contact lookup fails after asking for name',
  },
  {
    key: 'missing_phone',
    filePath: 'public/audio/missing_phone.mp3',
    teluguText: 'ఈ కాంటాక్ట్‌కు ఫోన్ నంబర్ సేవ్ చేయబడలేదు. వేరే కాంటాక్ట్ ఎంచుకోండి.',
    description: 'Spoken when selected contact has no saved phone number',
  },
  {
    key: 'empty_transcript',
    filePath: 'public/audio/empty_transcript.mp3',
    teluguText: 'మీ మాట సరిగ్గా వినిపించలేదు. దయచేసి మైక్ నొక్కి మళ్ళీ చెప్పండి.',
    description: 'Spoken when microphone captures silence',
  },
  {
    key: 'no_messages',
    filePath: 'public/audio/no_messages.mp3',
    teluguText: 'చదవడానికి మెసేజ్‌లు ఏవీ లేవు. దయచేసి మీ మెసేజ్‌ను ఇక్కడ పేస్ట్ చేయండి.',
    description: 'Spoken when no messages are available to read',
  },
  {
    key: 'empty_message_content',
    filePath: 'public/audio/empty_message_content.mp3',
    teluguText: 'దయచేసి చదవడానికి ముందు మెసేజ్ టెక్స్ట్ రాయండి లేదా పేస్ట్ చేయండి.',
    description: 'Spoken when user tries to read an empty custom message',
  },
  {
    key: 'ask_read_next',
    filePath: 'public/audio/ask_read_next.mp3',
    teluguText: 'తర్వాతది చదవనా?',
    description: 'Asked automatically after reading a message when more messages remain',
  },
  {
    key: 'no_more_messages',
    filePath: 'public/audio/no_more_messages.mp3',
    teluguText: 'ఇంక మెసేజ్లు లేవు',
    description: 'Spoken when reaching the end of the message list',
  },
  {
    key: 'first_message_reached',
    filePath: 'public/audio/first_message_reached.mp3',
    teluguText: 'ఇదే మొదటి మెసేజ్. ముందువి ఏవీ లేవు.',
    description: 'Spoken when user asks for previous message at the first message',
  },
  {
    key: 'stopped_reading',
    filePath: 'public/audio/stopped_reading.mp3',
    teluguText: 'సరే, చదవడం ఆపేశాను.',
    description: 'Spoken when user declines reading the next message',
  },
  {
    key: 'no_phone_on_device',
    filePath: 'public/audio/no_phone_on_device.mp3',
    teluguText: 'ఈ పరికరంలో ఫోన్ లేదు, ఫోన్లో ప్రయత్నించండి',
    description: 'Spoken when tel: dialer cannot open on the current device (e.g. desktop)',
  },
  // Contact-specific confirmation phrases
  {
    key: 'confirm_call_contact-amma',
    filePath: 'public/audio/confirm_call_contact-amma.mp3',
    teluguText: 'అమ్మ, లక్ష్మి గారికి ఫోన్ చేయాలా?',
    description: 'Confirmation question for Amma (Lakshmi)',
  },
  {
    key: 'confirm_call_contact-nanna',
    filePath: 'public/audio/confirm_call_contact-nanna.mp3',
    teluguText: 'నాన్న, వెంకటేశ్వర రావు గారికి ఫోన్ చేయాలా?',
    description: 'Confirmation question for Nanna (Venkateswara Rao)',
  },
  {
    key: 'confirm_call_contact-wife',
    filePath: 'public/audio/confirm_call_contact-wife.mp3',
    teluguText: 'భార్య, పద్మ గారికి ఫోన్ చేయాలా?',
    description: 'Confirmation question for Wife (Padma)',
  },
  {
    key: 'confirm_call_contact-brother',
    filePath: 'public/audio/confirm_call_contact-brother.mp3',
    teluguText: 'అన్న, రవి గారికి ఫోన్ చేయాలా?',
    description: 'Confirmation question for Brother (Ravi)',
  },
  {
    key: 'confirm_call_contact-suresh-doctor',
    filePath: 'public/audio/confirm_call_contact-suresh-doctor.mp3',
    teluguText: 'కుటుంబ డాక్టర్, డా. సురేష్ గారికి ఫోన్ చేయాలా?',
    description: 'Confirmation question for Dr. Suresh',
  },
  {
    key: 'confirm_call_contact-suresh-neighbor',
    filePath: 'public/audio/confirm_call_contact-suresh-neighbor.mp3',
    teluguText: 'పక్కింటి వారు, సురేష్ (పక్కింటి) గారికి ఫోన్ చేయాలా?',
    description: 'Confirmation question for Suresh Neighbor',
  },
  {
    key: 'confirm_call_contact-sita',
    filePath: 'public/audio/confirm_call_contact-sita.mp3',
    teluguText: 'అక్క, సీత గారికి ఫోన్ చేయాలా?',
    description: 'Confirmation question for Sita',
  },
  {
    key: 'confirm_call_contact-ramesh',
    filePath: 'public/audio/confirm_call_contact-ramesh.mp3',
    teluguText: 'పాల వ్యాపారి, రమేష్ గారికి ఫోన్ చేయాలా?',
    description: 'Confirmation question for Ramesh',
  },
];

export const PHRASE_KEYS = {
  GREETING_INTRO: 'greeting_intro',
  WELCOME_PROMPT: 'welcome_prompt',
  ANYTHING_ELSE: 'anything_else',
  TAP_AGAIN_IF_NEEDED: 'tap_again_if_needed',
  ASK_WHO_TO_CALL: 'ask_who_to_call',
  ASK_YES_OR_NO: 'ask_yes_or_no',
  ASK_FIRST_OR_SECOND: 'ask_first_or_second',
  CONFIRM_YES_CALLING: 'confirm_yes_calling',
  CONFIRM_NO_CANCELLED: 'confirm_no_cancelled',
  UNCLEAR_CANCELLED: 'unclear_cancelled',
  TAP_BIG_BUTTON: 'tap_big_button',
  UNKNOWN_COMMAND: 'unknown_command',
  UNKNOWN_CONTACT: 'unknown_contact',
  MISSING_PHONE: 'missing_phone',
  EMPTY_TRANSCRIPT: 'empty_transcript',
  NO_MESSAGES: 'no_messages',
  EMPTY_MESSAGE_CONTENT: 'empty_message_content',
  ASK_READ_NEXT: 'ask_read_next',
  NO_MORE_MESSAGES: 'no_more_messages',
  FIRST_MESSAGE_REACHED: 'first_message_reached',
  STOPPED_READING: 'stopped_reading',
  NO_PHONE_ON_DEVICE: 'no_phone_on_device',
  confirmCallForContact: (contactId: string) => `confirm_call_${contactId}`,
} as const;

const audioAvailabilityCache = new Map<string, boolean>();
let activeAudioElement: HTMLAudioElement | null = null;
let activeAudioToken = 0;

function logAudioEvent(event: string, details?: Record<string, unknown>): void {
  const timestamp = new Date().toISOString();
  if (details) {
    console.info(`[Bujji Audio][${timestamp}] ${event}`, details);
  } else {
    console.info(`[Bujji Audio][${timestamp}] ${event}`);
  }
}

export function getAudioUrlForPhrase(phraseKey: string): string {
  return `/audio/${encodeURIComponent(phraseKey)}.mp3`;
}

async function checkPhraseAudioExists(phraseKey: string): Promise<boolean> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return false;
  }

  const cached = audioAvailabilityCache.get(phraseKey);
  if (cached !== undefined) {
    return cached;
  }

  try {
    const response = await fetch(getAudioUrlForPhrase(phraseKey), {
      method: 'HEAD',
      cache: 'no-store',
    });
    const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
    const exists =
      response.ok &&
      !contentType.includes('text/html') &&
      (contentType.includes('audio') || contentType.includes('octet-stream') || contentType === '');
    audioAvailabilityCache.set(phraseKey, exists);
    return exists;
  } catch {
    audioAvailabilityCache.set(phraseKey, false);
    return false;
  }
}

export function stopPhraseAudio(): void {
  activeAudioToken += 1;
  if (activeAudioElement) {
    logAudioEvent('cancel', { src: activeAudioElement.src });
    try {
      activeAudioElement.onplay = null;
      activeAudioElement.onended = null;
      activeAudioElement.onerror = null;
      activeAudioElement.pause();
      activeAudioElement.currentTime = 0;
    } catch {
      // Ignore audio cleanup errors
    }
    activeAudioElement = null;
  }
}

export interface PlayPhraseAudioCallbacks {
  onStart: () => void;
  onEnd: () => void;
  onFallback: () => void;
}

/**
 * Checks if /public/audio/<phraseKey>.mp3 exists and plays it.
 * Stops any active audio first, creates a fresh Audio object, resets currentTime = 0,
 * and calls load() before play(). Calls onFallback() if missing or unplayable.
 */
export function playPhraseAudioIfAvailable(
  phraseKey: string,
  callbacks: PlayPhraseAudioCallbacks,
): void {
  stopPhraseAudio();
  const token = activeAudioToken;

  void (async () => {
    const exists = await checkPhraseAudioExists(phraseKey);
    if (token !== activeAudioToken) return;

    if (!exists || typeof Audio === 'undefined') {
      callbacks.onFallback();
      return;
    }

    const audio = new Audio(getAudioUrlForPhrase(phraseKey));
    activeAudioElement = audio;

    let started = false;
    let settled = false;

    const finish = (useFallback: boolean) => {
      if (settled || token !== activeAudioToken) return;
      settled = true;
      if (activeAudioElement === audio) {
        activeAudioElement = null;
      }
      if (useFallback) {
        callbacks.onFallback();
      } else {
        callbacks.onEnd();
      }
    };

    audio.onplay = () => {
      if (token !== activeAudioToken) return;
      started = true;
      logAudioEvent('start', { phraseKey, src: audio.src });
      callbacks.onStart();
    };

    audio.onended = () => {
      logAudioEvent('end', { phraseKey });
      finish(false);
    };

    audio.onerror = () => {
      logAudioEvent('error', { phraseKey, started });
      audioAvailabilityCache.set(phraseKey, false);
      finish(!started);
    };

    try {
      audio.currentTime = 0;
      audio.load();
      await audio.play();
    } catch (err) {
      logAudioEvent('error', { phraseKey, started, reason: String(err) });
      finish(!started);
    }
  })();
}
