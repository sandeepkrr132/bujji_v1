import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { BigConfirmationOverlay } from './components/BigConfirmationOverlay';
import { CallingPanel } from './components/CallingPanel';
import { ContactEditorScreen } from './components/ContactEditorScreen';
import { ErrorBanner } from './components/ErrorBanner';
import { HeaderGreeting } from './components/HeaderGreeting';
import { MessageReaderPanel } from './components/MessageReaderPanel';
import { VoiceConsole } from './components/VoiceConsole';
import type {
  ActivePanel,
  AppFeedback,
  CallFlowState,
  Contact,
  ConversationState,
  ListeningPurpose,
  ListeningState,
  MessagePromptState,
  PhoneNumberOption,
  SpeechCapabilities,
  VoiceCommandIntent,
  VoiceMessage,
} from './types/bujji';
import {
  isNothingElseResponse,
  normalizeSpeechText,
  parseOrdinalOrCancelResponse,
  parseVoiceCommand,
  parseYesNoResponse,
} from './utils/commandParser';
import {
  levenshteinDistance,
  matchContacts,
  sanitizeTelHref,
  type ContactMatchResult,
} from './utils/contactMatcher';
import {
  getContactOrigin,
  loadStoredContacts,
  saveStoredContacts,
} from './utils/contactStorage';
import { createAppFeedback } from './utils/errorMessages';
import { PHRASE_KEYS } from './utils/phraseAudio';
import {
  ensureMicPermissionOnce,
  isSpeechRecognitionSupported,
  startVoiceRecognition,
  unlockListeningBeep,
  type RecognitionLocale,
  type VoiceRecognitionSession,
} from './utils/speechRecognition';
import {
  isCurrentlySpeaking,
  isSpeechSynthesisSupported,
  resolveVoiceAvailability,
  speakText,
  stopSpeaking,
  unlockSpeechSynthesis,
  setPiperAvailable,
} from './utils/speechSynthesis';
import { getDemoContacts, getDemoMessages } from './data/demoData';

const INITIAL_RESPONSE_TE =
  'ప్రారంభించడానికి స్క్రీన్ మీద ఎక్కడైనా నొక్కండి.';
const INITIAL_RESPONSE_EN =
  'Tap anywhere on the screen to start — Bujji will greet you and listen automatically.';

const POST_SPEECH_LISTEN_DELAY_MS = 300;

const EMPTY_MESSAGE_PROMPT: MessagePromptState = {
  awaitingNextConfirmation: false,
  retryCount: 0,
  requiresBigButtonFallback: false,
};

