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
  piperAvailable?: boolean;
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

// Check if Piper TTS endpoint is available (set by server via window flag or health check)
let piperAvailable = false;
export function setPiperAvailable(available: boolean) {
  piperAvailable = available;
}
export function isPiperAvailable(): boolean {
  return piperAvailable;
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
  'google telugu',
  'google hindi',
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

let currentUtterance: SpeechSynthesisUtterance | null = null;
let isSpeakingFlag = false;
let phraseAudioActive = false;
let synthesisUnlocked = false;

function logSpeechEvent(
  event: 'start' | 'end' | 'error' | 'cancel',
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
  if (isSpeakingFlag || phraseAudioActive || currentUtterance !== null) {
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
  cancelSynthesisEngine('stopSpeaking');
  stopPhraseAudio();
}

function buildPayloadForVoice(
  trimmedText: string,
  options: SpeakOptions,
  voice: SpeechSynthesisVoice | null,
  voicesLoaded: boolean,
): string {
  const preferredLang = options.preferredLanguage ?? 'te';

  // If Telugu script detected, handle based on target language
  if (containsTeluguScript(trimmedText)) {
    if (preferredLang === 'te') {
      // Telugu mode: use Telugu script directly
      const selectedLang = (voice?.lang ?? '').toLowerCase();
      if (selectedLang.startsWith('te')) {
        return trimmedText;
      }
      if (voicesLoaded && voice && selectedLang.startsWith('hi')) {
        return transliterateTeluguToDevanagari(trimmedText);
      }
      // Telugu mode but non-Telugu voice - fallback to Latin transliteration
      return transliterateTeluguToLatin(trimmedText);
    }

    // English mode: transliterate Telugu to Latin for English TTS
    if (preferredLang === 'en') {
      return transliterateTeluguToLatin(trimmedText);
    }
  }

  // Non-Telugu text: return as-is
  if (preferredLang !== 'te') {
    return trimmedText;
  }

  const selectedLang = (voice?.lang ?? '').toLowerCase();
  if (selectedLang.startsWith('te')) {
    return trimmedText;
  }

  if (voicesLoaded && voice) {
    if (selectedLang.startsWith('hi')) {
      return transliterateTeluguToDevanagari(trimmedText);
    }
    if (!selectedLang.startsWith('te')) {
      if (options.fallbackText?.trim()) {
        return options.fallbackText.trim();
      }
    }
  }

  return trimmedText;
}

function selectBestVoice(preferredLang: 'te' | 'en'): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  const availability = resolveVoiceAvailability(preferredLang);
  return availability.selectedVoice;
}

export function speakText(options: SpeakOptions): VoiceAvailability {
  const preferredLang = options.preferredLanguage ?? 'te';
  const initialAvailability = resolveVoiceAvailability(preferredLang);
  initialAvailability.piperAvailable = isPiperAvailable();
  const trimmed = options.text.trim();

  if (!trimmed) {
    resetSpeakingState();
    options.onEnd?.();
    return initialAvailability;
  }

  // Always cancel any prior speech/audio and reset state before scheduling the new speak
  stopSpeaking();

  // Try Piper TTS first if available (offline, high quality)
  if (isPiperAvailable()) {
    isSpeakingFlag = true;
    speakViaPiper(trimmed, preferredLang, options);
    return initialAvailability;
  }

  // Try phrase audio first for Telugu
  if (preferredLang === 'te' && options.phraseKey) {
    phraseAudioActive = true;
    isSpeakingFlag = true;
    playPhraseAudioIfAvailable(options.phraseKey, {
      onStart: () => {
        phraseAudioActive = true;
        isSpeakingFlag = true;
        options.onStart?.();
      },
      onEnd: () => {
        resetSpeakingState();
        options.onEnd?.();
      },
      onFallback: () => {
        resetSpeakingState();
        speakViaSynthesis(options);
      },
    });
    return initialAvailability;
  }

  // Direct to browser synthesis
  speakViaSynthesis(options);
  return initialAvailability;
}

function speakViaSynthesis(options: SpeakOptions): void {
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

  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  const voicesLoaded = voices.length > 0;
  const preferredLang = options.preferredLanguage ?? 'te';
  const voice = selectBestVoice(preferredLang);
  const availability = resolveVoiceAvailability(preferredLang);

  options.onVoiceResolved?.(availability);

  const spokenPayload = buildPayloadForVoice(trimmed, options, voice, voicesLoaded);

  try {
    const utterance = new SpeechSynthesisUtterance(spokenPayload);
    currentUtterance = utterance;

    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = preferredLang === 'en' ? 'en-IN' : 'te-IN';
    }

    const selectedNameLower = (voice?.name ?? '').toLowerCase();
    utterance.volume = 1;
    utterance.rate = options.rate ?? (preferredLang === 'en' ? 0.92 : 0.8);
    utterance.pitch = isLikelyFemaleVoice(selectedNameLower) ? 1.02 : 1.06;

    utterance.onstart = () => {
      if (currentUtterance === utterance) {
        isSpeakingFlag = true;
      }
      synthesisUnlocked = true;
      logSpeechEvent('start', {
        voice: voice?.name ?? 'browser-default',
        lang: utterance.lang,
        rate: utterance.rate,
      });
      options.onStart?.();
    };

    utterance.onend = () => {
      if (currentUtterance === utterance) {
        resetSpeakingState();
      }
      logSpeechEvent('end', {
        voice: voice?.name ?? 'browser-default',
      });
      options.onEnd?.();
    };

    utterance.onerror = (event) => {
      if (currentUtterance === utterance) {
        resetSpeakingState();
      }
      logSpeechEvent('error', {
        error: event.error,
        voice: voice?.name ?? 'browser-default',
      });
      options.onError?.();
    };

    // Always resume in case browser speechSynthesis engine was left paused
    synth.resume();
    synth.speak(utterance);
    synth.resume();
  } catch (err) {
    resetSpeakingState();
    logSpeechEvent('error', { exception: String(err) });
    options.onError?.();
  }
}

function speakViaPiper(text: string, lang: 'te' | 'en', options: SpeakOptions): void {
  const voice = lang === 'te' ? 'te_IN' : 'en_US';
  const url = `/api/tts`;

  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, lang }),
  })
    .then((res) => {
      if (!res.ok) throw new Error(`Piper HTTP ${res.status}`);
      return res.arrayBuffer();
    })
    .then((arrayBuffer) => {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioCtx.decodeAudioData(arrayBuffer).then((buffer) => {
        const source = audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(audioCtx.destination);
        source.onended = () => {
          resetSpeakingState();
          options.onEnd?.();
        };
        source.start(0);
        options.onStart?.();
      });
    })
    .catch((err) => {
      console.warn('Piper TTS failed, falling back to browser:', err);
      // Fallback to browser synthesis
      speakViaSynthesis(options);
    });
}