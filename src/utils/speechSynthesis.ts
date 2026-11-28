import { playPhraseAudioIfAvailable, stopPhraseAudio } from './phraseAudio';
import {
  containsTeluguScript,
  transliterateTeluguToDevanagari,
  transliterateTeluguToLatin,
} from './teluguPhonetics';

export interface VoiceAvailability {
  synthesisSupported: boolean;
  teluguVoiceAvailable: boolean;
  selectedVoice: SpeechSynthesisVoice | null;
  selectedVoiceName: string | null;
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

const FEMALE_VOICE_HINTS = [
  'female',
  'woman',
  'shruti',
  'chitra',
  'vani',
  'neerja',
  'veena',
  'lekha',
  'swara',
  'heera',
  'priya',
  'kavya',
  'kalpana',
  'samantha',
  'victoria',
  'karen',
  'zira',
  'jenny',
  'aria',
  'sonia',
  'libby',
  'hazel',
  'susan',
  'tessa',
  'serena',
  'google తెలుగు',
  'google हिन्दी',
  'google uk english female',
  'google us english',
];

const MALE_VOICE_HINTS = [
  'male',
  'mohan',
  'rishi',
  'prabhat',
  'madhur',
  'hemant',
  'ravi',
  'david',
  'mark',
  'george',
  'daniel',
  'alex',
  'fred',
];

function isLikelyFemaleVoice(nameLower: string): boolean {
  if (MALE_VOICE_HINTS.some((hint) => nameLower.includes(hint)) && !nameLower.includes('female')) {
    return false;
  }
  return FEMALE_VOICE_HINTS.some((hint) => nameLower.includes(hint));
}

function getGenderScoreAdjustment(nameLower: string): number {
  if (nameLower.includes('female') || nameLower.includes('woman')) return 45;
  if (isLikelyFemaleVoice(nameLower)) return 35;
  if (MALE_VOICE_HINTS.some((hint) => nameLower.includes(hint))) return -45;
  return 0;
}

function scoreTeluguVoice(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase();
  if (lang !== 'te-in' && !lang.startsWith('te')) return -1;

  const name = voice.name.toLowerCase();
  // Prefer te-IN voices, prioritizing Google, Natural, or Online and female voices
  let score = lang === 'te-in' ? 100 : 50;
  if (name.includes('google') || name.includes('natural') || name.includes('online')) {
    score += 40;
  }
  if (name.includes('microsoft')) {
    score += 15;
  }
  if (!voice.localService) {
    score += 10;
  }
  score += getGenderScoreAdjustment(name);
  if (name.includes('espeak')) {
    score -= 50;
  }
  return score;
}

function scoreFallbackVoice(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase();
  const name = voice.name.toLowerCase();

  // Prefer Indian regional / Indian English female voices over American English
  if (lang === 'hi-in' || lang.startsWith('hi')) {
    let score = 150;
    if (name.includes('google') || name.includes('natural') || name.includes('online')) {
      score += 25;
    }
    score += getGenderScoreAdjustment(name);
    if (name.includes('espeak')) {
      score -= 60;
    }
    return score;
  }

  if (lang === 'en-in') {
    let score = 125;
    if (name.includes('google') || name.includes('natural') || name.includes('online')) {
      score += 20;
    }
    score += getGenderScoreAdjustment(name);
    return score;
  }

  if (lang.startsWith('en-')) {
    let score = lang === 'en-gb' ? 95 : lang === 'en-us' ? 85 : 80;
    if (name.includes('google') || name.includes('natural') || name.includes('online')) {
      score += 15;
    }
    score += getGenderScoreAdjustment(name);
    if (name.includes('espeak')) {
      score -= 40;
    }
    return score;
  }

  if (voice.default && lang.startsWith('en')) {
    return 75 + getGenderScoreAdjustment(name);
  }
  return -1;
}

function scoreEnglishVoice(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase();
  const name = voice.name.toLowerCase();

  if (lang === 'en-in') {
    let score = 150;
    if (name.includes('google') || name.includes('natural') || name.includes('online')) {
      score += 30;
    }
    score += getGenderScoreAdjustment(name);
    if (name.includes('espeak')) score -= 60;
    return score;
  }

  if (lang.startsWith('en-')) {
    let score = lang === 'en-gb' ? 110 : lang === 'en-us' ? 100 : 90;
    if (name.includes('google') || name.includes('natural') || name.includes('online')) {
      score += 20;
    }
    score += getGenderScoreAdjustment(name);
    if (name.includes('espeak')) score -= 50;
    return score;
  }

  if (voice.default && lang.startsWith('en')) {
    return 80 + getGenderScoreAdjustment(name);
  }
  return -1;
}

export function resolveVoiceAvailability(
  preferredLanguage: 'te' | 'en' = 'te',
): VoiceAvailability {
  if (!isSpeechSynthesisSupported()) {
    return {
      synthesisSupported: false,
      teluguVoiceAvailable: false,
      selectedVoice: null,
      selectedVoiceName: null,
    };
  }

  const voices = window.speechSynthesis.getVoices();
  const teluguCandidates = voices
    .map((v) => ({ voice: v, score: scoreTeluguVoice(v) }))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score);