export default function App() {
  const [contacts, setContacts] = useState<Contact[]>(() => loadStoredContacts());
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [currentMessageIndex, setCurrentMessageIndex] = useState<number>(0);

  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [isContactEditorOpen, setIsContactEditorOpen] = useState<boolean>(false);
  const [activePanel, setActivePanel] = useState<ActivePanel | null>(null);
  const [conversationState, setConversationState] =
    useState<ConversationState>('idle');
  const [listeningState, setListeningState] = useState<ListeningState>('idle');
  const [listeningPurpose, setListeningPurpose] = useState<ListeningPurpose>('command');
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [locale, setLocale] = useState<RecognitionLocale>('te-IN');

  const [transcript, setTranscript] = useState<string>('');
  const [responseTe, setResponseTe] = useState<string>(INITIAL_RESPONSE_TE);
  const [responseEn, setResponseEn] = useState<string>(INITIAL_RESPONSE_EN);
  const [feedback, setFeedback] = useState<AppFeedback | null>(null);

  const [callState, setCallState] = useState<CallFlowState>({ status: 'idle' });
  const [messagePrompt, setMessagePrompt] =
    useState<MessagePromptState>(EMPTY_MESSAGE_PROMPT);

  const [capabilities, setCapabilities] = useState<SpeechCapabilities>(() => ({
    recognitionSupported: isSpeechRecognitionSupported(),
    synthesisSupported: isSpeechSynthesisSupported(),
    teluguVoiceAvailable: false,
    selectedVoiceName: null,
  }));

  const recognitionRef = useRef<VoiceRecognitionSession | null>(null);
  const dialerAnchorRef = useRef<HTMLAnchorElement | null>(null);
  const localeRef = useRef<RecognitionLocale>('te-IN');
  const lastSpokenTextRef = useRef<{
    te: string;
    en: string;
    phraseKey?: string;
  }>({
    te: INITIAL_RESPONSE_TE,
    en: INITIAL_RESPONSE_EN,
    phraseKey: PHRASE_KEYS.WELCOME_PROMPT,
  });
  const hasStartedRef = useRef<boolean>(false);
  const followUpSilentRoundsRef = useRef<number>(0);
  const callStateRef = useRef<CallFlowState>({ status: 'idle' });
  const messagePromptRef = useRef<MessagePromptState>(EMPTY_MESSAGE_PROMPT);
  const messagesRef = useRef<VoiceMessage[]>([]);
  const currentMessageIndexRef = useRef<number>(0);
  const activePanelRef = useRef<ActivePanel | null>(null);
  const conversationStateRef = useRef<ConversationState>('idle');
  const flowSessionIdRef = useRef<number>(0);
  const telCheckTimerRef = useRef<number | null>(null);
  const listenDelayTimerRef = useRef<number | null>(null);

  const markStarted = useCallback(() => {
    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      setHasStarted(true);
    }
    unlockSpeechSynthesis();
    unlockListeningBeep();
    void ensureMicPermissionOnce();
  }, []);

  const updateActivePanel = useCallback((panel: ActivePanel | null) => {
    activePanelRef.current = panel;
    setActivePanel(panel);
  }, []);

  const transitionConversationState = useCallback(
    (nextState: ConversationState, reason?: string) => {
      const prevState = conversationStateRef.current;
      if (prevState !== nextState) {
        const timestamp = new Date().toISOString();
        console.info(
          `[Bujji State][${timestamp}] state: ${prevState} -> ${nextState}${reason ? ` (${reason})` : ''}`,
        );
      }
      conversationStateRef.current = nextState;
      setConversationState(nextState);
    },
    [],
  );

  const updateCallState = useCallback((next: CallFlowState) => {
    callStateRef.current = next;
    setCallState(next);
  }, []);

  const clearPendingCallContext = useCallback(
    (options?: { keepReadyToDialCard?: boolean }) => {
      setListeningPurpose('command');
      if (options?.keepReadyToDialCard && callStateRef.current.status === 'ready_to_dial') {
        updateCallState({
          ...callStateRef.current,
          query: undefined,
          duplicateMatches: undefined,
          retryCount: 0,
          requiresBigButtonFallback: false,
        });
        return;
      }
      updateCallState({
        status: 'idle',
        query: undefined,
        selectedContact: undefined,
        selectedPhone: undefined,
        duplicateMatches: undefined,
        retryCount: 0,
        requiresBigButtonFallback: false,
        fallbackReason: null,
      });
    },
    [updateCallState],
  );

  const updateMessagePrompt = useCallback((next: MessagePromptState) => {
    messagePromptRef.current = next;
    setMessagePrompt(next);
  }, []);

  const updateCurrentMessageIndex = useCallback((idx: number) => {
    currentMessageIndexRef.current = idx;
    setCurrentMessageIndex(idx);
  }, []);

  const updateMessages = useCallback((updater: (prev: VoiceMessage[]) => VoiceMessage[]) => {
    setMessages((prev) => {
      const next = updater(prev);
      messagesRef.current = next;
      return next;
    });
  }, []);

  const updateContacts = useCallback((updater: (prev: Contact[]) => Contact[]) => {
    setContacts((prev) => {
      const next = updater(prev);
      saveStoredContacts(next);
      return next;
    });
  }, []);

  const clearTelCheckTimer = useCallback(() => {
    if (telCheckTimerRef.current !== null) {
      window.clearTimeout(telCheckTimerRef.current);
      telCheckTimerRef.current = null;
    }
  }, []);

  const clearListenDelayTimer = useCallback(() => {
    if (listenDelayTimerRef.current !== null) {
      window.clearTimeout(listenDelayTimerRef.current);
      listenDelayTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const updateVoices = () => {
      const avail = resolveVoiceAvailability(
        localeRef.current === 'en-IN' ? 'en' : 'te',
      );
      setCapabilities((prev) => ({
        ...prev,
        synthesisSupported: avail.synthesisSupported,
        teluguVoiceAvailable: avail.teluguVoiceAvailable,
        selectedVoiceName: avail.selectedVoiceName,
      }));
    };

    updateVoices();

    if (isSpeechSynthesisSupported() && 'addEventListener' in window.speechSynthesis) {
      window.speechSynthesis.addEventListener('voiceschanged', updateVoices);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', updateVoices);
      };
    }
    return undefined;
  }, []);

  // Load demo data from JSON files
  useEffect(() => {
    let mounted = true;
    async function loadDemo() {
      try {
        const [demoContacts, demoMessages] = await Promise.all([
          getDemoContacts(),
          getDemoMessages(),
        ]);
        if (mounted) {
          setContacts((prev) => [
            ...demoContacts,
            ...prev.filter((c) => getContactOrigin(c) !== 'demo'),
          ]);
          setMessages(demoMessages);
          messagesRef.current = demoMessages;
        }
      } catch {
        // Ignore demo fetch failures
      }
    }
    loadDemo();
    return () => {
      mounted = false;
    };
  }, []);

  // Check Piper TTS availability on startup
  useEffect(() => {
    fetch('/health')
      .then((r) =>
        r.ok
          ? fetch('/api/tts', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text: 'test', lang: 'te' }),
            })
          : null,
      )
      .then((r) => {
        if (r?.ok) {
          setPiperAvailable(true);
        }
      })
      .catch(() => {
        /* Piper not available */
      });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedText = params.get('text')?.trim();
    const sharedSender = params.get('sender')?.trim() || params.get('title')?.trim();
    if (sharedText) {
      const sharedMessage: VoiceMessage = {
        id: `msg-shared-${Date.now()}`,
        senderEn: sharedSender || 'Shared Message',
        senderTe: sharedSender || 'షేర్ చేసిన మెసేజ్',
        shortSenderTe: sharedSender || 'మీరు',
        receivedLabel: 'మీరు షేర్ చేసిన మెసేజ్ · Shared Text',
        content: sharedText,
        source: 'user',
      };
      updateMessages((prev) => [sharedMessage, ...prev]);
      updateCurrentMessageIndex(0);
      updateActivePanel('messages');
      const sharedTe = 'మీరు షేర్ చేసిన మెసేజ్ తెరిచాను. వినడానికి "చదువు" నొక్కండి.';
      const sharedEn = 'Opened your shared message. Tap Read to hear it aloud.';
      setResponseTe(sharedTe);
      setResponseEn(sharedEn);
      lastSpokenTextRef.current = {
        te: sharedTe,
        en: sharedEn,
      };
    }
  }, [updateActivePanel, updateCurrentMessageIndex, updateMessages]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopSpeaking();
      clearTelCheckTimer();
      clearListenDelayTimer();
    };
  }, [clearListenDelayTimer, clearTelCheckTimer]);

  const speakResponse = useCallback(
    (
      teText: string,
      enText: string,
      options?: {
        ttsText?: string;
        phraseKey?: string;
        sessionId?: number;
        onSpeechFinished?: () => void;
      },
    ) => {
      setResponseTe(teText);
      setResponseEn(enText);
      const preferredLang = localeRef.current === 'en-IN' ? 'en' : 'te';
      const teSpeechPayload = options?.ttsText ?? teText;
      const speechPayload = preferredLang === 'en' ? enText : teSpeechPayload;
      lastSpokenTextRef.current = {
        te: teSpeechPayload,
        en: enText,
        phraseKey: options?.phraseKey,
      };

      const targetSession = options?.sessionId ?? flowSessionIdRef.current;
      setIsSpeaking(false);

      const handleDone = () => {
        setIsSpeaking(false);
        if (targetSession === flowSessionIdRef.current) {
          options?.onSpeechFinished?.();
        }
      };

      const availability = speakText({
        text: speechPayload,
        phraseKey: preferredLang === 'te' ? options?.phraseKey : undefined,
        preferredLanguage: preferredLang,
        onStart: () => {
          if (targetSession === flowSessionIdRef.current) {
            setIsSpeaking(true);
          }
        },
        onEnd: handleDone,
        onError: () => {
          setIsSpeaking(false);
          if (targetSession === flowSessionIdRef.current) {
            options?.onSpeechFinished?.();
          }
        },
        onVoiceResolved: (resolved) => {
          if (!resolved.synthesisSupported) return;
          setCapabilities((prev) => ({
            ...prev,
            synthesisSupported: true,
            teluguVoiceAvailable: resolved.teluguVoiceAvailable,
            selectedVoiceName: resolved.selectedVoiceName,
          }));
        },
      });

      if (availability.synthesisSupported) {
        setCapabilities((prev) => ({
          ...prev,
          synthesisSupported: true,
          teluguVoiceAvailable: availability.teluguVoiceAvailable,
          selectedVoiceName: availability.selectedVoiceName,
        }));
      }
    },
    [],
  );

  const scheduleListeningAfterSpeech = useCallback(
    (
      expectedSessionId: number,
      onReadyToListen: () => void,
      onPermissionDenied?: () => void,
    ) => {
      clearListenDelayTimer();

      const scheduleCheck = (delayMs: number) => {
        listenDelayTimerRef.current = window.setTimeout(() => {
          listenDelayTimerRef.current = null;
          if (expectedSessionId !== flowSessionIdRef.current) return;

          if (isCurrentlySpeaking()) {
            scheduleCheck(POST_SPEECH_LISTEN_DELAY_MS);
            return;
          }

          void ensureMicPermissionOnce().then((permission) => {
            if (expectedSessionId !== flowSessionIdRef.current) return;
            if (isCurrentlySpeaking()) {
              scheduleCheck(POST_SPEECH_LISTEN_DELAY_MS);
              return;
            }
            if (permission === 'denied') {
              setListeningState('idle');
              setListeningPurpose('command');
              if (onPermissionDenied) {
                onPermissionDenied();
              } else {
                setFeedback(createAppFeedback('MIC_PERMISSION_DENIED'));
              }
              return;
            }
            onReadyToListen();
          });
        }, delayMs);
      };

      scheduleCheck(POST_SPEECH_LISTEN_DELAY_MS);
    },
    [clearListenDelayTimer],
  );

  const goIdleWithTapAgainNotice = useCallback(
    (expectedSessionId: number) => {
      if (expectedSessionId !== flowSessionIdRef.current) return;
      clearListenDelayTimer();
      recognitionRef.current?.abort();
      followUpSilentRoundsRef.current = 0;
      setListeningState('idle');
      clearPendingCallContext({ keepReadyToDialCard: true });
      updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
      transitionConversationState('idle', 'go_idle_tap_again');
      speakResponse('అవసరమైతే మళ్ళీ నొక్కండి', 'Tap again if you need anything.', {
        phraseKey: PHRASE_KEYS.TAP_AGAIN_IF_NEEDED,
        sessionId: expectedSessionId,
      });
    },
    [
      clearListenDelayTimer,
      clearPendingCallContext,
      speakResponse,
      transitionConversationState,
      updateMessagePrompt,
    ],
  );

  const beginFollowUpListen = useCallback(
    (expectedSessionId: number, currentSilentRounds: number) => {
      if (expectedSessionId !== flowSessionIdRef.current) return;
      if (!isSpeechRecognitionSupported()) return;
      if (isCurrentlySpeaking()) {
        scheduleListeningAfterSpeech(expectedSessionId, () => {
          beginFollowUpListen(expectedSessionId, currentSilentRounds);
        });
        return;
      }

      followUpSilentRoundsRef.current = currentSilentRounds;
      recognitionRef.current?.abort();
      transitionConversationState('awaiting_command', 'follow_up_listen');
      setTranscript('');
      setListeningPurpose('follow_up_command');
      setListeningState('starting');

      const session = startVoiceRecognition({
        locale: localeRef.current,
        onStart: () => {
          if (expectedSessionId === flowSessionIdRef.current) {
            setTranscript('');
            setListeningState('listening');
          }
        },
        onInterim: (interim) => {
          if (expectedSessionId === flowSessionIdRef.current) {
            setTranscript(interim);
          }
        },
        onFinal: (finalText, alternatives) => {
          if (expectedSessionId !== flowSessionIdRef.current) return;
          setListeningState('idle');
          setListeningPurpose('command');

          const candidates = alternatives.length > 0 ? alternatives : [finalText];
          if (candidates.some(isNothingElseResponse)) {
            setTranscript(candidates[0] ?? finalText);
            goIdleWithTapAgainNotice(expectedSessionId);
            return;
          }

          followUpSilentRoundsRef.current = 0;
          processCommandAlternativesRef.current(candidates);
        },
        onError: (errorCode, detail) => {
          if (expectedSessionId !== flowSessionIdRef.current) return;
          setListeningState('idle');
          setListeningPurpose('command');

          if (errorCode === 'MIC_PERMISSION_DENIED' || errorCode === 'SPEECH_RECOGNITION_UNAVAILABLE') {
            transitionConversationState('idle', 'mic_or_recognition_unavailable');
            setFeedback(createAppFeedback(errorCode, detail));
            return;
          }

          const nextSilentRounds = currentSilentRounds + 1;
          if (nextSilentRounds < 2) {
            followUpSilentRoundsRef.current = nextSilentRounds;
            transitionConversationState('awaiting_command', 'follow_up_retry');
            speakResponse('ఇంకేమైనా కావాలా?', 'Is there anything else you need?', {
              phraseKey: PHRASE_KEYS.ANYTHING_ELSE,
              sessionId: expectedSessionId,
              onSpeechFinished: () => {
                scheduleListeningAfterSpeech(expectedSessionId, () => {
                  beginFollowUpListen(expectedSessionId, nextSilentRounds);
                });
              },
            });
          } else {
            goIdleWithTapAgainNotice(expectedSessionId);
          }
        },
        onEnd: () => {
          if (expectedSessionId === flowSessionIdRef.current) {
            setListeningState('idle');
          }
        },
      });

      if (!session) {
        setListeningState('idle');
        setListeningPurpose('command');
        return;
      }

      recognitionRef.current = session;
    },
    [
      goIdleWithTapAgainNotice,
      locale,
      scheduleListeningAfterSpeech,
      speakResponse,
      transitionConversationState,
    ],
  );

  const askAnythingElseAndListen = useCallback(
    (expectedSessionId: number) => {
      if (expectedSessionId !== flowSessionIdRef.current) return;
      followUpSilentRoundsRef.current = 0;
      clearPendingCallContext({ keepReadyToDialCard: true });
      updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
      transitionConversationState('awaiting_command', 'before_ask_anything_else');

      if (!isSpeechRecognitionSupported()) return;

      speakResponse('ఇంకేమైనా కావాలా?', 'Is there anything else you need?', {
        phraseKey: PHRASE_KEYS.ANYTHING_ELSE,
        sessionId: expectedSessionId,
        onSpeechFinished: () => {
          scheduleListeningAfterSpeech(expectedSessionId, () => {
            beginFollowUpListen(expectedSessionId, 0);
          });
        },
      });
    },
    [
      beginFollowUpListen,
      clearPendingCallContext,
      scheduleListeningAfterSpeech,
      speakResponse,
      transitionConversationState,
      updateMessagePrompt,
    ],
  );

  const activateBigButtonFallback = useCallback(
    (baseState: CallFlowState, reason: 'mic_blocked' | 'tel_blocked') => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      clearListenDelayTimer();
      recognitionRef.current?.abort();
      setListeningState('idle');
      setListeningPurpose('command');

      updateCallState({
        ...baseState,
        requiresBigButtonFallback: true,
        fallbackReason: reason,
      });

      speakResponse(
        'స్క్రీన్ మీద పెద్ద బటన్ నొక్కండి',
        'Tap the large button on the screen.',
        { phraseKey: PHRASE_KEYS.TAP_BIG_BUTTON, sessionId },
      );
    },
    [clearListenDelayTimer, speakResponse, updateCallState],
  );

  const activateNextMessageBigButtonFallback = useCallback(() => {
    flowSessionIdRef.current += 1;
    const sessionId = flowSessionIdRef.current;
    clearListenDelayTimer();
    recognitionRef.current?.abort();
    setListeningState('idle');
    setListeningPurpose('command');

    updateMessagePrompt({
      awaitingNextConfirmation: true,
      retryCount: messagePromptRef.current.retryCount,
      requiresBigButtonFallback: true,
    });

    speakResponse(
      'స్క్రీన్ మీద పెద్ద బటన్ నొక్కండి',
      'Tap the large button on the screen.',
      { phraseKey: PHRASE_KEYS.TAP_BIG_BUTTON, sessionId },
    );
  }, [clearListenDelayTimer, speakResponse, updateMessagePrompt]);

  const cancelCallWithVoice = useCallback(
    (
      reasonTe = 'సరే, ఫోన్ చేయలేదు',
      reasonEn = 'Okay, did not make the call.',
      phraseKey: string = PHRASE_KEYS.CONFIRM_NO_CANCELLED,
    ) => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      clearListenDelayTimer();
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      setListeningState('idle');
      setListeningPurpose('command');

      updateCallState({
        status: 'cancelled',
        query: undefined,
        selectedContact: undefined,
        selectedPhone: undefined,
        duplicateMatches: undefined,
        retryCount: 0,
        requiresBigButtonFallback: false,
        fallbackReason: null,
      });
      transitionConversationState('awaiting_command', 'call_cancelled');
      setFeedback(createAppFeedback('CALL_CANCELLED'));
      speakResponse(reasonTe, reasonEn, {
        phraseKey,
        sessionId,
        onSpeechFinished: () => {
          askAnythingElseAndListen(sessionId);
        },
      });
    },
    [
      askAnythingElseAndListen,
      clearListenDelayTimer,
      clearTelCheckTimer,
      speakResponse,
      transitionConversationState,
      updateCallState,
    ],
  );

  const stopReadingWithVoice = useCallback(
    (
      reasonTe = 'సరే, చదవడం ఆపేశాను.',
      reasonEn = 'Okay, stopped reading.',
      phraseKey: string = PHRASE_KEYS.STOPPED_READING,
    ) => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      clearListenDelayTimer();
      recognitionRef.current?.abort();
      stopSpeaking();
      setIsSpeaking(false);
      setListeningState('idle');
      setListeningPurpose('command');
      updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
      transitionConversationState('awaiting_command', 'stopped_reading');
      speakResponse(reasonTe, reasonEn, {
        phraseKey,
        sessionId,
        onSpeechFinished: () => {
          askAnythingElseAndListen(sessionId);
        },
      });
    },
    [
      askAnythingElseAndListen,
      clearListenDelayTimer,
      speakResponse,
      transitionConversationState,
      updateMessagePrompt,
    ],
  );

  const handleTelBlockedFallback = useCallback(
    (baseState: CallFlowState, expectedSessionId: number) => {
      if (expectedSessionId !== flowSessionIdRef.current) return;
      clearListenDelayTimer();
      recognitionRef.current?.abort();
      setListeningState('idle');
      setListeningPurpose('command');
      transitionConversationState('awaiting_command', 'tel_blocked');

      const isMobileDevice =
        typeof navigator !== 'undefined' &&
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

      updateCallState({
        ...baseState,
        query: undefined,
        duplicateMatches: undefined,
        retryCount: 0,
        requiresBigButtonFallback: false,
        fallbackReason: 'tel_blocked',
      });

      if (isMobileDevice) {
        speakResponse(
          'ఫోన్ డయలర్ తెరవడానికి ఆకుపచ్చ బటన్ నొక్కండి',
          'Browser blocked automatic dialing. Tap the green Open Dialer button below.',
          {
            sessionId: expectedSessionId,
            onSpeechFinished: () => {
              askAnythingElseAndListen(expectedSessionId);
            },
          },
        );
        return;
      }

      const err = createAppFeedback('DEVICE_NO_PHONE');
      setFeedback(err);
      speakResponse(err.teluguMessage, err.englishMessage, {
        phraseKey: PHRASE_KEYS.NO_PHONE_ON_DEVICE,
        sessionId: expectedSessionId,
        onSpeechFinished: () => {
          askAnythingElseAndListen(expectedSessionId);
        },
      });
    },
    [
      askAnythingElseAndListen,
      clearListenDelayTimer,
      speakResponse,
      transitionConversationState,
      updateCallState,
    ],
  );

  const executeConfirmedCall = useCallback(
    (contact: Contact, phone: PhoneNumberOption, viaVoice: boolean) => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      clearListenDelayTimer();
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      setListeningState('idle');
      setListeningPurpose('command');
      setFeedback(null);
      updateActivePanel('calling');

      const readyState: CallFlowState = {
        status: 'ready_to_dial',
        query: undefined,
        selectedContact: contact,
        selectedPhone: phone,
        duplicateMatches: undefined,
        retryCount: 0,
        requiresBigButtonFallback: false,
        fallbackReason: null,
      };
      updateCallState(readyState);
      transitionConversationState('awaiting_command', 'call_confirmed');

      const telHref = sanitizeTelHref(phone.number);
      const hasValidTel = telHref.length > 4;

      if (viaVoice && hasValidTel && dialerAnchorRef.current) {
        try {
          console.info(`[Bujji Call][${new Date().toISOString()}] Launching tel: via voice confirmation -> ${telHref}`);
          dialerAnchorRef.current.href = telHref;
          dialerAnchorRef.current.click();
        } catch (err) {
          console.warn('[Bujji Call] Voice tel: click error:', err);
        }

        telCheckTimerRef.current = window.setTimeout(() => {
          telCheckTimerRef.current = null;
          if (sessionId !== flowSessionIdRef.current) return;
          if (document.visibilityState === 'visible' && document.hasFocus()) {
            handleTelBlockedFallback(readyState, sessionId);
          }
        }, 1600);
      }

      speakResponse(
        'సరే, ఫోన్ చేస్తున్నాను',
        `Calling ${contact.name} (${phone.number})...`,
        {
          phraseKey: PHRASE_KEYS.CONFIRM_YES_CALLING,
          sessionId,
          onSpeechFinished: () => {
            if (telCheckTimerRef.current === null) {
              askAnythingElseAndListen(sessionId);
            }
          },
        },
      );
    },
    [
      askAnythingElseAndListen,
      clearListenDelayTimer,
      clearTelCheckTimer,
      handleTelBlockedFallback,
      speakResponse,
      transitionConversationState,
      updateActivePanel,
      updateCallState,
    ],
  );

  const findBestContactMatchFromAlternatives = useCallback(
    (candidates: string[]): ContactMatchResult => {
      let duplicateCandidate: ContactMatchResult | null = null;
      for (const candidate of candidates) {
        const cleaned = candidate.trim();
        if (!cleaned) continue;
        const directResult = matchContacts(cleaned, contacts);
        if (directResult.status === 'matched') {
          return directResult;
        }
        if (directResult.status === 'duplicate' && !duplicateCandidate) {
          duplicateCandidate = directResult;
        }

        const parsed = parseVoiceCommand(cleaned);
        if (parsed.type === 'call' && parsed.query) {
          const parsedResult = matchContacts(parsed.query, contacts);
          if (parsedResult.status === 'matched') {
            return parsedResult;
          }
          if (parsedResult.status === 'duplicate' && !duplicateCandidate) {
            duplicateCandidate = parsedResult;
          }
        }
      }

      return duplicateCandidate ?? { status: 'not_found', query: candidates[0] ?? '' };
    },
    [contacts],
  );

  const resolveGlobalIntentFromAlternatives = useCallback(
    (candidates: string[]): VoiceCommandIntent | null => {
      for (const alt of candidates) {
        const intent = parseVoiceCommand(alt);
        if (
          intent.type !== 'unknown' &&
          intent.type !== 'confirm'
        ) {
          return intent;
        }
      }
      return null;
    },
    [],
  );

  const beginAutoListen = useCallback(
    (
      purpose:
        | 'confirm_yes_no'
        | 'choose_option'
        | 'ask_contact_name'
        | 'confirm_next_message',
      expectedSessionId: number,
    ) => {
      if (expectedSessionId !== flowSessionIdRef.current) return;

      const currentCall = callStateRef.current;

      if (!isSpeechRecognitionSupported()) {
        if (purpose === 'ask_contact_name') {
          const err = createAppFeedback('UNKNOWN_CONTACT');
          updateCallState({
            status: 'unknown_contact',
            query: undefined,
            selectedContact: undefined,
            selectedPhone: undefined,
            duplicateMatches: undefined,
            retryCount: 0,
          });
          transitionConversationState('awaiting_command', 'recognition_unsupported_name');
          setFeedback(err);
          speakResponse(err.teluguMessage, err.englishMessage, {
            phraseKey: PHRASE_KEYS.UNKNOWN_CONTACT,
            sessionId: expectedSessionId,
          });
        } else if (purpose === 'confirm_next_message') {
          activateNextMessageBigButtonFallback();
        } else {
          activateBigButtonFallback(currentCall, 'mic_blocked');
        }
        return;
      }

      if (isCurrentlySpeaking()) {
        scheduleListeningAfterSpeech(
          expectedSessionId,
          () => beginAutoListen(purpose, expectedSessionId),
          () => {
            if (purpose === 'confirm_next_message') {
              activateNextMessageBigButtonFallback();
            } else if (purpose !== 'ask_contact_name') {
              activateBigButtonFallback(callStateRef.current, 'mic_blocked');
            }
          },
        );
        return;
      }

      recognitionRef.current?.abort();
      setTranscript('');
      setListeningPurpose(purpose);
      setListeningState('starting');

      const handleUnclearOrSilent = () => {
        if (expectedSessionId !== flowSessionIdRef.current) return;
        const latestCall = callStateRef.current;

        if (purpose === 'ask_contact_name') {
          const unknownErr = createAppFeedback('UNKNOWN_CONTACT');
          updateCallState({
            status: 'unknown_contact',
            query: undefined,
            selectedContact: undefined,
            selectedPhone: undefined,
            duplicateMatches: undefined,
            retryCount: 0,
            requiresBigButtonFallback: false,
            fallbackReason: null,
          });
          setListeningPurpose('command');
          transitionConversationState('awaiting_command', 'contact_name_timeout');
          setFeedback(unknownErr);
          speakResponse(unknownErr.teluguMessage, unknownErr.englishMessage, {
            phraseKey: PHRASE_KEYS.UNKNOWN_CONTACT,
            sessionId: expectedSessionId,
            onSpeechFinished: () => {
              askAnythingElseAndListen(expectedSessionId);
            },
          });
          return;
        }

        if (purpose === 'confirm_next_message') {
          const msgRetries = messagePromptRef.current.retryCount;
          if (msgRetries === 0) {
            updateMessagePrompt({
              awaitingNextConfirmation: true,
              retryCount: 1,
              requiresBigButtonFallback: false,
            });
            speakResponse('అవునా, వద్దా?', 'Yes or no?', {
              phraseKey: PHRASE_KEYS.ASK_YES_OR_NO,
              sessionId: expectedSessionId,
              onSpeechFinished: () => {
                scheduleListeningAfterSpeech(
                  expectedSessionId,
                  () => beginAutoListen('confirm_next_message', expectedSessionId),
                  activateNextMessageBigButtonFallback,
                );
              },
            });
          } else {
            stopReadingWithVoice(
              'స్పష్టంగా వినిపించలేదు. సరే, చదవడం ఆపేశాను.',
              'Could not hear clearly. Stopped reading.',
              PHRASE_KEYS.STOPPED_READING,
            );
          }
          return;
        }

        const retries = latestCall.retryCount ?? 0;

        if (retries === 0) {
          const nextRetryState: CallFlowState = { ...latestCall, retryCount: 1 };
          updateCallState(nextRetryState);

          const retryPromptTe =
            purpose === 'confirm_yes_no' ? 'అవునా, వద్దా?' : 'మొదటిది లేదా రెండోది?';
          const retryPromptEn =
            purpose === 'confirm_yes_no' ? 'Yes or no?' : 'First or second?';
          const retryKey =
            purpose === 'confirm_yes_no'
              ? PHRASE_KEYS.ASK_YES_OR_NO
              : PHRASE_KEYS.ASK_FIRST_OR_SECOND;

          speakResponse(retryPromptTe, retryPromptEn, {
            phraseKey: retryKey,
            sessionId: expectedSessionId,
            onSpeechFinished: () => {
              scheduleListeningAfterSpeech(
                expectedSessionId,
                () => beginAutoListen(purpose, expectedSessionId),
                () => activateBigButtonFallback(callStateRef.current, 'mic_blocked'),
              );
            },
          });
        } else {
          cancelCallWithVoice(
            'స్పష్టంగా వినిపించలేదు. సరే, ఫోన్ చేయలేదు.',
            'Could not hear clearly. Okay, call cancelled.',
            PHRASE_KEYS.UNCLEAR_CANCELLED,
          );
        }
      };

      const session = startVoiceRecognition({
        locale: localeRef.current,
        onStart: () => {
          if (expectedSessionId === flowSessionIdRef.current) {
            setTranscript('');
            setListeningState('listening');
          }
        },
        onInterim: (interim) => {
          if (expectedSessionId === flowSessionIdRef.current) {
            setTranscript(interim);
          }
        },
        onFinal: (finalText, alternatives) => {
          if (expectedSessionId !== flowSessionIdRef.current) return;
          setListeningState('idle');
          setListeningPurpose('command');

          const candidates =
            alternatives.length > 0 ? alternatives : [finalText];
          setTranscript(candidates[0] ?? finalText);

          const currentConvState = conversationStateRef.current;
          const latestCall = callStateRef.current;

          // Rule 3: When in awaiting_call_confirmation, ONLY yes/no counts.
          if (currentConvState === 'awaiting_call_confirmation' || purpose === 'confirm_yes_no') {
            for (const alt of candidates) {
              const answer = parseYesNoResponse(alt);
              if (answer === 'yes' && latestCall.selectedContact && latestCall.selectedPhone) {
                setTranscript(alt);
                executeConfirmedCall(
                  latestCall.selectedContact,
                  latestCall.selectedPhone,
                  true,
                );
                return;
              }
              if (answer === 'no') {
                setTranscript(alt);
                cancelCallWithVoice();
                return;
              }
            }
            handleUnclearOrSilent();
            return;
          }

          // Rule 3 & 4: Always run the full command parser first; global intents override current sub-state.
          const globalIntent = resolveGlobalIntentFromAlternatives(candidates);
          if (globalIntent) {
            processCommandAlternativesRef.current(candidates);
            return;
          }

          if (purpose === 'confirm_next_message') {
            for (const alt of candidates) {
              const answer = parseYesNoResponse(alt);
              if (answer === 'yes') {
                setTranscript(alt);
                const nextIdx = currentMessageIndexRef.current + 1;
                readMessageAtIndex(nextIdx, 'single');
                return;
              }
              if (answer === 'no') {
                setTranscript(alt);
                stopReadingWithVoice();
                return;
              }
            }
            handleUnclearOrSilent();
            return;
          }

          if (purpose === 'ask_contact_name') {
            for (const alt of candidates) {
              if (parseYesNoResponse(alt) === 'no') {
                cancelCallWithVoice();
                return;
              }
            }

            const nameMatch = findBestContactMatchFromAlternatives(candidates);
            if (nameMatch.status === 'matched') {
              startSingleOrMultiNumberPrompt(nameMatch.contact);
              return;
            }
            if (nameMatch.status === 'duplicate') {
              startDuplicateContactPrompt(nameMatch.matches, nameMatch.query);
              return;
            }

            const unknownErr = createAppFeedback('UNKNOWN_CONTACT');
            updateCallState({
              status: 'unknown_contact',
              query: undefined,
              selectedContact: undefined,
              selectedPhone: undefined,
              duplicateMatches: undefined,
              retryCount: 0,
              requiresBigButtonFallback: false,
              fallbackReason: null,
            });
            transitionConversationState('awaiting_command', 'contact_not_found');
            setFeedback(unknownErr);
            speakResponse(unknownErr.teluguMessage, unknownErr.englishMessage, {
              phraseKey: PHRASE_KEYS.UNKNOWN_CONTACT,
              sessionId: expectedSessionId,
              onSpeechFinished: () => {
                askAnythingElseAndListen(expectedSessionId);
              },
            });
            return;
          }

          if (purpose === 'choose_option') {
            if (
              latestCall.status === 'disambiguate_contact' &&
              latestCall.duplicateMatches
            ) {
              const matches = latestCall.duplicateMatches;
              const optionKeywords = matches.map((m) => [
                m.name,
                m.teluguName,
                m.relationshipEn,
                m.relationshipTe,
                ...m.aliases,
              ]);

              for (const alt of candidates) {
                const result = parseOrdinalOrCancelResponse(alt, optionKeywords);
                if (result.type === 'choice' && matches[result.index]) {
                  setTranscript(alt);
                  startSingleOrMultiNumberPrompt(matches[result.index]);
                  return;
                }
                if (result.type === 'cancel') {
                  setTranscript(alt);
                  cancelCallWithVoice();
                  return;
                }
              }
              handleUnclearOrSilent();
              return;
            }

            if (latestCall.status === 'choose_number' && latestCall.selectedContact) {
              const contact = latestCall.selectedContact;
              const optionKeywords = contact.phones.map((p) => [
                p.labelEn,
                p.labelTe,
                p.type,
              ]);

              for (const alt of candidates) {
                const result = parseOrdinalOrCancelResponse(alt, optionKeywords);
                if (result.type === 'choice' && contact.phones[result.index]) {
                  setTranscript(alt);
                  startPhoneConfirmationPrompt(contact, contact.phones[result.index]);
                  return;
                }
                if (result.type === 'cancel') {
                  setTranscript(alt);
                  cancelCallWithVoice();
                  return;
                }
              }
              handleUnclearOrSilent();
            }
          }
        },
        onError: (errorCode) => {
          if (expectedSessionId !== flowSessionIdRef.current) return;
          setListeningState('idle');
          setListeningPurpose('command');

          if (errorCode === 'EMPTY_TRANSCRIPT') {
            handleUnclearOrSilent();
            return;
          }

          if (purpose === 'ask_contact_name') {
            const err = createAppFeedback('UNKNOWN_CONTACT');
            updateCallState({
              status: 'unknown_contact',
              query: undefined,
              selectedContact: undefined,
              selectedPhone: undefined,
              duplicateMatches: undefined,
              retryCount: 0,
              requiresBigButtonFallback: false,
              fallbackReason: null,
            });
            transitionConversationState('awaiting_command', 'contact_name_error');
            setFeedback(err);
            speakResponse(err.teluguMessage, err.englishMessage, {
              phraseKey: PHRASE_KEYS.UNKNOWN_CONTACT,
              sessionId: expectedSessionId,
              onSpeechFinished: () => {
                askAnythingElseAndListen(expectedSessionId);
              },
            });
            return;
          }

          if (purpose === 'confirm_next_message') {
            activateNextMessageBigButtonFallback();
            return;
          }

          activateBigButtonFallback(callStateRef.current, 'mic_blocked');
        },
        onEnd: () => {
          if (expectedSessionId === flowSessionIdRef.current) {
            setListeningState('idle');
          }
        },
      });

      if (!session) {
        if (purpose === 'ask_contact_name') {
          const err = createAppFeedback('UNKNOWN_CONTACT');
          updateCallState({
            status: 'unknown_contact',
            query: undefined,
            selectedContact: undefined,
            selectedPhone: undefined,
            duplicateMatches: undefined,
            retryCount: 0,
            requiresBigButtonFallback: false,
            fallbackReason: null,
          });
          transitionConversationState('awaiting_command', 'session_start_failed_name');
          setFeedback(err);
          speakResponse(err.teluguMessage, err.englishMessage, {
            phraseKey: PHRASE_KEYS.UNKNOWN_CONTACT,
            sessionId: expectedSessionId,
            onSpeechFinished: () => {
              askAnythingElseAndListen(expectedSessionId);
            },
          });
        } else if (purpose === 'confirm_next_message') {
          activateNextMessageBigButtonFallback();
        } else {
          activateBigButtonFallback(currentCall, 'mic_blocked');
        }
        return;
      }

      recognitionRef.current = session;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      activateBigButtonFallback,
      activateNextMessageBigButtonFallback,
      askAnythingElseAndListen,
      cancelCallWithVoice,
      executeConfirmedCall,
      findBestContactMatchFromAlternatives,
      locale,
      resolveGlobalIntentFromAlternatives,
      scheduleListeningAfterSpeech,
      speakResponse,
      stopReadingWithVoice,
      transitionConversationState,
      updateCallState,
      updateMessagePrompt,
    ],
  );

  const readMessageAtIndex = useCallback(
    (index: number, mode: 'single' | 'all', existingSessionId?: number) => {
      clearTelCheckTimer();
      clearPendingCallContext();
      transitionConversationState('reading_messages', 'read_message');
      updateActivePanel('messages');

      const list = messagesRef.current;
      if (list.length === 0) {
        flowSessionIdRef.current += 1;
        const sessionId = flowSessionIdRef.current;
        updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
        const noMsg = createAppFeedback('NO_MESSAGES');
        setFeedback(noMsg);
        speakResponse('ఇంక మెసేజ్లు లేవు', noMsg.englishMessage, {
          phraseKey: PHRASE_KEYS.NO_MORE_MESSAGES,
          sessionId,
          onSpeechFinished: () => {
            askAnythingElseAndListen(sessionId);
          },
        });
        return;
      }

      if (index >= list.length) {
        flowSessionIdRef.current += 1;
        const sessionId = flowSessionIdRef.current;
        updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
        speakResponse('ఇంక మెసేజ్లు లేవు', 'No more messages.', {
          phraseKey: PHRASE_KEYS.NO_MORE_MESSAGES,
          sessionId,
          onSpeechFinished: () => {
            askAnythingElseAndListen(sessionId);
          },
        });
        return;
      }

      const safeIdx = Math.max(0, index);
      let sessionId = existingSessionId;
      if (sessionId === undefined) {
        flowSessionIdRef.current += 1;
        sessionId = flowSessionIdRef.current;
      }

      recognitionRef.current?.abort();
      setFeedback(null);
      updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
      updateCurrentMessageIndex(safeIdx);

      const message = list[safeIdx];
      const hasBody = message.content.trim().length > 0;

      const spokenTe = hasBody
        ? `${message.senderTe} పంపిన మెసేజ్: ${message.content}`
        : `${message.senderTe} పంపిన మెసేజ్ ఖాళీగా ఉంది.`;

      const spokenEn = hasBody
        ? `Message ${safeIdx + 1} of ${list.length} from ${message.senderEn}: "${message.content}"`
        : `Message ${safeIdx + 1} of ${list.length} from ${message.senderEn} has an empty body.`;

      if (!hasBody) {
        setFeedback(createAppFeedback('EMPTY_MESSAGE_CONTENT'));
      }

      const activeSession = sessionId;
      speakResponse(spokenTe, spokenEn, {
        ttsText: spokenTe,
        sessionId: activeSession,
        onSpeechFinished: () => {
          if (activeSession !== flowSessionIdRef.current) return;
          const latestList = messagesRef.current;
          const hasNext = safeIdx < latestList.length - 1;

          if (!hasNext) {
            speakResponse('ఇంక మెసేజ్లు లేవు', 'No more messages.', {
              phraseKey: PHRASE_KEYS.NO_MORE_MESSAGES,
              sessionId: activeSession,
              onSpeechFinished: () => {
                askAnythingElseAndListen(activeSession);
              },
            });
            return;
          }

          if (mode === 'all') {
            readMessageAtIndex(safeIdx + 1, 'all', activeSession);
            return;
          }

          updateMessagePrompt({
            awaitingNextConfirmation: true,
            retryCount: 0,
            requiresBigButtonFallback: false,
          });
          speakResponse('తర్వాతది చదవనా?', 'Should I read the next message?', {
            phraseKey: PHRASE_KEYS.ASK_READ_NEXT,
            sessionId: activeSession,
            onSpeechFinished: () => {
              scheduleListeningAfterSpeech(
                activeSession,
                () => beginAutoListen('confirm_next_message', activeSession),
                activateNextMessageBigButtonFallback,
              );
            },
          });
        },
      });
    },
    [
      activateNextMessageBigButtonFallback,
      askAnythingElseAndListen,
      beginAutoListen,
      clearPendingCallContext,
      clearTelCheckTimer,
      scheduleListeningAfterSpeech,
      speakResponse,
      transitionConversationState,
      updateActivePanel,
      updateCurrentMessageIndex,
      updateMessagePrompt,
    ],
  );

  const handleCheckMessages = useCallback(() => {
    flowSessionIdRef.current += 1;
    const sessionId = flowSessionIdRef.current;
    recognitionRef.current?.abort();
    clearTelCheckTimer();
    clearPendingCallContext();
    transitionConversationState('reading_messages', 'check_messages');
    updateActivePanel('messages');
    setFeedback(null);
    updateMessagePrompt(EMPTY_MESSAGE_PROMPT);

    const list = messagesRef.current;
    if (list.length === 0) {
      speakResponse('ఇంక మెసేజ్లు లేవు', 'You have no messages.', {
        phraseKey: PHRASE_KEYS.NO_MORE_MESSAGES,
        sessionId,
        onSpeechFinished: () => {
          askAnythingElseAndListen(sessionId);
        },
      });
      return;
    }

    const senderNamesTe = Array.from(
      new Set(list.map((m) => m.shortSenderTe ?? m.senderTe)),
    ).join(', ');
    const senderNamesEn = Array.from(new Set(list.map((m) => m.senderEn))).join(', ');

    const summaryTe = `మీకు ${list.length} మెసేజ్లు ఉన్నాయి. ${senderNamesTe} నుంచి.`;
    const summaryEn = `You have ${list.length} messages, from ${senderNamesEn}.`;

    speakResponse(summaryTe, summaryEn, {
      sessionId,
      onSpeechFinished: () => {
        askAnythingElseAndListen(sessionId);
      },
    });
  }, [
    askAnythingElseAndListen,
    clearPendingCallContext,
    clearTelCheckTimer,
    speakResponse,
    transitionConversationState,
    updateActivePanel,
    updateMessagePrompt,
  ]);

  const handleNextMessage = useCallback(() => {
    const list = messagesRef.current;
    const nextIdx = currentMessageIndexRef.current + 1;
    if (list.length === 0 || nextIdx >= list.length) {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      clearTelCheckTimer();
      clearPendingCallContext();
      updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
      updateActivePanel('messages');
      transitionConversationState('reading_messages', 'next_message_end');
      speakResponse('ఇంక మెసేజ్లు లేవు', 'No more messages.', {
        phraseKey: PHRASE_KEYS.NO_MORE_MESSAGES,
        sessionId,
        onSpeechFinished: () => {
          askAnythingElseAndListen(sessionId);
        },
      });
      return;
    }
    readMessageAtIndex(nextIdx, 'single');
  }, [
    askAnythingElseAndListen,
    clearPendingCallContext,
    clearTelCheckTimer,
    readMessageAtIndex,
    speakResponse,
    transitionConversationState,
    updateActivePanel,
    updateMessagePrompt,
  ]);

  const handlePreviousMessage = useCallback(() => {
    const list = messagesRef.current;
    if (list.length === 0) {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      clearTelCheckTimer();
      clearPendingCallContext();
      updateActivePanel('messages');
      transitionConversationState('reading_messages', 'previous_message_empty');
      speakResponse('ఇంక మెసేజ్లు లేవు', 'No messages available.', {
        phraseKey: PHRASE_KEYS.NO_MORE_MESSAGES,
        sessionId,
        onSpeechFinished: () => {
          askAnythingElseAndListen(sessionId);
        },
      });
      return;
    }
    if (currentMessageIndexRef.current <= 0) {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      clearTelCheckTimer();
      clearPendingCallContext();
      updateActivePanel('messages');
      updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
      transitionConversationState('reading_messages', 'previous_message_first');
      speakResponse(
        'ఇదే మొదటి మెసేజ్. ముందువి ఏవీ లేవు.',
        'This is the first message. No earlier messages.',
        {
          phraseKey: PHRASE_KEYS.FIRST_MESSAGE_REACHED,
          sessionId,
          onSpeechFinished: () => {
            askAnythingElseAndListen(sessionId);
          },
        },
      );
      return;
    }
    readMessageAtIndex(currentMessageIndexRef.current - 1, 'single');
  }, [
    askAnythingElseAndListen,
    clearPendingCallContext,
    clearTelCheckTimer,
    readMessageAtIndex,
    speakResponse,
    transitionConversationState,
    updateActivePanel,
    updateMessagePrompt,
  ]);

  const handleReadSenderMessage = useCallback(
    (senderQueries: string[]) => {
      clearTelCheckTimer();
      clearPendingCallContext();
      updateActivePanel('messages');
      transitionConversationState('reading_messages', 'read_sender_message');
      const list = messagesRef.current;
      if (list.length === 0) {
        flowSessionIdRef.current += 1;
        const sessionId = flowSessionIdRef.current;
        speakResponse('ఇంక మెసేజ్లు లేవు', 'No messages available.', {
          phraseKey: PHRASE_KEYS.NO_MORE_MESSAGES,
          sessionId,
          onSpeechFinished: () => {
            askAnythingElseAndListen(sessionId);
          },
        });
        return;
      }

      const contactMatch = findBestContactMatchFromAlternatives(senderQueries);

      if (contactMatch.status === 'matched') {
        const idx = list.findIndex((m) => m.contactId === contactMatch.contact.id);
        if (idx !== -1) {
          readMessageAtIndex(idx, 'single');
          return;
        }
        flowSessionIdRef.current += 1;
        const sessionId = flowSessionIdRef.current;
        speakResponse(
          `${contactMatch.contact.teluguName} నుంచి మెసేజ్ ఏదీ లేదు.`,
          `There are no messages from ${contactMatch.contact.name}.`,
          {
            sessionId,
            onSpeechFinished: () => {
              askAnythingElseAndListen(sessionId);
            },
          },
        );
        return;
      }

      if (contactMatch.status === 'duplicate') {
        const idx = list.findIndex((m) =>
          contactMatch.matches.some((c) => c.id === m.contactId),
        );
        if (idx !== -1) {
          readMessageAtIndex(idx, 'single');
          return;
        }
      }

      let bestMsgIndex = -1;
      let bestDist = Infinity;
      for (const query of senderQueries) {
        const normQuery = normalizeSpeechText(query);
        if (!normQuery) continue;
        list.forEach((msg, idx) => {
          const candidates = [msg.shortSenderTe ?? '', msg.senderTe, msg.senderEn]
            .map(normalizeSpeechText)
            .filter(Boolean);
          for (const cand of candidates) {
            if (cand === normQuery || cand.includes(normQuery) || normQuery.includes(cand)) {
              bestMsgIndex = idx;
              bestDist = 0;
              return;
            }
            const dist = levenshteinDistance(normQuery, cand);
            const maxAllowed = Math.max(normQuery.length, cand.length) <= 5 ? 1 : 2;
            if (dist <= maxAllowed && dist < bestDist) {
              bestDist = dist;
              bestMsgIndex = idx;
            }
          }
        });
      }

      if (bestMsgIndex !== -1) {
        readMessageAtIndex(bestMsgIndex, 'single');
        return;
      }

      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      speakResponse(
        'ఆ పేరుతో మెసేజ్ దొరకలేదు.',
        'Could not find a message from that sender.',
        {
          sessionId,
          onSpeechFinished: () => {
            askAnythingElseAndListen(sessionId);
          },
        },
      );
    },
    [
      askAnythingElseAndListen,
      clearPendingCallContext,
      clearTelCheckTimer,
      findBestContactMatchFromAlternatives,
      readMessageAtIndex,
      speakResponse,
      transitionConversationState,
      updateActivePanel,
    ],
  );

  const askForContactName = useCallback(
    (unmatchedQuery?: string) => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
      updateActivePanel('calling');
      setFeedback(null);

      updateCallState({
        status: 'awaiting_contact_name',
        query: unmatchedQuery,
        selectedContact: undefined,
        selectedPhone: undefined,
        duplicateMatches: undefined,
        retryCount: 0,
        requiresBigButtonFallback: false,
        fallbackReason: null,
      });
      transitionConversationState('awaiting_contact_name', 'ask_for_contact_name');

      speakResponse(
        'ఎవరికి ఫోన్ చేయాలి?',
        'Who would you like to call? Please say a contact name.',
        {
          phraseKey: PHRASE_KEYS.ASK_WHO_TO_CALL,
          sessionId,
          onSpeechFinished: () => {
            scheduleListeningAfterSpeech(sessionId, () => {
              beginAutoListen('ask_contact_name', sessionId);
            });
          },
        },
      );
    },
    [
      beginAutoListen,
      clearTelCheckTimer,
      scheduleListeningAfterSpeech,
      speakResponse,
      transitionConversationState,
      updateActivePanel,
      updateCallState,
      updateMessagePrompt,
    ],
  );

  const startPhoneConfirmationPrompt = useCallback(
    (contact: Contact, phone: PhoneNumberOption, useRelationshipPrefix = false) => {
      markStarted();
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      clearListenDelayTimer();
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
      setFeedback(null);
      updateActivePanel('calling');

      const nextState: CallFlowState = {
        status: 'confirm_single',
        query: undefined,
        selectedContact: contact,
        selectedPhone: phone,
        duplicateMatches: undefined,
        retryCount: 0,
        requiresBigButtonFallback: false,
        fallbackReason: null,
      };
      updateCallState(nextState);
      transitionConversationState('awaiting_call_confirmation', 'start_phone_confirmation');

      const questionTe = useRelationshipPrefix
        ? contact.relationshipTe
          ? `${contact.relationshipTe}, ${contact.teluguName} గారికి ఫోన్ చేయాలా?`
          : `${contact.teluguName} గారికి ఫోన్ చేయాలా?`
        : `${contact.teluguName} గారి ${phone.labelTe} నంబర్‌కు ఫోన్ చేయాలా?`;

      const questionEn = useRelationshipPrefix
        ? contact.relationshipEn
          ? `${contact.relationshipEn}, should I call ${contact.name}?`
          : `Should I call ${contact.name}?`
        : `Should I call ${contact.name} (${phone.labelEn}: ${phone.number})?`;

      const isUneditedDemo = getContactOrigin(contact) === 'demo';
      const phraseKey =
        useRelationshipPrefix && isUneditedDemo
          ? PHRASE_KEYS.confirmCallForContact(contact.id)
          : undefined;

      speakResponse(questionTe, questionEn, {
        phraseKey,
        sessionId,
        onSpeechFinished: () => {
          scheduleListeningAfterSpeech(
            sessionId,
            () => beginAutoListen('confirm_yes_no', sessionId),
            () => activateBigButtonFallback(callStateRef.current, 'mic_blocked'),
          );
        },
      });
    },
    [
      activateBigButtonFallback,
      beginAutoListen,
      clearListenDelayTimer,
      clearTelCheckTimer,
      markStarted,
      scheduleListeningAfterSpeech,
      speakResponse,
      transitionConversationState,
      updateActivePanel,
      updateCallState,
      updateMessagePrompt,
    ],
  );

  const startSingleOrMultiNumberPrompt = useCallback(
    (contact: Contact) => {
      markStarted();
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      clearListenDelayTimer();
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
      setFeedback(null);
      updateActivePanel('calling');

      if (contact.phones.length === 0) {
        updateCallState({
          status: 'missing_phone',
          query: undefined,
          selectedContact: undefined,
          selectedPhone: undefined,
          duplicateMatches: undefined,
          retryCount: 0,
          requiresBigButtonFallback: false,
          fallbackReason: null,
        });
        transitionConversationState('awaiting_command', 'missing_phone');
        const err = createAppFeedback('MISSING_PHONE');
        setFeedback(err);
        speakResponse(err.teluguMessage, err.englishMessage, {
          phraseKey: PHRASE_KEYS.MISSING_PHONE,
          sessionId,
          onSpeechFinished: () => {
            askAnythingElseAndListen(sessionId);
          },
        });
        return;
      }

      if (contact.phones.length === 1) {
        startPhoneConfirmationPrompt(contact, contact.phones[0], true);
        return;
      }

      const chooseState: CallFlowState = {
        status: 'choose_number',
        query: undefined,
        selectedContact: contact,
        selectedPhone: undefined,
        duplicateMatches: undefined,
        retryCount: 0,
        requiresBigButtonFallback: false,
        fallbackReason: null,
      };
      updateCallState(chooseState);
      transitionConversationState('awaiting_contact_choice', 'choose_number');

      const firstLabel = contact.phones[0].labelTe;
      const secondLabel = contact.phones[1].labelTe;
      speakResponse(
        `${contact.teluguName} గారికి ${contact.phones.length} నంబర్లు ఉన్నాయి. మొదటిది ${firstLabel}, రెండోది ${secondLabel}. మొదటిది లేదా రెండోది?`,
        `${contact.name} has ${contact.phones.length} numbers. First is ${contact.phones[0].labelEn}, second is ${contact.phones[1].labelEn}. First or second?`,
        {
          sessionId,
          onSpeechFinished: () => {
            scheduleListeningAfterSpeech(
              sessionId,
              () => beginAutoListen('choose_option', sessionId),
              () => activateBigButtonFallback(callStateRef.current, 'mic_blocked'),
            );
          },
        },
      );
    },
    [
      activateBigButtonFallback,
      askAnythingElseAndListen,
      beginAutoListen,
      clearListenDelayTimer,
      clearTelCheckTimer,
      markStarted,
      scheduleListeningAfterSpeech,
      speakResponse,
      startPhoneConfirmationPrompt,
      transitionConversationState,
      updateActivePanel,
      updateCallState,
      updateMessagePrompt,
    ],
  );

  const startDuplicateContactPrompt = useCallback(
    (matches: Contact[], query: string) => {
      markStarted();
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      clearListenDelayTimer();
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
      updateActivePanel('calling');

      const dupState: CallFlowState = {
        status: 'disambiguate_contact',
        duplicateMatches: matches,
        query,
        selectedContact: undefined,
        selectedPhone: undefined,
        retryCount: 0,
        requiresBigButtonFallback: false,
        fallbackReason: null,
      };
      updateCallState(dupState);
      transitionConversationState('awaiting_contact_choice', 'disambiguate_contact');
      setFeedback(createAppFeedback('DUPLICATE_CONTACT'));

      const first = matches[0];
      const second = matches[1];
      const questionTe =
        first && second
          ? `ఇద్దరు ఉన్నారు. మొదటిది ${first.teluguName}, రెండోది ${second.teluguName}. మొదటిది లేదా రెండోది?`
          : 'మొదటిది లేదా రెండోది?';
      const questionEn =
        first && second
          ? `Multiple matches found. First is ${first.name}, second is ${second.name}. First or second?`
          : 'First or second?';

      speakResponse(questionTe, questionEn, {
        phraseKey: first && second ? undefined : PHRASE_KEYS.ASK_FIRST_OR_SECOND,
        sessionId,
        onSpeechFinished: () => {
          scheduleListeningAfterSpeech(
            sessionId,
            () => beginAutoListen('choose_option', sessionId),
            () => activateBigButtonFallback(callStateRef.current, 'mic_blocked'),
          );
        },
      });
    },
    [
      activateBigButtonFallback,
      beginAutoListen,
      clearListenDelayTimer,
      clearTelCheckTimer,
      markStarted,
      scheduleListeningAfterSpeech,
      speakResponse,
      transitionConversationState,
      updateActivePanel,
      updateCallState,
      updateMessagePrompt,
    ],
  );

  const handleStopSpeaking = useCallback(() => {
    flowSessionIdRef.current += 1;
    clearListenDelayTimer();
    recognitionRef.current?.abort();
    stopSpeaking();
    clearTelCheckTimer();
    setIsSpeaking(false);
    setListeningState('idle');
    clearPendingCallContext({ keepReadyToDialCard: true });
    updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
    transitionConversationState('awaiting_command', 'stop_speaking');
    setFeedback(createAppFeedback('SPEAKING_STOPPED'));
  }, [
    clearListenDelayTimer,
    clearPendingCallContext,
    clearTelCheckTimer,
    transitionConversationState,
    updateMessagePrompt,
  ]);

  const handleReplayResponse = useCallback(() => {
    markStarted();
    flowSessionIdRef.current += 1;
    const sessionId = flowSessionIdRef.current;

    clearListenDelayTimer();
    recognitionRef.current?.abort();
    setListeningState('idle');
    setListeningPurpose('command');
    setFeedback(null);
    setIsSpeaking(false);

    const preferredLang = localeRef.current === 'en-IN' ? 'en' : 'te';
    const last = lastSpokenTextRef.current;
    const textToSpeak =
      preferredLang === 'en'
        ? (last.en || responseEn).trim()
        : (last.te || responseTe).trim();

    if (!textToSpeak) return;

    if (!isSpeechSynthesisSupported() && !(preferredLang === 'te' && last.phraseKey)) {
      setFeedback(createAppFeedback('SYNTHESIS_UNAVAILABLE'));
      return;
    }

    speakText({
      text: textToSpeak,
      phraseKey: preferredLang === 'te' ? last.phraseKey : undefined,
      preferredLanguage: preferredLang,
      onStart: () => {
        if (sessionId === flowSessionIdRef.current) {
          setIsSpeaking(true);
        }
      },
      onEnd: () => {
        setIsSpeaking(false);
      },
      onError: () => {
        setIsSpeaking(false);
        setFeedback(createAppFeedback('SYNTHESIS_UNAVAILABLE'));
      },
      onVoiceResolved: (resolved) => {
        if (!resolved.synthesisSupported) return;
        setCapabilities((prev) => ({
          ...prev,
          synthesisSupported: true,
          teluguVoiceAvailable: resolved.teluguVoiceAvailable,
          selectedVoiceName: resolved.selectedVoiceName,
        }));
      },
    });
  }, [clearListenDelayTimer, markStarted, responseEn, responseTe]);

  const handleUserMessageSubmit = useCallback(
    (senderName: string, content: string) => {
      markStarted();
      const trimmed = content.trim();
      if (!trimmed) {
        flowSessionIdRef.current += 1;
        const sessionId = flowSessionIdRef.current;
        const err = createAppFeedback('EMPTY_MESSAGE_CONTENT');
        setFeedback(err);
        speakResponse(err.teluguMessage, err.englishMessage, {
          phraseKey: PHRASE_KEYS.EMPTY_MESSAGE_CONTENT,
          sessionId,
          onSpeechFinished: () => {
            askAnythingElseAndListen(sessionId);
          },
        });
        return;
      }

      const newMessage: VoiceMessage = {
        id: `msg-user-${Date.now()}`,
        senderEn: senderName,
        senderTe: senderName,
        shortSenderTe: senderName,
        receivedLabel: 'మీరు అందించిన మెసేజ్ · Just now',
        content: trimmed,
        source: 'user',
      };

      updateMessages((prev) => [newMessage, ...prev]);
      readMessageAtIndex(0, 'single');
    },
    [
      askAnythingElseAndListen,
      markStarted,
      readMessageAtIndex,
      speakResponse,
      updateMessages,
    ],
  );

  const processCommandAlternatives = useCallback(
    (alternativesInput: string[]) => {
      markStarted();
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      setListeningPurpose('command');
      updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
      setFeedback(null);

      const candidates = alternativesInput.map((s) => s.trim()).filter(Boolean);
      if (candidates.length === 0) {
        setTranscript('');
        const emptyErr = createAppFeedback('EMPTY_TRANSCRIPT');
        setFeedback(emptyErr);
        speakResponse(emptyErr.teluguMessage, emptyErr.englishMessage, {
          phraseKey: PHRASE_KEYS.EMPTY_TRANSCRIPT,
          sessionId,
          onSpeechFinished: () => {
            askAnythingElseAndListen(sessionId);
          },
        });
        return;
      }

      const activeConvState = conversationStateRef.current;
      const latestCall = callStateRef.current;

      // In awaiting_call_confirmation, ONLY yes/no counts.
      if (
        activeConvState === 'awaiting_call_confirmation' &&
        latestCall.selectedContact &&
        latestCall.selectedPhone
      ) {
        for (const alt of candidates) {
          const answer = parseYesNoResponse(alt);
          if (answer === 'yes') {
            setTranscript(alt);
            executeConfirmedCall(latestCall.selectedContact, latestCall.selectedPhone, true);
            return;
          }
          if (answer === 'no') {
            setTranscript(alt);
            cancelCallWithVoice();
            return;
          }
        }
        setTranscript(candidates[0]);
        cancelCallWithVoice(
          'స్పష్టంగా వినిపించలేదు. సరే, ఫోన్ చేయలేదు.',
          'Could not hear clearly. Okay, call cancelled.',
          PHRASE_KEYS.UNCLEAR_CANCELLED,
        );
        return;
      }

      let matchedAlt = candidates[0];
      let matchedIntent: VoiceCommandIntent = { type: 'unknown', rawText: candidates[0] };

      for (const alt of candidates) {
        const intent = parseVoiceCommand(alt);
        if (intent.type !== 'unknown') {
          matchedAlt = alt;
          matchedIntent = intent;
          break;
        }
      }

      setTranscript(matchedAlt);

      switch (matchedIntent.type) {
        case 'stop': {
          handleStopSpeaking();
          return;
        }
        case 'confirm': {
          if (
            activeConvState === 'reading_messages' &&
            messagePromptRef.current.awaitingNextConfirmation
          ) {
            readMessageAtIndex(currentMessageIndexRef.current + 1, 'single');
          } else {
            speakResponse(
              'ముందుగా ఎవరికి ఫోన్ చేయాలో లేదా ఏ మెసేజ్ చదవాలో చెప్పండి.',
              'Please say who to call or ask to read a message.',
              {
                sessionId,
                onSpeechFinished: () => {
                  askAnythingElseAndListen(sessionId);
                },
              },
            );
          }
          return;
        }
        case 'cancel': {
          if (
            activeConvState === 'awaiting_contact_name' ||
            activeConvState === 'awaiting_contact_choice' ||
            activeConvState === 'awaiting_call_confirmation' ||
            (latestCall.status !== 'idle' && latestCall.status !== 'ready_to_dial')
          ) {
            cancelCallWithVoice();
          } else if (activeConvState === 'reading_messages') {
            stopReadingWithVoice();
          } else {
            goIdleWithTapAgainNotice(sessionId);
          }
          return;
        }
        case 'check_messages': {
          handleCheckMessages();
          return;
        }
        case 'read_all_messages': {
          readMessageAtIndex(0, 'all');
          return;
        }
        case 'next_message': {
          handleNextMessage();
          return;
        }
        case 'previous_message': {
          handlePreviousMessage();
          return;
        }
        case 'read_sender_message': {
          const senderQueries: string[] = [];
          for (const alt of candidates) {
            const altIntent = parseVoiceCommand(alt);
            if (altIntent.type === 'read_sender_message') {
              senderQueries.push(altIntent.senderQuery);
            }
          }
          handleReadSenderMessage(
            senderQueries.length > 0 ? senderQueries : [matchedIntent.senderQuery],
          );
          return;
        }
        case 'repeat': {
          if (activePanelRef.current === 'messages' || /చదువు|read/i.test(matchedAlt)) {
            readMessageAtIndex(currentMessageIndexRef.current, 'single');
          } else {
            handleReplayResponse();
          }
          return;
        }
        case 'read_message': {
          readMessageAtIndex(currentMessageIndexRef.current, 'single');
          return;
        }
        case 'call': {
          const callQueries: string[] = [];
          for (const alt of candidates) {
            const altIntent = parseVoiceCommand(alt);
            if (altIntent.type === 'call' && altIntent.query) {
              callQueries.push(altIntent.query);
            }
          }

          if (callQueries.length === 0) {
            askForContactName();
            return;
          }

          const matchResult = findBestContactMatchFromAlternatives(callQueries);
          if (matchResult.status === 'not_found') {
            askForContactName(callQueries[0]);
            return;
          }

          if (matchResult.status === 'duplicate') {
            startDuplicateContactPrompt(matchResult.matches, matchResult.query);
            return;
          }

          startSingleOrMultiNumberPrompt(matchResult.contact);
          return;
        }
        case 'unknown':
        default: {
          if (activeConvState === 'awaiting_contact_name') {
            const nameMatch = findBestContactMatchFromAlternatives(candidates);
            if (nameMatch.status === 'matched') {
              startSingleOrMultiNumberPrompt(nameMatch.contact);
              return;
            }
            if (nameMatch.status === 'duplicate') {
              startDuplicateContactPrompt(nameMatch.matches, nameMatch.query);
              return;
            }
            const unknownErr = createAppFeedback('UNKNOWN_CONTACT');
            updateCallState({
              status: 'unknown_contact',
              query: undefined,
              selectedContact: undefined,
              selectedPhone: undefined,
              duplicateMatches: undefined,
              retryCount: 0,
              requiresBigButtonFallback: false,
              fallbackReason: null,
            });
            transitionConversationState('awaiting_command', 'manual_contact_not_found');
            setFeedback(unknownErr);
            speakResponse(unknownErr.teluguMessage, unknownErr.englishMessage, {
              phraseKey: PHRASE_KEYS.UNKNOWN_CONTACT,
              sessionId,
              onSpeechFinished: () => {
                askAnythingElseAndListen(sessionId);
              },
            });
            return;
          }

          const directContactMatch = findBestContactMatchFromAlternatives(candidates);
          if (directContactMatch.status === 'matched') {
            startSingleOrMultiNumberPrompt(directContactMatch.contact);
            return;
          }
          if (directContactMatch.status === 'duplicate') {
            startDuplicateContactPrompt(
              directContactMatch.matches,
              directContactMatch.query,
            );
            return;
          }

          const unknownCmd = createAppFeedback('UNKNOWN_COMMAND');
          setFeedback(unknownCmd);
          speakResponse(unknownCmd.teluguMessage, unknownCmd.englishMessage, {
            phraseKey: PHRASE_KEYS.UNKNOWN_COMMAND,
            sessionId,
            onSpeechFinished: () => {
              askAnythingElseAndListen(sessionId);
            },
          });
        }
      }
    },
    [
      askAnythingElseAndListen,
      askForContactName,
      cancelCallWithVoice,
      clearTelCheckTimer,
      executeConfirmedCall,
      findBestContactMatchFromAlternatives,
      goIdleWithTapAgainNotice,
      handleCheckMessages,
      handleNextMessage,
      handlePreviousMessage,
      handleReadSenderMessage,
      handleReplayResponse,
      handleStopSpeaking,
      markStarted,
      readMessageAtIndex,
      speakResponse,
      startDuplicateContactPrompt,
      startSingleOrMultiNumberPrompt,
      stopReadingWithVoice,
      transitionConversationState,
      updateCallState,
      updateMessagePrompt,
    ],
  );

  const processCommandAlternativesRef = useRef(processCommandAlternatives);
  processCommandAlternativesRef.current = processCommandAlternatives;

  const handleFirstTapStart = useCallback(() => {
    if (hasStartedRef.current) return;
    markStarted();

    flowSessionIdRef.current += 1;
    const sessionId = flowSessionIdRef.current;
    followUpSilentRoundsRef.current = 0;

    clearListenDelayTimer();
    recognitionRef.current?.abort();
    clearTelCheckTimer();
    setIsSpeaking(false);
    setFeedback(null);
    setTranscript('');
    clearPendingCallContext();
    updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
    transitionConversationState('awaiting_command', 'first_tap_start');

    speakResponse(
      'నమస్కారం, నేను బుజ్జిని. ఫోన్ చేయాలా, మెసేజ్ చదవాలా? బీప్ వచ్చిన తర్వాత మాట్లాడండి.',
      'Hello, I am Bujji. Would you like to make a call or read messages? Please speak after the beep.',
      {
        phraseKey: PHRASE_KEYS.WELCOME_PROMPT,
        sessionId,
        onSpeechFinished: () => {
          scheduleListeningAfterSpeech(sessionId, () => {
            beginFollowUpListen(sessionId, 0);
          });
        },
      },
    );
  }, [
    beginFollowUpListen,
    clearListenDelayTimer,
    clearPendingCallContext,
    clearTelCheckTimer,
    markStarted,
    scheduleListeningAfterSpeech,
    speakResponse,
    transitionConversationState,
    updateMessagePrompt,
  ]);

  const handleRootClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (hasStartedRef.current) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          '[data-skip-first-tap="true"], input, textarea, select, a',
        )
      ) {
        return;
      }
      handleFirstTapStart();
    },
    [handleFirstTapStart],
  );

  const handleStartListening = useCallback(() => {
    markStarted();
    if (!isSpeechRecognitionSupported()) {
      setFeedback(createAppFeedback('SPEECH_RECOGNITION_UNAVAILABLE'));
      return;
    }

    flowSessionIdRef.current += 1;
    const sessionId = flowSessionIdRef.current;
    followUpSilentRoundsRef.current = 0;

    const wasSpeakingBeforeTap = isCurrentlySpeaking();
    clearListenDelayTimer();
    stopSpeaking();
    clearTelCheckTimer();
    setIsSpeaking(false);
    setFeedback(null);
    setTranscript('');
    setListeningPurpose('command');
    updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
    if (conversationStateRef.current === 'idle') {
      transitionConversationState('awaiting_command', 'manual_mic_start');
    }

    recognitionRef.current?.abort();
    setListeningState('starting');

    const startManualRecognition = () => {
      if (sessionId !== flowSessionIdRef.current) return;
      if (isCurrentlySpeaking()) {
        scheduleListeningAfterSpeech(sessionId, startManualRecognition);
        return;
      }

      setTranscript('');
      const session = startVoiceRecognition({
        locale: localeRef.current,
        onStart: () => {
          if (sessionId === flowSessionIdRef.current) {
            setTranscript('');
            setListeningState('listening');
          }
        },
        onInterim: (interim) => {
          if (sessionId === flowSessionIdRef.current) {
            setTranscript(interim);
          }
        },
        onFinal: (finalText, alternatives) => {
          if (sessionId !== flowSessionIdRef.current) return;
          setListeningState('idle');
          processCommandAlternatives(alternatives.length > 0 ? alternatives : [finalText]);
        },
        onError: (errorCode, detail) => {
          if (sessionId !== flowSessionIdRef.current) return;
          setListeningState('idle');
          const errFeedback = createAppFeedback(errorCode, detail);
          setFeedback(errFeedback);
          const canContinueFollowUp =
            errorCode !== 'MIC_PERMISSION_DENIED' &&
            errorCode !== 'SPEECH_RECOGNITION_UNAVAILABLE';
          if (canContinueFollowUp) {
            clearPendingCallContext({ keepReadyToDialCard: true });
            transitionConversationState('awaiting_command', 'manual_recognition_error');
          } else {
            transitionConversationState('idle', 'manual_mic_denied');
          }
          speakResponse(errFeedback.teluguMessage, errFeedback.englishMessage, {
            phraseKey:
              errorCode === 'EMPTY_TRANSCRIPT'
                ? PHRASE_KEYS.EMPTY_TRANSCRIPT
                : undefined,
            sessionId,
            onSpeechFinished: canContinueFollowUp
              ? () => askAnythingElseAndListen(sessionId)
              : undefined,
          });
        },
        onEnd: () => {
          if (sessionId === flowSessionIdRef.current) {
            setListeningState('idle');
          }
        },
      });

      if (!session) {
        setListeningState('idle');
        return;
      }

      recognitionRef.current = session;
    };

    if (wasSpeakingBeforeTap) {
      scheduleListeningAfterSpeech(sessionId, startManualRecognition);
    } else {
      void ensureMicPermissionOnce().then((permission) => {
        if (sessionId !== flowSessionIdRef.current) return;
        if (permission === 'denied') {
          setListeningState('idle');
          setFeedback(createAppFeedback('MIC_PERMISSION_DENIED'));
          return;
        }
        startManualRecognition();
      });
    }
  }, [
    askAnythingElseAndListen,
    clearListenDelayTimer,
    clearPendingCallContext,
    clearTelCheckTimer,
    locale,
    markStarted,
    processCommandAlternatives,
    scheduleListeningAfterSpeech,
    speakResponse,
    transitionConversationState,
    updateMessagePrompt,
  ]);

  const handleStopListening = useCallback(() => {
    flowSessionIdRef.current += 1;
    clearListenDelayTimer();
    recognitionRef.current?.stop();
    setListeningState('idle');
    setListeningPurpose('command');
  }, [clearListenDelayTimer]);

  const handleLocaleChange = useCallback(
    (nextLocale: RecognitionLocale) => {
      const wasStarted = hasStartedRef.current;
      const changed = localeRef.current !== nextLocale;
      localeRef.current = nextLocale;
      setLocale(nextLocale);
      markStarted();

      const preferredLang = nextLocale === 'en-IN' ? 'en' : 'te';
      const avail = resolveVoiceAvailability(preferredLang);
      setCapabilities((prev) => ({
        ...prev,
        synthesisSupported: avail.synthesisSupported,
        teluguVoiceAvailable: avail.teluguVoiceAvailable,
        selectedVoiceName: avail.selectedVoiceName,
      }));

      if (wasStarted && !changed) {
        return;
      }

      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      followUpSilentRoundsRef.current = 0;

      clearListenDelayTimer();
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      stopSpeaking();
      setIsSpeaking(false);
      setListeningState('idle');
      clearPendingCallContext({ keepReadyToDialCard: true });
      setFeedback(null);
      updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
      transitionConversationState('awaiting_command', 'locale_change');

      const teMsg =
        nextLocale === 'en-IN'
          ? 'ఇంగ్లీష్ భాషలోకి మార్చాను. "Call Amma" లేదా "Read my latest message" అని చెప్పండి.'
          : 'తెలుగు భాషలోకి మార్చాను. "అమ్మకి ఫోన్ చేయి" లేదా "మెసేజ్ చదువు" అని చెప్పండి.';
      const enMsg =
        nextLocale === 'en-IN'
          ? 'Switched to English. Say Call Amma or Read my latest message after the beep.'
          : 'Switched to Telugu. Say Amma ki phone cheyi or Message chaduvu after the beep.';

      speakResponse(teMsg, enMsg, {
        sessionId,
        onSpeechFinished: () => {
          scheduleListeningAfterSpeech(sessionId, () => {
            beginFollowUpListen(sessionId, 0);
          });
        },
      });
    },
    [
      beginFollowUpListen,
      clearListenDelayTimer,
      clearPendingCallContext,
      clearTelCheckTimer,
      markStarted,
      scheduleListeningAfterSpeech,
      speakResponse,
      transitionConversationState,
      updateMessagePrompt,
    ],
  );

  const handleOpenContactEditor = useCallback(() => {
    flowSessionIdRef.current += 1;
    clearListenDelayTimer();
    recognitionRef.current?.abort();
    clearTelCheckTimer();
    stopSpeaking();
    setIsSpeaking(false);
    setListeningState('idle');
    clearPendingCallContext();
    updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
    transitionConversationState('idle', 'open_contact_editor');
    setFeedback(null);
    setIsContactEditorOpen(true);
  }, [
    clearListenDelayTimer,
    clearPendingCallContext,
    clearTelCheckTimer,
    transitionConversationState,
    updateMessagePrompt,
  ]);

  const handleSaveContact = useCallback(
    (saved: Contact) => {
      updateContacts((prev) => {
        const exists = prev.some((c) => c.id === saved.id);
        if (exists) {
          return prev.map((c) => (c.id === saved.id ? saved : c));
        }
        return [saved, ...prev];
      });
    },
    [updateContacts],
  );

  const handleDeleteContact = useCallback(
    (contactId: string) => {
      updateContacts((prev) => prev.filter((c) => c.id !== contactId));
    },
    [updateContacts],
  );

  const handleResetToDemoContacts = useCallback(() => {
    void getDemoContacts()
      .then((demoContacts) => {
        updateContacts(() => demoContacts);
      })
      .catch(() => {
        updateContacts((prev) => prev.filter((c) => getContactOrigin(c) === 'demo'));
      });
  }, [updateContacts]);

  const handleDeleteAllMyContacts = useCallback(() => {
    updateContacts((prev) => prev.filter((c) => getContactOrigin(c) === 'demo'));
  }, [updateContacts]);

  const isListeningForCallAnswer =
    listeningState === 'listening' &&
    (listeningPurpose === 'confirm_yes_no' ||
      listeningPurpose === 'choose_option' ||
      listeningPurpose === 'ask_contact_name');

  const isListeningForNextMessage =
    listeningState === 'listening' && listeningPurpose === 'confirm_next_message';

  const isFollowingUp =
    listeningState === 'listening' && listeningPurpose === 'follow_up_command';

  return (
    <div
      onClick={handleRootClick}
      data-conversation-state={conversationState}
      className="min-h-screen bg-slate-50 text-slate-900 flex flex-col"
    >
      <HeaderGreeting
        onOpenContactEditor={handleOpenContactEditor}
        isContactEditorOpen={isContactEditorOpen}
      />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6">
        {isContactEditorOpen ? (
          <div data-skip-first-tap="true">
            <ContactEditorScreen
              contacts={contacts}
              onSaveContact={handleSaveContact}
              onDeleteContact={handleDeleteContact}
              onResetToDemo={handleResetToDemoContacts}
              onDeleteAllMyContacts={handleDeleteAllMyContacts}
              onBack={() => setIsContactEditorOpen(false)}
            />
          </div>
        ) : (
          <>
            {feedback && (
              <div data-skip-first-tap="true">
                <ErrorBanner
                  feedback={feedback}
                  onDismiss={() => setFeedback(null)}
                  onRetryVoice={
                    capabilities.recognitionSupported ? handleStartListening : undefined
                  }
                />
              </div>
            )}

            <VoiceConsole
              hasStarted={hasStarted}
              listeningState={listeningState}
              isSpeaking={isSpeaking}
              isFollowingUp={isFollowingUp}
              transcript={transcript}
              responseTe={responseTe}
              responseEn={responseEn}
              activePanel={activePanel}
              locale={locale}
              capabilities={capabilities}
              onLocaleChange={handleLocaleChange}
              onFirstTapStart={handleFirstTapStart}
              onStartListening={handleStartListening}
              onStopListening={handleStopListening}
              onStopSpeaking={handleStopSpeaking}
              onReplayResponse={handleReplayResponse}
              onSelectPanel={(panel) => {
                markStarted();
                setFeedback(null);
                updateActivePanel(panel);
                transitionConversationState(
                  panel === 'messages' ? 'reading_messages' : 'awaiting_command',
                  `select_panel_${panel}`,
                );
              }}
              onSubmitTextCommand={(cmd) => processCommandAlternatives([cmd])}
            />

            {activePanel === 'calling' && (
              <CallingPanel
                contacts={contacts}
                callState={callState}
                isListeningForAnswer={isListeningForCallAnswer}
                onSelectContact={startSingleOrMultiNumberPrompt}
                onSelectPhone={(contact, phone) =>
                  startPhoneConfirmationPrompt(contact, phone, false)
                }
                onConfirmCall={() => {
                  if (callState.selectedContact && callState.selectedPhone) {
                    executeConfirmedCall(
                      callState.selectedContact,
                      callState.selectedPhone,
                      false,
                    );
                  }
                }}
                onCancelCall={() => cancelCallWithVoice()}
                onResetCallFlow={() => {
                  flowSessionIdRef.current += 1;
                  clearTelCheckTimer();
                  clearPendingCallContext();
                  transitionConversationState('awaiting_command', 'reset_call_flow');
                  setFeedback(null);
                }}
                onOpenContactEditor={handleOpenContactEditor}
              />
            )}

            {activePanel === 'messages' && (
              <MessageReaderPanel
                messages={messages}
                currentIndex={currentMessageIndex}
                isSpeaking={isSpeaking}
                isListeningForNext={isListeningForNextMessage}
                messagePrompt={messagePrompt}
                onSelectIndex={(idx) => {
                  markStarted();
                  flowSessionIdRef.current += 1;
                  stopSpeaking();
                  setIsSpeaking(false);
                  setFeedback(null);
                  updateMessagePrompt(EMPTY_MESSAGE_PROMPT);
                  updateCurrentMessageIndex(idx);
                }}
                onReadCurrent={() => {
                  markStarted();
                  readMessageAtIndex(currentMessageIndexRef.current, 'single');
                }}
                onReadAll={() => {
                  markStarted();
                  readMessageAtIndex(0, 'all');
                }}
                onNext={() => {
                  markStarted();
                  handleNextMessage();
                }}
                onPrevious={() => {
                  markStarted();
                  handlePreviousMessage();
                }}
                onRepeat={() => {
                  markStarted();
                  readMessageAtIndex(currentMessageIndexRef.current, 'single');
                }}
                onStopReading={handleStopSpeaking}
                onUserMessageSubmit={handleUserMessageSubmit}
                onEmptyMessageAttempt={() => {
                  markStarted();
                  flowSessionIdRef.current += 1;
                  const sessionId = flowSessionIdRef.current;
                  const err = createAppFeedback('EMPTY_MESSAGE_CONTENT');
                  setFeedback(err);
                  speakResponse(err.teluguMessage, err.englishMessage, {
                    phraseKey: PHRASE_KEYS.EMPTY_MESSAGE_CONTENT,
                    sessionId,
                    onSpeechFinished: () => {
                      askAnythingElseAndListen(sessionId);
                    },
                  });
                }}
              />
            )}
          </>
        )}
      </main>

      <footer className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-4 border-t border-slate-200 text-xs sm:text-sm text-slate-600 flex flex-wrap items-center justify-between gap-2">
        <span>బుజ్జి (Bujji) · టెక్నాలజీ మనుషులకు అనుగుణంగా ఉండాలి</span>
        <div data-skip-first-tap="true" className="flex flex-wrap items-center gap-3">
          <span>
            Privacy-first · Saved locally · No cloud uploads
          </span>
          {!isContactEditorOpen && (
            <button
              type="button"
              onClick={handleOpenContactEditor}
              aria-label="కాంటాక్టులు మార్చండి, కుటుంబ సభ్యుల సెటప్ (Edit contacts for caregiver setup)"
              className="text-xs underline text-slate-600 hover:text-slate-900 cursor-pointer py-1"
            >
              కాంటాక్టులు మార్చండి · Edit contacts
            </button>
          )}
        </div>
      </footer>

      <BigConfirmationOverlay
        callState={callState}
        messagePrompt={messagePrompt}
        onConfirmCallViaOverlay={() => {
          if (callState.selectedContact && callState.selectedPhone) {
            executeConfirmedCall(
              callState.selectedContact,
              callState.selectedPhone,
              false,
            );
          }
        }}
        onSelectContact={startSingleOrMultiNumberPrompt}
        onSelectPhone={(contact, phone) =>
          startPhoneConfirmationPrompt(contact, phone, false)
        }
        onConfirmNextMessage={() => {
          const nextIdx = currentMessageIndexRef.current + 1;
          readMessageAtIndex(nextIdx, 'single');
        }}
        onCancelNextMessage={() => stopReadingWithVoice()}
        onCancel={() => cancelCallWithVoice()}
      />

      <a
        ref={dialerAnchorRef}
        href="tel:"
        className="sr-only"
        tabIndex={-1}
      >
        Dial contact
      </a>
    </div>
  );
}
