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
  onaudiostart: ((this: SpeechRecognitionInstanceLike, ev: Event) => void) | null;
  onspeechstart: ((this: SpeechRecognitionInstanceLike, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognitionInstanceLike, ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((this: SpeechRecognitionInstanceLike, ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((this: SpeechRecognitionInstanceLike, ev: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstanceLike;

const SILENCE_FINALIZE_MS = 1500;
const MAX_SILENT_AUTO_RESTARTS = 1;

export type MicPermissionStatus = 'granted' | 'denied' | 'unsupported';

let micPermissionPromise: Promise<MicPermissionStatus> | null = null;
let sharedAudioContext: AudioContext | null = null;
let cachedBeepWavDataUri: string | null = null;
let sharedBeepAudio: HTMLAudioElement | null = null;
let beepAudioUnlocked = false;
let beepUnlockInFlight = false;
let beepRequestedDuringUnlock = false;

function logSpeechEvent(
  eventName: string,
  detail?: Record<string, unknown>,
): void {
  const timestamp = new Date().toISOString();
  if (eventName === 'onerror') {
    console.warn(`[Bujji Speech][${timestamp}] ${eventName}`, detail ?? {});
  } else {
    console.info(`[Bujji Speech][${timestamp}] ${eventName}`, detail ?? {});
  }
}

function getBeepWavDataUri(): string {
  if (cachedBeepWavDataUri) return cachedBeepWavDataUri;

  const sampleRate = 22050;
  const durationSeconds = 0.2;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    let freq = 0;
    let env = 0;

    if (t < 0.085) {
      freq = 784; // G5
      const fadeIn = Math.min(1, t / 0.008);
      const fadeOut = Math.min(1, (0.085 - t) / 0.01);
      env = Math.min(fadeIn, fadeOut);
    } else if (t >= 0.095 && t < 0.2) {
      freq = 1046.5; // C6
      const localT = t - 0.095;
      const fadeIn = Math.min(1, localT / 0.008);
      const fadeOut = Math.min(1, (0.2 - t) / 0.02);
      env = Math.min(fadeIn, fadeOut);
    }

    const sample =
      freq > 0 ? Math.sin(2 * Math.PI * freq * t) * env * 0.72 : 0;
    view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  cachedBeepWavDataUri = `data:audio/wav;base64,${btoa(binary)}`;
  return cachedBeepWavDataUri;
}

function getOrCreateBeepAudio(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  if (!sharedBeepAudio) {
    sharedBeepAudio = new Audio(getBeepWavDataUri());
    sharedBeepAudio.preload = 'auto';
  }
  return sharedBeepAudio;
}

async function playWebAudioBeep(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioCtx();
    }
    const ctx = sharedAudioContext;
    if (ctx.state !== 'running') {
      await ctx.resume();
    }

    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(784, now);
    oscillator.frequency.setValueAtTime(1046.5, now + 0.095);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.55, now + 0.01);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.085);
    gain.gain.setValueAtTime(0.001, now + 0.095);
    gain.gain.linearRampToValueAtTime(0.55, now + 0.105);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.21);
    logSpeechEvent('beep', { method: 'webaudio' });
  } catch {
    // Ignore audio beep errors on unsupported browsers
  }
}

function playAudioElementBeep(): void {
  const audio = getOrCreateBeepAudio();
  if (!audio) {
    void playWebAudioBeep();
    return;
  }

  try {
    audio.pause();
    audio.currentTime = 0;
  } catch {
    // Ignore rewind errors before playback
  }
  audio.muted = false;
  audio.volume = 0.85;

  const playPromise = audio.play();
  if (playPromise && typeof playPromise.then === 'function') {
    playPromise
      .then(() => {
        beepAudioUnlocked = true;
        logSpeechEvent('beep', { method: 'wav_audio' });
      })
      .catch(() => {
        void playWebAudioBeep();
      });
  } else {
    logSpeechEvent('beep', { method: 'wav_audio_sync' });
  }
}

export function unlockListeningBeep(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      if (!sharedAudioContext) {
        sharedAudioContext = new AudioCtx();
      }
      if (sharedAudioContext.state === 'suspended') {
        void sharedAudioContext.resume();
      }
      // Play a 1-frame silent buffer inside the user gesture to fully unlock Web Audio
      const silentBuffer = sharedAudioContext.createBuffer(1, 1, 22050);
      const source = sharedAudioContext.createBufferSource();
      source.buffer = silentBuffer;
      source.connect(sharedAudioContext.destination);
      source.start(0);
    }
  } catch {
    // Ignore AudioContext restrictions
  }

  const audio = getOrCreateBeepAudio();
  if (audio && !beepAudioUnlocked && !beepUnlockInFlight) {
    beepUnlockInFlight = true;
    beepRequestedDuringUnlock = false;
    try {
      audio.muted = true;
      audio.volume = 0;
      audio.currentTime = 0;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          beepAudioUnlocked = true;
          beepUnlockInFlight = false;
          if (beepRequestedDuringUnlock) {
            beepRequestedDuringUnlock = false;
            playAudioElementBeep();
          } else {
            audio.pause();
            audio.currentTime = 0;
            audio.muted = false;
          }
        }).catch(() => {
          beepUnlockInFlight = false;
          if (beepRequestedDuringUnlock) {
            beepRequestedDuringUnlock = false;
            void playWebAudioBeep();
          }
        });
      } else {
        beepAudioUnlocked = true;
        beepUnlockInFlight = false;
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
      }
    } catch {
      beepUnlockInFlight = false;
    }
  }
}