  if (preferredLanguage === 'en') {
    const englishCandidates = voices
      .map((v) => ({ voice: v, score: scoreEnglishVoice(v) }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => b.score - a.score);

    const englishVoice =
      englishCandidates[0]?.voice ??
      voices.find((v) => v.default) ??
      null;

    return {
      synthesisSupported: true,
      teluguVoiceAvailable: teluguCandidates.length > 0,
      selectedVoice: englishVoice,
      selectedVoiceName: englishVoice ? englishVoice.name : null,
    };
  }

  if (teluguCandidates.length > 0) {
    const bestTelugu = teluguCandidates[0].voice;
    return {
      synthesisSupported: true,
      teluguVoiceAvailable: true,
      selectedVoice: bestTelugu,
      selectedVoiceName: bestTelugu.name,
    };
  }

  const fallbackCandidates = voices
    .map((v) => ({ voice: v, score: scoreFallbackVoice(v) }))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => b.score - a.score);

  const fallbackVoice =
    fallbackCandidates[0]?.voice ??
    voices.find((v) => v.default && v.lang.toLowerCase().startsWith('en')) ??
    null;

  return {
    synthesisSupported: true,
    teluguVoiceAvailable: false,
    selectedVoice: fallbackVoice,
    selectedVoiceName: fallbackVoice ? fallbackVoice.name : null,
  };
}

export interface SpeakOptions {
  text: string;
  phraseKey?: string;
  fallbackText?: string;
  preferredLanguage?: 'te' | 'en';
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
  onVoiceResolved?: (availability: VoiceAvailability) => void;
  rate?: number;
}

const PRE_SPEAK_CANCEL_DELAY_MS = 100;
const START_TIMEOUT_MS = 1500;
const VOICES_CHANGED_WAIT_MS = 600;

let pendingSpeakTimer: number | null = null;
let startTimeoutTimer: number | null = null;
let watchdogTimer: number | null = null;
let voicesWaitCleanup: (() => void) | null = null;
let activeSessionToken = 0;
// Module-level reference prevents Chrome from garbage-collecting active utterances before onend fires.
let currentUtterance: SpeechSynthesisUtterance | null = null;
let isSpeakingFlag = false;
let phraseAudioActive = false;
let synthesisUnlocked = false;

type RetryStage = 'primary' | 'primary_retry' | 'default_te_in' | 'default_voice';

function logSpeechEvent(
  event: 'start' | 'end' | 'error' | 'cancel' | 'retry' | 'voiceschanged',
  details?: Record<string, unknown>,
): void {
  const timestamp = new Date().toISOString();
  const message = `[Bujji TTS][${timestamp}] ${event}`;
  if (event === 'error') {
    console.warn(message, details ?? '');
  } else if (details) {
    console.info(message, details);
  } else {
    console.info(message);
  }
}

export function isCurrentlySpeaking(): boolean {
  if (
    isSpeakingFlag ||
    phraseAudioActive ||
    currentUtterance !== null ||
    pendingSpeakTimer !== null
  ) {
    return true;
  }
  if (isSpeechSynthesisSupported()) {
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        return true;
      }
    } catch {
      // Ignore synthesis inspection errors
    }
  }
  return false;
}

