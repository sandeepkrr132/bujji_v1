import type { ErrorCode } from '../types/bujji';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstanceLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((this: SpeechRecognitionInstanceLike, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognitionInstanceLike, ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((this: SpeechRecognitionInstanceLike, ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((this: SpeechRecognitionInstanceLike, ev: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export type RecognitionLocale = 'te-IN' | 'en-IN';

export interface VoiceRecognitionCallbacks {
  locale: RecognitionLocale;
  onStart?: () => void;
  onInterim?: (transcript: string) => void;
  onFinal: (transcript: string, alternatives: string[]) => void;
  onError: (errorCode: ErrorCode, detail?: string) => void;
  onEnd?: () => void;
}

export interface VoiceRecognitionSession {
  stop: () => void;
  abort: () => void;
}

function mapSpeechErrorToCode(error: string): ErrorCode {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'MIC_PERMISSION_DENIED';
    case 'no-speech':
      return 'EMPTY_TRANSCRIPT';
    case 'audio-capture':
    case 'network':
    case 'language-not-supported':
    default:
      return 'RECOGNITION_FAILED';
  }
}

function collectAlternatives(
  results: SpeechRecognitionEventLike['results'],
): { best: string; alternatives: string[]; isFinal: boolean } {
  const prefixParts: string[] = [];
  let finalAlternatives: string[] = [];
  let interimBest = '';
  let hasFinal = false;

  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    const primary = result[0]?.transcript?.trim() ?? '';

    if (result.isFinal) {
      hasFinal = true;
      const alts: string[] = [];
      for (let j = 0; j < result.length; j += 1) {
        const candidate = result[j]?.transcript?.trim();
        if (candidate && !alts.includes(candidate)) {
          alts.push(candidate);
        }
      }
      if (finalAlternatives.length === 0) {
        finalAlternatives = alts;
      } else {
        const prefix = prefixParts.join(' ');
        finalAlternatives = alts.map((a) => `${prefix} ${a}`.trim());
      }
      if (primary) {
        prefixParts.push(primary);
      }
    } else if (primary) {
      interimBest += ` ${primary}`;
    }
  }

  if (hasFinal) {
    const combinedBest = prefixParts.join(' ').trim();
    const deduped = Array.from(
      new Set([combinedBest, ...finalAlternatives].filter(Boolean)),
    );
    return {
      best: deduped[0] ?? '',
      alternatives: deduped.slice(0, 5),
      isFinal: true,
    };
  }

  const interim = interimBest.trim();
  return {
    best: interim,
    alternatives: interim ? [interim] : [],
    isFinal: false,
  };
}

export function startVoiceRecognition(
  callbacks: VoiceRecognitionCallbacks,
): VoiceRecognitionSession | null {
  const RecognitionCtor = getSpeechRecognitionConstructor();
  if (!RecognitionCtor) {
    callbacks.onError('SPEECH_RECOGNITION_UNAVAILABLE');
    return null;
  }

  let settled = false;
  let manuallyStopped = false;
  let latestTranscript = '';
  let latestAlternatives: string[] = [];

  const recognition = new RecognitionCtor();
  recognition.lang = callbacks.locale;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 5;

  recognition.onstart = () => {
    callbacks.onStart?.();
  };

  recognition.onresult = (event) => {
    const collected = collectAlternatives(event.results);
    latestTranscript = collected.best;
    latestAlternatives = collected.alternatives;

    if (collected.isFinal && collected.best) {
      settled = true;
      callbacks.onFinal(collected.best, collected.alternatives);
    } else if (collected.best) {
      callbacks.onInterim?.(collected.best);
    }
  };

  recognition.onerror = (event) => {
    if (event.error === 'aborted' && manuallyStopped) {
      settled = true;
      return;
    }
    settled = true;
    callbacks.onError(mapSpeechErrorToCode(event.error), event.error);
  };

  recognition.onend = () => {
    if (!settled) {
      if (latestTranscript.trim()) {
        settled = true;
        callbacks.onFinal(
          latestTranscript.trim(),
          latestAlternatives.length > 0 ? latestAlternatives : [latestTranscript.trim()],
        );
      } else if (!manuallyStopped) {
        callbacks.onError('EMPTY_TRANSCRIPT');
      }
    }
    callbacks.onEnd?.();
  };

  try {
    recognition.start();
  } catch (err) {
    callbacks.onError(
      'RECOGNITION_FAILED',
      err instanceof Error ? err.message : 'Unable to start microphone',
    );
    return null;
  }

  return {
    stop: () => {
      manuallyStopped = true;
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors if already ended
      }
    },
    abort: () => {
      manuallyStopped = true;
      try {
        recognition.abort();
      } catch {
        // Ignore abort errors if already ended
      }
    },
  };
}