export function playListeningStartBeep(): void {
  if (typeof window === 'undefined') return;
  if (beepUnlockInFlight) {
    beepRequestedDuringUnlock = true;
    return;
  }
  playAudioElementBeep();
}

/**
 * Requests microphone permission once via getUserMedia and immediately stops tracks
 * so the browser permission dialog does not consume the first SpeechRecognition attempt.
 */
export function ensureMicPermissionOnce(): Promise<MicPermissionStatus> {
  if (micPermissionPromise) {
    return micPermissionPromise;
  }

  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    micPermissionPromise = Promise.resolve('unsupported');
    return micPermissionPromise;
  }

  micPermissionPromise = navigator.mediaDevices
    .getUserMedia({ audio: true })
    .then((stream) => {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop failures
        }
      });
      logSpeechEvent('getUserMedia_permission', { status: 'granted' });
      return 'granted' as const;
    })
    .catch((err: unknown) => {
      const name = err instanceof Error ? err.name : String(err);
      logSpeechEvent('getUserMedia_permission', { status: 'denied', error: name });
      if (
        name === 'NotAllowedError' ||
        name === 'PermissionDeniedError' ||
        name === 'SecurityError'
      ) {
        return 'denied' as const;
      }
      return 'unsupported' as const;
    });

  return micPermissionPromise;
}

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
  const finalizedPrefixParts: string[] = [];
  let lastFinalAlternatives: string[] = [];
  const interimParts: string[] = [];
  let hasAnyFinal = false;

  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    const primary = result[0]?.transcript?.trim() ?? '';

    if (result.isFinal) {
      hasAnyFinal = true;
      const alts: string[] = [];
      for (let j = 0; j < result.length; j += 1) {
        const candidate = result[j]?.transcript?.trim();
        if (candidate && !alts.includes(candidate)) {
          alts.push(candidate);
        }
      }

      if (lastFinalAlternatives.length === 0) {
        lastFinalAlternatives = alts;
      } else {
        const priorBest = finalizedPrefixParts.join(' ');
        lastFinalAlternatives = alts.map((a) => `${priorBest} ${a}`.trim());
      }

      if (primary) {
        finalizedPrefixParts.push(primary);
      }
    } else if (primary) {
      interimParts.push(primary);
    }
  }

  const finalizedText = finalizedPrefixParts.join(' ').trim();
  const interimText = interimParts.join(' ').trim();
  const combinedBest = [finalizedText, interimText].filter(Boolean).join(' ').trim();

  if (!combinedBest) {
    return { best: '', alternatives: [], isFinal: false };
  }

  const combinedAlternatives = hasAnyFinal
    ? Array.from(
        new Set(
          [
            combinedBest,
            ...lastFinalAlternatives.map((alt) =>
              interimText ? `${alt} ${interimText}`.trim() : alt,
            ),
          ].filter(Boolean),
        ),
      )
    : [combinedBest];

  return {
    best: combinedBest,
    alternatives: combinedAlternatives.slice(0, 5),
    isFinal: hasAnyFinal && interimText.length === 0,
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
  let hasNotifiedStart = false;
  let silentRetryCount = 0;
  let currentRecognition: SpeechRecognitionInstanceLike | null = null;
  let silenceTimer: number | null = null;
  let retryTimer: number | null = null;
  let latestTranscript = '';
  let latestAlternatives: string[] = [];

  const clearSilenceTimer = () => {
    if (silenceTimer !== null) {
      window.clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  };

  const clearRetryTimer = () => {
    if (retryTimer !== null) {
      window.clearTimeout(retryTimer);
      retryTimer = null;
    }
  };

  const finalizeWithResult = () => {
    if (settled || manuallyStopped) return;
    const text = latestTranscript.trim();
    if (!text) return;

    settled = true;
    clearSilenceTimer();
    clearRetryTimer();

    const alts = latestAlternatives.length > 0 ? latestAlternatives : [text];
    if (currentRecognition) {
      try {
        currentRecognition.stop();
      } catch {
        // Ignore stop errors if already ended
      }
    }

    callbacks.onFinal(text, alts);
    callbacks.onEnd?.();
  };

  const scheduleSilenceFinalize = () => {
    clearSilenceTimer();
    silenceTimer = window.setTimeout(() => {
      silenceTimer = null;
      finalizeWithResult();
    }, SILENCE_FINALIZE_MS);
  };

  const attemptSilentRestart = (reason: string): boolean => {
    if (settled || manuallyStopped) return false;
    if (silentRetryCount >= MAX_SILENT_AUTO_RESTARTS) return false;

    silentRetryCount += 1;
    logSpeechEvent('auto_restart', {
      reason,
      nextAttempt: silentRetryCount,
      locale: callbacks.locale,
    });

    clearSilenceTimer();
    clearRetryTimer();
    retryTimer = window.setTimeout(() => {
      retryTimer = null;
      if (!settled && !manuallyStopped) {
        startAttempt(silentRetryCount);
      }
    }, 80);
    return true;
  };

  const startAttempt = (attempt: number) => {
    if (settled || manuallyStopped) return;

    const recognition = new RecognitionCtor();
    currentRecognition = recognition;
    recognition.lang = callbacks.locale;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;

    let attemptHandledError = false;

    recognition.onstart = () => {
      logSpeechEvent('onstart', { locale: callbacks.locale, attempt });
      if (!hasNotifiedStart && !settled && !manuallyStopped) {
        hasNotifiedStart = true;
        playListeningStartBeep();
        callbacks.onStart?.();
      }
    };

    recognition.onaudiostart = () => {
      logSpeechEvent('onaudiostart', { locale: callbacks.locale, attempt });
    };

    recognition.onspeechstart = () => {
      logSpeechEvent('onspeechstart', { locale: callbacks.locale, attempt });
      if (latestTranscript.trim()) {
        scheduleSilenceFinalize();
      }
    };

    recognition.onresult = (event) => {
      if (settled || manuallyStopped) return;
      const collected = collectAlternatives(event.results);
      logSpeechEvent('onresult', {
        locale: callbacks.locale,
        attempt,
        best: collected.best,
        isFinal: collected.isFinal,
        alternatives: collected.alternatives,
      });

      if (collected.best) {
        latestTranscript = collected.best;
        latestAlternatives = collected.alternatives;
        callbacks.onInterim?.(collected.best);
        // Wait ~1.5s of silence after the last recognized speech before finalizing
        scheduleSilenceFinalize();
      }
    };

    recognition.onerror = (event) => {
      logSpeechEvent('onerror', {
        locale: callbacks.locale,
        attempt,
        error: event.error,
        message: event.message,
      });

      if (settled || manuallyStopped) return;
      if (event.error === 'aborted' && manuallyStopped) {
        settled = true;
        return;
      }

      attemptHandledError = true;

      if (event.error === 'no-speech') {
        if (latestTranscript.trim()) {
          finalizeWithResult();
          return;
        }
        if (attemptSilentRestart('no-speech')) {
          return;
        }
      }

      settled = true;
      clearSilenceTimer();
      clearRetryTimer();
      callbacks.onError(mapSpeechErrorToCode(event.error), event.error);
      callbacks.onEnd?.();
    };

    recognition.onend = () => {
      if (currentRecognition === recognition) {
        currentRecognition = null;
      }
      if (settled || manuallyStopped) {
        return;
      }

      if (latestTranscript.trim()) {
        finalizeWithResult();
        return;
      }

      if (!attemptHandledError && attemptSilentRestart('ended-with-no-result')) {
        return;
      }

      if (!attemptHandledError) {
        settled = true;
        clearSilenceTimer();
        clearRetryTimer();
        callbacks.onError('EMPTY_TRANSCRIPT');
        callbacks.onEnd?.();
      }
    };

    try {
      recognition.start();
    } catch (err) {
      logSpeechEvent('onerror', {
        locale: callbacks.locale,
        attempt,
        error: 'start-exception',
        message: err instanceof Error ? err.message : 'Unable to start microphone',
      });
      settled = true;
      clearSilenceTimer();
      clearRetryTimer();
      callbacks.onError(
        'RECOGNITION_FAILED',
        err instanceof Error ? err.message : 'Unable to start microphone',
      );
      callbacks.onEnd?.();
    }
  };

  startAttempt(0);

  return {
    stop: () => {
      manuallyStopped = true;
      clearSilenceTimer();
      clearRetryTimer();
      if (currentRecognition) {
        try {
          currentRecognition.stop();
        } catch {
          // Ignore stop errors if already ended
        }
      }
    },
    abort: () => {
      manuallyStopped = true;
      clearSilenceTimer();
      clearRetryTimer();
      if (currentRecognition) {
        try {
          currentRecognition.abort();
        } catch {
          // Ignore abort errors if already ended
        }
      }
    },
  };
}