function clearTimers(): void {
  if (pendingSpeakTimer !== null) {
    window.clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  if (startTimeoutTimer !== null) {
    window.clearTimeout(startTimeoutTimer);
    startTimeoutTimer = null;
  }
  if (watchdogTimer !== null) {
    window.clearTimeout(watchdogTimer);
    watchdogTimer = null;
  }
  if (voicesWaitCleanup) {
    voicesWaitCleanup();
    voicesWaitCleanup = null;
  }
}

function resetSpeakingState(): void {
  isSpeakingFlag = false;
  phraseAudioActive = false;
  currentUtterance = null;
}

function cancelSynthesisEngine(reason: string): void {
  resetSpeakingState();
  if (!isSpeechSynthesisSupported()) return;
  logSpeechEvent('cancel', { reason });
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser cancel exceptions
  }
}

export function unlockSpeechSynthesis(): void {
  if (synthesisUnlocked || !isSpeechSynthesisSupported()) return;
  try {
    const synth = window.speechSynthesis;
    synth.resume();
    const silentWarmup = new SpeechSynthesisUtterance(' ');
    silentWarmup.volume = 0;
    silentWarmup.rate = 10;
    synth.speak(silentWarmup);
    synthesisUnlocked = true;
  } catch {
    // Ignore warmup failures on restricted browsers
  }
}

export function stopSpeaking(): void {
  activeSessionToken += 1;
  clearTimers();
  stopPhraseAudio();
  cancelSynthesisEngine('stopSpeaking');
}

function waitForVoicesThenRun(
  sessionToken: number,
  callback: () => void,
): void {
  if (!isSpeechSynthesisSupported()) {
    callback();
    return;
  }

  const synth = window.speechSynthesis;
  if (synth.getVoices().length > 0) {
    callback();
    return;
  }

  let finished = false;
  let waitTimer: number | null = null;

  const cleanup = () => {
    if ('removeEventListener' in synth) {
      synth.removeEventListener('voiceschanged', handleVoicesChanged);
    }
    if (waitTimer !== null) {
      window.clearTimeout(waitTimer);
      waitTimer = null;
    }
    if (voicesWaitCleanup === cleanup) {
      voicesWaitCleanup = null;
    }
  };

  const complete = (source: 'voiceschanged' | 'timeout') => {
    if (finished) return;
    finished = true;
    cleanup();
    if (sessionToken !== activeSessionToken) return;
    if (source === 'voiceschanged') {
      logSpeechEvent('voiceschanged', { count: synth.getVoices().length });
    }
    callback();
  };

  const handleVoicesChanged = () => {
    if (synth.getVoices().length > 0) {
      complete('voiceschanged');
    }
  };

  voicesWaitCleanup = cleanup;
  if ('addEventListener' in synth) {
    synth.addEventListener('voiceschanged', handleVoicesChanged);
  }
  waitTimer = window.setTimeout(() => complete('timeout'), VOICES_CHANGED_WAIT_MS);
}

function selectVoiceForStage(
  stage: RetryStage,
  preferredLang: 'te' | 'en',
): {
  availability: VoiceAvailability;
  voice: SpeechSynthesisVoice | null;
  lang: string;
} {
  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  const availability = resolveVoiceAvailability(preferredLang);

  if (stage === 'primary' || stage === 'primary_retry') {
    return {
      availability,
      voice: availability.selectedVoice,
      lang:
        availability.selectedVoice?.lang ??
        (preferredLang === 'en' ? 'en-IN' : 'te-IN'),
    };
  }

  if (stage === 'default_te_in') {
    const defaultTe =
      voices.find((v) => v.lang.toLowerCase() === 'te-in' && v.default) ??
      voices.find((v) => v.lang.toLowerCase() === 'te-in') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('te')) ??
      null;
    return {
      availability,
      voice: defaultTe,
      lang: defaultTe?.lang ?? 'te-IN',
    };
  }

  // stage === 'default_voice'
  const triedTeVoice =
    voices.find((v) => v.lang.toLowerCase() === 'te-in' && v.default) ??
    voices.find((v) => v.lang.toLowerCase() === 'te-in') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('te')) ??
    null;
  const distinctDefault = voices.find((v) => v.default && v !== triedTeVoice) ?? null;
  const browserDefaultVoice = distinctDefault ?? (triedTeVoice ? null : voices.find((v) => v.default) ?? null);
  return {
    availability,
    voice: browserDefaultVoice,
    lang:
      browserDefaultVoice?.lang ??
      (preferredLang === 'en' ? 'en-IN' : 'en-US'),
  };
}

