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
  rate?: number;
}

let pendingSpeakTimer: number | null = null;
let watchdogTimer: number | null = null;
let activeSessionToken = 0;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let phraseAudioActive = false;
let synthesisUnlocked = false;

export function isCurrentlySpeaking(): boolean {
  if (phraseAudioActive || activeUtterance !== null || pendingSpeakTimer !== null) {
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
  if (watchdogTimer !== null) {
    window.clearTimeout(watchdogTimer);
    watchdogTimer = null;
  }
}

export function unlockSpeechSynthesis(): void {
  if (synthesisUnlocked || !isSpeechSynthesisSupported()) return;
  try {
    const synth = window.speechSynthesis;
    if (synth.paused) {
      synth.resume();
    }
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
  activeUtterance = null;
  phraseAudioActive = false;
  stopPhraseAudio();
  if (isSpeechSynthesisSupported()) {
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
    } catch {
      // Ignore browser cancel exceptions
    }
  }
}

function speakViaSynthesis(
  options: SpeakOptions,
  availability: VoiceAvailability,
  sessionToken: number,
): void {
  const trimmed = options.text.trim();
  if (!trimmed) {
    options.onEnd?.();
    return;
  }

  if (!availability.synthesisSupported) {
    options.onError?.();
    return;
  }

  const synth = window.speechSynthesis;
  const voicesLoaded = synth.getVoices().length > 0;
  const wasBusy = synth.speaking || synth.pending;
  let settled = false;

  const finishOnce = (asError = false) => {
    if (settled || sessionToken !== activeSessionToken) return;
    settled = true;
    clearTimers();
    activeUtterance = null;
    if (asError) {
      options.onError?.();
    } else {
      options.onEnd?.();
    }
  };

  let spokenPayload = trimmed;
  const preferredLang = options.preferredLanguage ?? 'te';
  const selectedLang = (availability.selectedVoice?.lang ?? '').toLowerCase();

  if (preferredLang === 'te' && !availability.teluguVoiceAvailable && voicesLoaded) {
    if (selectedLang.startsWith('hi') && containsTeluguScript(trimmed)) {
      // Indian hi-IN voice reads 1-to-1 Devanagari mapping with authentic Indian/Telugu phonology
      spokenPayload = transliterateTeluguToDevanagari(trimmed);
    } else if (options.fallbackText?.trim()) {
      spokenPayload = options.fallbackText.trim();
    } else if (containsTeluguScript(trimmed)) {
      spokenPayload = transliterateTeluguToLatin(trimmed);
    }
  }

  const dispatchSpeak = () => {
    if (sessionToken !== activeSessionToken) return;

    try {
      if (synth.paused) {
        synth.resume();
      }

      const utterance = new SpeechSynthesisUtterance(spokenPayload);
      activeUtterance = utterance;

      if (availability.selectedVoice) {
        utterance.voice = availability.selectedVoice;
        utterance.lang = availability.selectedVoice.lang;
      } else {
        // When voices list hasn't loaded yet (e.g. Android WebView), request preferred language directly
        utterance.lang = preferredLang === 'en' ? 'en-IN' : 'te-IN';
      }

      const selectedNameLower = (availability.selectedVoice?.name ?? '').toLowerCase();
      utterance.volume = 1;
      utterance.rate = options.rate ?? (preferredLang === 'en' ? 0.92 : 0.8);
      utterance.pitch = isLikelyFemaleVoice(selectedNameLower) ? 1.02 : 1.06;

      let started = false;

      utterance.onstart = () => {
        if (sessionToken !== activeSessionToken) return;
        started = true;
        synthesisUnlocked = true;
        options.onStart?.();
      };

      utterance.onend = () => {
        finishOnce(false);
      };

      utterance.onerror = (event) => {
        if (event.error === 'interrupted' || event.error === 'canceled') {
          return;
        }
        finishOnce(true);
      };

      const maxWaitMs = Math.max(6000, Math.min(45000, spokenPayload.length * 220));
      watchdogTimer = window.setTimeout(() => {
        if (!started && isSpeechSynthesisSupported()) {
          try {
            if (synth.speaking || synth.pending) {
              synth.cancel();
            }
          } catch {
            // Ignore
          }
        }
        finishOnce(false);
      }, maxWaitMs);

      synth.speak(utterance);
      if (synth.paused) {
        synth.resume();
      }
    } catch {
      finishOnce(true);
    }
  };

  if (wasBusy) {
    pendingSpeakTimer = window.setTimeout(() => {
      pendingSpeakTimer = null;
      dispatchSpeak();
    }, 50);
  } else {
    dispatchSpeak();
  }
}

export function speakText(options: SpeakOptions): VoiceAvailability {
  const preferredLang = options.preferredLanguage ?? 'te';
  const availability = resolveVoiceAvailability(preferredLang);
  const trimmed = options.text.trim();

  if (!trimmed) {
    options.onEnd?.();
    return availability;
  }

  stopSpeaking();
  const sessionToken = activeSessionToken;

  if (preferredLang === 'te' && options.phraseKey) {
    phraseAudioActive = true;
    playPhraseAudioIfAvailable(options.phraseKey, {
      onStart: () => {
        if (sessionToken === activeSessionToken) {
          phraseAudioActive = true;
          options.onStart?.();
        }
      },
      onEnd: () => {
        if (sessionToken === activeSessionToken) {
          phraseAudioActive = false;
          options.onEnd?.();
        }
      },
      onFallback: () => {
        if (sessionToken === activeSessionToken) {
          phraseAudioActive = false;
          speakViaSynthesis(options, availability, sessionToken);
        }
      },
    });
    return availability;
  }

  speakViaSynthesis(options, availability, sessionToken);
  return availability;
}