function buildPayloadForVoice(
  trimmedText: string,
  options: SpeakOptions,
  stage: RetryStage,
  voice: SpeechSynthesisVoice | null,
  voicesLoaded: boolean,
): string {
  const preferredLang = options.preferredLanguage ?? 'te';
  if (preferredLang !== 'te') {
    return trimmedText;
  }

  if (stage === 'default_te_in') {
    return trimmedText;
  }

  const selectedLang = (voice?.lang ?? '').toLowerCase();
  if (selectedLang.startsWith('te')) {
    return trimmedText;
  }

  if (voicesLoaded && voice) {
    if (selectedLang.startsWith('hi') && containsTeluguScript(trimmedText)) {
      return transliterateTeluguToDevanagari(trimmedText);
    }
    if (!selectedLang.startsWith('te')) {
      if (options.fallbackText?.trim()) {
        return options.fallbackText.trim();
      }
      if (containsTeluguScript(trimmedText)) {
        return transliterateTeluguToLatin(trimmedText);
      }
    }
  }

  return trimmedText;
}

function nextRetryStage(stage: RetryStage): RetryStage | null {
  switch (stage) {
    case 'primary':
      return 'primary_retry';
    case 'primary_retry':
      return 'default_te_in';
    case 'default_te_in':
      return 'default_voice';
    case 'default_voice':
    default:
      return null;
  }
}

function speakViaSynthesis(
  options: SpeakOptions,
  sessionToken: number,
  stage: RetryStage = 'primary',
): void {
  const trimmed = options.text.trim();
  if (!trimmed) {
    resetSpeakingState();
    options.onEnd?.();
    return;
  }

  if (!isSpeechSynthesisSupported()) {
    resetSpeakingState();
    logSpeechEvent('error', { reason: 'speechSynthesis unsupported' });
    options.onError?.();
    return;
  }

  if (sessionToken !== activeSessionToken) return;

  const synth = window.speechSynthesis;

  const runAfterVoicesReady = () => {
    if (sessionToken !== activeSessionToken) return;

    const preferredLang = options.preferredLanguage ?? 'te';
    const voices = synth.getVoices();
    const voicesLoaded = voices.length > 0;
    const selection = selectVoiceForStage(stage, preferredLang);
    options.onVoiceResolved?.(selection.availability);

    const spokenPayload = buildPayloadForVoice(
      trimmed,
      options,
      stage,
      selection.voice,
      voicesLoaded,
    );

    let attemptSettled = false;
    let started = false;

    const clearAttemptTimers = () => {
      if (startTimeoutTimer !== null) {
        window.clearTimeout(startTimeoutTimer);
        startTimeoutTimer = null;
      }
      if (watchdogTimer !== null) {
        window.clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
    };

    const retryNextStage = (reason: string) => {
      if (attemptSettled || sessionToken !== activeSessionToken) return;
      attemptSettled = true;
      clearAttemptTimers();
      cancelSynthesisEngine(`retry_${stage}_${reason}`);

      const nextStage = nextRetryStage(stage);
      if (!nextStage) {
        logSpeechEvent('error', { stage, reason: 'all_retries_exhausted' });
        options.onError?.();
        return;
      }

      logSpeechEvent('retry', { fromStage: stage, toStage: nextStage, reason });
      pendingSpeakTimer = window.setTimeout(() => {
        pendingSpeakTimer = null;
        speakViaSynthesis(options, sessionToken, nextStage);
      }, PRE_SPEAK_CANCEL_DELAY_MS);
    };

    try {
      const utterance = new SpeechSynthesisUtterance(spokenPayload);
      currentUtterance = utterance;

      if (selection.voice) {
        utterance.voice = selection.voice;
        utterance.lang = selection.voice.lang;
      } else {
        utterance.lang = selection.lang;
      }

      const selectedNameLower = (selection.voice?.name ?? '').toLowerCase();
      utterance.volume = 1;
      utterance.rate = options.rate ?? (preferredLang === 'en' ? 0.92 : 0.8);
      utterance.pitch = isLikelyFemaleVoice(selectedNameLower) ? 1.02 : 1.06;

      utterance.onstart = () => {
        if (currentUtterance === utterance) {
          isSpeakingFlag = true;
        }
        if (attemptSettled || sessionToken !== activeSessionToken) return;
        started = true;
        synthesisUnlocked = true;
        if (startTimeoutTimer !== null) {
          window.clearTimeout(startTimeoutTimer);
          startTimeoutTimer = null;
        }
        logSpeechEvent('start', {
          stage,
          voice: selection.voice?.name ?? 'browser-default',
          lang: utterance.lang,
          rate: utterance.rate,
        });
        options.onStart?.();
      };

      utterance.onend = () => {
        if (currentUtterance === utterance) {
          resetSpeakingState();
        }
        if (attemptSettled || sessionToken !== activeSessionToken) return;
        attemptSettled = true;
        clearAttemptTimers();
        logSpeechEvent('end', {
          stage,
          voice: selection.voice?.name ?? 'browser-default',
        });
        options.onEnd?.();
      };

      utterance.onerror = (event) => {
        if (currentUtterance === utterance) {
          resetSpeakingState();
        }
        logSpeechEvent('error', {
          stage,
          error: event.error,
          started,
          voice: selection.voice?.name ?? 'browser-default',
        });

        if (sessionToken !== activeSessionToken) return;
        if (event.error === 'interrupted' || event.error === 'canceled') {
          if (!attemptSettled) {
            attemptSettled = true;
            clearAttemptTimers();
            options.onEnd?.();
          }
          return;
        }

        if (!started) {
          retryNextStage(`onerror_${event.error}`);
          return;
        }

        if (!attemptSettled) {
          attemptSettled = true;
          clearAttemptTimers();
          options.onError?.();
        }
      };

      // 1.5s start timeout: if browser never fires onstart, cancel and walk retry ladder
      startTimeoutTimer = window.setTimeout(() => {
        startTimeoutTimer = null;
        if (!started && !attemptSettled && sessionToken === activeSessionToken) {
          retryNextStage('start_timeout_1500ms');
        }
      }, START_TIMEOUT_MS);

      const maxWaitMs = Math.max(8000, Math.min(45000, spokenPayload.length * 240));
      watchdogTimer = window.setTimeout(() => {
        watchdogTimer = null;
        if (attemptSettled || sessionToken !== activeSessionToken) return;
        attemptSettled = true;
        clearAttemptTimers();
        cancelSynthesisEngine('watchdog_timeout');
        options.onEnd?.();
      }, maxWaitMs);

      isSpeakingFlag = true;
      // Always resume in case browser speechSynthesis engine was left paused
      synth.resume();
      synth.speak(utterance);
      synth.resume();
    } catch (err) {
      resetSpeakingState();
      logSpeechEvent('error', { stage, exception: String(err) });
      if (!started) {
        retryNextStage('speak_exception');
      } else if (!attemptSettled && sessionToken === activeSessionToken) {
        attemptSettled = true;
        clearAttemptTimers();
        options.onError?.();
      }
    }
  };

  waitForVoicesThenRun(sessionToken, runAfterVoicesReady);
}

export function speakText(options: SpeakOptions): VoiceAvailability {
  const preferredLang = options.preferredLanguage ?? 'te';
  const initialAvailability = resolveVoiceAvailability(preferredLang);
  const trimmed = options.text.trim();

  if (!trimmed) {
    resetSpeakingState();
    options.onEnd?.();
    return initialAvailability;
  }

  // Always cancel any prior speech/audio and reset state before scheduling the new speak
  stopSpeaking();
  const sessionToken = activeSessionToken;

  if (preferredLang === 'te' && options.phraseKey) {
    phraseAudioActive = true;
    isSpeakingFlag = true;
    playPhraseAudioIfAvailable(options.phraseKey, {
      onStart: () => {
        if (sessionToken === activeSessionToken) {
          phraseAudioActive = true;
          isSpeakingFlag = true;
          options.onStart?.();
        }
      },
      onEnd: () => {
        if (sessionToken === activeSessionToken) {
          resetSpeakingState();
          options.onEnd?.();
        }
      },
      onFallback: () => {
        if (sessionToken === activeSessionToken) {
          resetSpeakingState();
          cancelSynthesisEngine('before_phrase_fallback');
          pendingSpeakTimer = window.setTimeout(() => {
            pendingSpeakTimer = null;
            speakViaSynthesis(options, sessionToken, 'primary');
          }, PRE_SPEAK_CANCEL_DELAY_MS);
        }
      },
    });
    return initialAvailability;
  }

  // Wait ~100ms after speechSynthesis.cancel() before speaking
  pendingSpeakTimer = window.setTimeout(() => {
    pendingSpeakTimer = null;
    speakViaSynthesis(options, sessionToken, 'primary');
  }, PRE_SPEAK_CANCEL_DELAY_MS);

  return initialAvailability;
}
