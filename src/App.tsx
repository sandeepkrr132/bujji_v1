import { useCallback, useEffect, useRef, useState } from 'react';
import { BigConfirmationOverlay } from './components/BigConfirmationOverlay';
import { CallingPanel } from './components/CallingPanel';
import { ErrorBanner } from './components/ErrorBanner';
import { HeaderGreeting } from './components/HeaderGreeting';
import { MessageReaderPanel } from './components/MessageReaderPanel';
import { VoiceConsole } from './components/VoiceConsole';
import { DEMO_CONTACTS, DEMO_MESSAGES } from './data/demoData';
import type {
  ActivePanel,
  AppFeedback,
  CallFlowState,
  Contact,
  ListeningPurpose,
  ListeningState,
  PhoneNumberOption,
  SpeechCapabilities,
  VoiceCommandIntent,
  VoiceMessage,
} from './types/bujji';
import {
  parseOrdinalOrCancelResponse,
  parseVoiceCommand,
  parseYesNoResponse,
} from './utils/commandParser';
import {
  matchContacts,
  sanitizeTelHref,
  type ContactMatchResult,
} from './utils/contactMatcher';
import { createAppFeedback } from './utils/errorMessages';
import { PHRASE_KEYS } from './utils/phraseAudio';
import {
  isSpeechRecognitionSupported,
  startVoiceRecognition,
  type RecognitionLocale,
  type VoiceRecognitionSession,
} from './utils/speechRecognition';
import {
  isSpeechSynthesisSupported,
  resolveVoiceAvailability,
  speakText,
  stopSpeaking,
  unlockSpeechSynthesis,
} from './utils/speechSynthesis';

const INITIAL_RESPONSE_TE =
  'నమస్కారం! మీరు "అమ్మకి ఫోన్ చేయి" లేదా "మెసేజ్ చదువు" అని చెప్పవచ్చు.';
const INITIAL_RESPONSE_EN =
  'Hello! You can say "Call Amma" or "Read my latest message", or tap a button below.';

export default function App() {
  const [contacts] = useState<Contact[]>(DEMO_CONTACTS);
  const [messages, setMessages] = useState<VoiceMessage[]>(DEMO_MESSAGES);
  const [selectedMessageId, setSelectedMessageId] = useState<string>(
    DEMO_MESSAGES[0]?.id ?? '',
  );

  const [activePanel, setActivePanel] = useState<ActivePanel>('calling');
  const [listeningState, setListeningState] = useState<ListeningState>('idle');
  const [listeningPurpose, setListeningPurpose] = useState<ListeningPurpose>('command');
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [locale, setLocale] = useState<RecognitionLocale>('te-IN');

  const [transcript, setTranscript] = useState<string>('');
  const [responseTe, setResponseTe] = useState<string>(INITIAL_RESPONSE_TE);
  const [responseEn, setResponseEn] = useState<string>(INITIAL_RESPONSE_EN);
  const [feedback, setFeedback] = useState<AppFeedback | null>(null);

  const [callState, setCallState] = useState<CallFlowState>({ status: 'idle' });

  const [capabilities, setCapabilities] = useState<SpeechCapabilities>(() => ({
    recognitionSupported: isSpeechRecognitionSupported(),
    synthesisSupported: isSpeechSynthesisSupported(),
    teluguVoiceAvailable: false,
    selectedVoiceName: null,
  }));

  const recognitionRef = useRef<VoiceRecognitionSession | null>(null);
  const dialerAnchorRef = useRef<HTMLAnchorElement | null>(null);
  const lastSpokenTextRef = useRef<string>(INITIAL_RESPONSE_TE);
  const lastSpokenPhraseKeyRef = useRef<string | undefined>(PHRASE_KEYS.GREETING_INTRO);
  const callStateRef = useRef<CallFlowState>({ status: 'idle' });
  const flowSessionIdRef = useRef<number>(0);
  const telCheckTimerRef = useRef<number | null>(null);

  const updateCallState = useCallback((next: CallFlowState) => {
    callStateRef.current = next;
    setCallState(next);
  }, []);

  const clearTelCheckTimer = useCallback(() => {
    if (telCheckTimerRef.current !== null) {
      window.clearTimeout(telCheckTimerRef.current);
      telCheckTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    const updateVoices = () => {
      const avail = resolveVoiceAvailability();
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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedText = params.get('text')?.trim();
    const sharedSender = params.get('sender')?.trim() || params.get('title')?.trim();
    if (sharedText) {
      const sharedMessage: VoiceMessage = {
        id: `msg-shared-${Date.now()}`,
        senderEn: sharedSender || 'Shared Message',
        senderTe: sharedSender || 'షేర్ చేసిన మెసేజ్',
        receivedLabel: 'మీరు షేర్ చేసిన మెసేజ్ · Shared Text',
        content: sharedText,
        source: 'user',
      };
      setMessages((prev) => [sharedMessage, ...prev]);
      setSelectedMessageId(sharedMessage.id);
      setActivePanel('messages');
      setResponseTe('మీరు షేర్ చేసిన మెసేజ్ తెరిచాను. వినడానికి "చదువు" నొక్కండి.');
      setResponseEn('Opened your shared message. Tap Read to hear it aloud.');
    }
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopSpeaking();
      clearTelCheckTimer();
    };
  }, [clearTelCheckTimer]);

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
      const speechPayload = options?.ttsText ?? teText;
      lastSpokenTextRef.current = speechPayload;
      lastSpokenPhraseKeyRef.current = options?.phraseKey;

      const targetSession = options?.sessionId ?? flowSessionIdRef.current;

      const handleDone = () => {
        setIsSpeaking(false);
        if (targetSession === flowSessionIdRef.current) {
          options?.onSpeechFinished?.();
        }
      };

      const availability = speakText({
        text: speechPayload,
        phraseKey: options?.phraseKey,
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

  const activateBigButtonFallback = useCallback(
    (baseState: CallFlowState, reason: 'mic_blocked' | 'tel_blocked') => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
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
    [speakResponse, updateCallState],
  );

  const cancelCallWithVoice = useCallback(
    (
      reasonTe = 'సరే, ఫోన్ చేయలేదు',
      reasonEn = 'Okay, did not make the call.',
      phraseKey: string = PHRASE_KEYS.CONFIRM_NO_CANCELLED,
    ) => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      setListeningState('idle');
      setListeningPurpose('command');

      updateCallState({
        status: 'cancelled',
        requiresBigButtonFallback: false,
        fallbackReason: null,
      });
      setFeedback(createAppFeedback('CALL_CANCELLED'));
      speakResponse(reasonTe, reasonEn, { phraseKey, sessionId });
    },
    [clearTelCheckTimer, speakResponse, updateCallState],
  );

  const executeConfirmedCall = useCallback(
    (contact: Contact, phone: PhoneNumberOption, viaVoice: boolean) => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      setListeningState('idle');
      setListeningPurpose('command');
      setFeedback(null);

      const readyState: CallFlowState = {
        status: 'ready_to_dial',
        selectedContact: contact,
        selectedPhone: phone,
        requiresBigButtonFallback: false,
        fallbackReason: null,
      };
      updateCallState(readyState);

      speakResponse(
        'సరే, ఫోన్ చేస్తున్నాను',
        `Calling ${contact.name} (${phone.number})...`,
        { phraseKey: PHRASE_KEYS.CONFIRM_YES_CALLING, sessionId },
      );

      if (viaVoice) {
        let blockedImmediately = false;
        try {
          if (dialerAnchorRef.current) {
            dialerAnchorRef.current.href = sanitizeTelHref(phone.number);
            dialerAnchorRef.current.click();
          } else {
            blockedImmediately = true;
          }
        } catch {
          blockedImmediately = true;
        }

        if (blockedImmediately) {
          activateBigButtonFallback(readyState, 'tel_blocked');
          return;
        }

        telCheckTimerRef.current = window.setTimeout(() => {
          telCheckTimerRef.current = null;
          if (sessionId !== flowSessionIdRef.current) return;
          if (document.visibilityState === 'visible' && document.hasFocus()) {
            activateBigButtonFallback(readyState, 'tel_blocked');
          }
        }, 900);
      }
    },
    [activateBigButtonFallback, clearTelCheckTimer, speakResponse, updateCallState],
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

  const beginAutoListen = useCallback(
    (
      purpose: 'confirm_yes_no' | 'choose_option' | 'ask_contact_name',
      expectedSessionId: number,
    ) => {
      if (expectedSessionId !== flowSessionIdRef.current) return;

      const currentCall = callStateRef.current;

      if (!isSpeechRecognitionSupported()) {
        if (purpose === 'ask_contact_name') {
          const err = createAppFeedback('UNKNOWN_CONTACT');
          updateCallState({ status: 'unknown_contact', query: currentCall.query });
          setFeedback(err);
          speakResponse(err.teluguMessage, err.englishMessage, {
            phraseKey: PHRASE_KEYS.UNKNOWN_CONTACT,
            sessionId: expectedSessionId,
          });
        } else {
          activateBigButtonFallback(currentCall, 'mic_blocked');
        }
        return;
      }

      recognitionRef.current?.abort();
      setListeningPurpose(purpose);
      setListeningState('listening');

      const handleUnclearOrSilent = () => {
        if (expectedSessionId !== flowSessionIdRef.current) return;
        const latestCall = callStateRef.current;

        if (purpose === 'ask_contact_name') {
          const unknownErr = createAppFeedback('UNKNOWN_CONTACT');
          updateCallState({ status: 'unknown_contact', query: latestCall.query });
          setFeedback(unknownErr);
          speakResponse(unknownErr.teluguMessage, unknownErr.englishMessage, {
            phraseKey: PHRASE_KEYS.UNKNOWN_CONTACT,
            sessionId: expectedSessionId,
          });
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
              beginAutoListen(purpose, expectedSessionId);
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
        locale,
        onStart: () => {
          if (expectedSessionId === flowSessionIdRef.current) {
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

          const latestCall = callStateRef.current;

          if (purpose === 'ask_contact_name') {
            // Check if user cancelled instead of naming a contact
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
            updateCallState({ status: 'unknown_contact', query: candidates[0] });
            setFeedback(unknownErr);
            speakResponse(unknownErr.teluguMessage, unknownErr.englishMessage, {
              phraseKey: PHRASE_KEYS.UNKNOWN_CONTACT,
              sessionId: expectedSessionId,
            });
            return;
          }

          if (purpose === 'confirm_yes_no') {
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
            updateCallState({ status: 'unknown_contact', query: callStateRef.current.query });
            setFeedback(err);
            speakResponse(err.teluguMessage, err.englishMessage, {
              phraseKey: PHRASE_KEYS.UNKNOWN_CONTACT,
              sessionId: expectedSessionId,
            });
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
          updateCallState({ status: 'unknown_contact', query: currentCall.query });
          setFeedback(err);
          speakResponse(err.teluguMessage, err.englishMessage, {
            phraseKey: PHRASE_KEYS.UNKNOWN_CONTACT,
            sessionId: expectedSessionId,
          });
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
      cancelCallWithVoice,
      executeConfirmedCall,
      findBestContactMatchFromAlternatives,
      locale,
      speakResponse,
      updateCallState,
    ],
  );

  const askForContactName = useCallback(
    (unmatchedQuery?: string) => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      setActivePanel('calling');
      setFeedback(null);

      updateCallState({
        status: 'awaiting_contact_name',
        query: unmatchedQuery,
        retryCount: 0,
        requiresBigButtonFallback: false,
        fallbackReason: null,
      });

      speakResponse(
        'ఎవరికి ఫోన్ చేయాలి?',
        'Who would you like to call? Please say a contact name.',
        {
          phraseKey: PHRASE_KEYS.ASK_WHO_TO_CALL,
          sessionId,
          onSpeechFinished: () => {
            beginAutoListen('ask_contact_name', sessionId);
          },
        },
      );
    },
    [beginAutoListen, clearTelCheckTimer, speakResponse, updateCallState],
  );

  const startPhoneConfirmationPrompt = useCallback(
    (contact: Contact, phone: PhoneNumberOption, useRelationshipPrefix = false) => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      setFeedback(null);
      setActivePanel('calling');

      const nextState: CallFlowState = {
        status: 'confirm_single',
        selectedContact: contact,
        selectedPhone: phone,
        retryCount: 0,
        requiresBigButtonFallback: false,
        fallbackReason: null,
      };
      updateCallState(nextState);

      const questionTe = useRelationshipPrefix
        ? `${contact.relationshipTe}, ${contact.teluguName} గారికి ఫోన్ చేయాలా?`
        : `${contact.teluguName} గారి ${phone.labelTe} నంబర్‌కు ఫోన్ చేయాలా?`;

      const questionEn = useRelationshipPrefix
        ? `${contact.relationshipEn}, should I call ${contact.name}?`
        : `Should I call ${contact.name} (${phone.labelEn}: ${phone.number})?`;

      const phraseKey = useRelationshipPrefix
        ? PHRASE_KEYS.confirmCallForContact(contact.id)
        : undefined;

      speakResponse(questionTe, questionEn, {
        phraseKey,
        sessionId,
        onSpeechFinished: () => {
          beginAutoListen('confirm_yes_no', sessionId);
        },
      });
    },
    [beginAutoListen, clearTelCheckTimer, speakResponse, updateCallState],
  );

  const startSingleOrMultiNumberPrompt = useCallback(
    (contact: Contact) => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      setFeedback(null);
      setActivePanel('calling');

      if (contact.phones.length === 0) {
        updateCallState({
          status: 'missing_phone',
          selectedContact: contact,
          requiresBigButtonFallback: false,
        });
        const err = createAppFeedback('MISSING_PHONE');
        setFeedback(err);
        speakResponse(err.teluguMessage, err.englishMessage, {
          phraseKey: PHRASE_KEYS.MISSING_PHONE,
          sessionId,
        });
        return;
      }

      if (contact.phones.length === 1) {
        startPhoneConfirmationPrompt(contact, contact.phones[0], true);
        return;
      }

      const chooseState: CallFlowState = {
        status: 'choose_number',
        selectedContact: contact,
        retryCount: 0,
        requiresBigButtonFallback: false,
        fallbackReason: null,
      };
      updateCallState(chooseState);

      const firstLabel = contact.phones[0].labelTe;
      const secondLabel = contact.phones[1].labelTe;
      speakResponse(
        `${contact.teluguName} గారికి ${contact.phones.length} నంబర్లు ఉన్నాయి. మొదటిది ${firstLabel}, రెండోది ${secondLabel}. మొదటిది లేదా రెండోది?`,
        `${contact.name} has ${contact.phones.length} numbers. First is ${contact.phones[0].labelEn}, second is ${contact.phones[1].labelEn}. First or second?`,
        {
          sessionId,
          onSpeechFinished: () => {
            beginAutoListen('choose_option', sessionId);
          },
        },
      );
    },
    [
      beginAutoListen,
      clearTelCheckTimer,
      speakResponse,
      startPhoneConfirmationPrompt,
      updateCallState,
    ],
  );

  const startDuplicateContactPrompt = useCallback(
    (matches: Contact[], query: string) => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      setActivePanel('calling');

      const dupState: CallFlowState = {
        status: 'disambiguate_contact',
        duplicateMatches: matches,
        query,
        retryCount: 0,
        requiresBigButtonFallback: false,
        fallbackReason: null,
      };
      updateCallState(dupState);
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
          beginAutoListen('choose_option', sessionId);
        },
      });
    },
    [beginAutoListen, clearTelCheckTimer, speakResponse, updateCallState],
  );

  const handleStopSpeaking = useCallback(() => {
    flowSessionIdRef.current += 1;
    stopSpeaking();
    clearTelCheckTimer();
    setIsSpeaking(false);
    setFeedback(createAppFeedback('SPEAKING_STOPPED'));
  }, [clearTelCheckTimer]);

  const handleReplayResponse = useCallback(() => {
    if (!isSpeechSynthesisSupported() && !lastSpokenPhraseKeyRef.current) {
      setFeedback(createAppFeedback('SYNTHESIS_UNAVAILABLE'));
      return;
    }
    speakText({
      text: lastSpokenTextRef.current,
      phraseKey: lastSpokenPhraseKeyRef.current,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => {
        setIsSpeaking(false);
        setFeedback(createAppFeedback('SYNTHESIS_UNAVAILABLE'));
      },
    });
  }, []);

  const handleReadMessage = useCallback(
    (message: VoiceMessage) => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      setFeedback(null);
      setActivePanel('messages');
      setSelectedMessageId(message.id);

      if (!message.content.trim()) {
        const emptyErr = createAppFeedback('EMPTY_MESSAGE_CONTENT');
        setFeedback(emptyErr);
        speakResponse(emptyErr.teluguMessage, emptyErr.englishMessage, {
          phraseKey: PHRASE_KEYS.EMPTY_MESSAGE_CONTENT,
          sessionId,
        });
        return;
      }

      const spokenBody = `${message.senderTe} పంపిన మెసేజ్: ${message.content}`;
      speakResponse(
        spokenBody,
        `Reading message from ${message.senderEn}: "${message.content}"`,
        { ttsText: spokenBody, sessionId },
      );
    },
    [speakResponse],
  );

  const handleRepeatMessage = useCallback(() => {
    const active = messages.find((m) => m.id === selectedMessageId) ?? messages[0];
    if (!active) {
      const noMsg = createAppFeedback('NO_MESSAGES');
      setFeedback(noMsg);
      speakResponse(noMsg.teluguMessage, noMsg.englishMessage, {
        phraseKey: PHRASE_KEYS.NO_MESSAGES,
      });
      return;
    }
    handleReadMessage(active);
  }, [handleReadMessage, messages, selectedMessageId, speakResponse]);

  const handleUserMessageSubmit = useCallback(
    (senderName: string, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) {
        const err = createAppFeedback('EMPTY_MESSAGE_CONTENT');
        setFeedback(err);
        speakResponse(err.teluguMessage, err.englishMessage, {
          phraseKey: PHRASE_KEYS.EMPTY_MESSAGE_CONTENT,
        });
        return;
      }

      const newMessage: VoiceMessage = {
        id: `msg-user-${Date.now()}`,
        senderEn: senderName,
        senderTe: senderName,
        receivedLabel: 'మీరు అందించిన మెసేజ్ · Just now',
        content: trimmed,
        source: 'user',
      };

      setMessages((prev) => [newMessage, ...prev]);
      setSelectedMessageId(newMessage.id);
      handleReadMessage(newMessage);
    },
    [handleReadMessage, speakResponse],
  );

  const processCommandAlternatives = useCallback(
    (alternativesInput: string[]) => {
      flowSessionIdRef.current += 1;
      const sessionId = flowSessionIdRef.current;
      recognitionRef.current?.abort();
      clearTelCheckTimer();
      setListeningPurpose('command');
      setFeedback(null);

      const candidates = alternativesInput.map((s) => s.trim()).filter(Boolean);
      if (candidates.length === 0) {
        setTranscript('');
        const emptyErr = createAppFeedback('EMPTY_TRANSCRIPT');
        setFeedback(emptyErr);
        speakResponse(emptyErr.teluguMessage, emptyErr.englishMessage, {
          phraseKey: PHRASE_KEYS.EMPTY_TRANSCRIPT,
          sessionId,
        });
        return;
      }

      // Run command parser on every alternative, selecting the first matching non-unknown intent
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
            callStateRef.current.status === 'confirm_single' &&
            callStateRef.current.selectedContact &&
            callStateRef.current.selectedPhone
          ) {
            executeConfirmedCall(
              callStateRef.current.selectedContact,
              callStateRef.current.selectedPhone,
              true,
            );
          } else {
            speakResponse(
              'ముందుగా ఎవరికి ఫోన్ చేయాలో ఎంచుకోండి.',
              'Please choose a contact to call first.',
              { sessionId },
            );
          }
          return;
        }
        case 'cancel': {
          if (callStateRef.current.status !== 'idle') {
            cancelCallWithVoice();
          } else {
            speakResponse(
              'సరే, ఏదైనా సహాయం కావాలంటే మళ్ళీ చెప్పండి.',
              'Okay, let me know whenever you need help.',
              { sessionId },
            );
          }
          return;
        }
        case 'repeat': {
          if (activePanel === 'messages') {
            handleRepeatMessage();
          } else {
            handleReplayResponse();
          }
          return;
        }
        case 'read_message': {
          setActivePanel('messages');
          const latest = messages.find((m) => m.id === selectedMessageId) ?? messages[0];
          if (!latest) {
            const noMsg = createAppFeedback('NO_MESSAGES');
            setFeedback(noMsg);
            speakResponse(noMsg.teluguMessage, noMsg.englishMessage, {
              phraseKey: PHRASE_KEYS.NO_MESSAGES,
              sessionId,
            });
            return;
          }
          handleReadMessage(latest);
          return;
        }
        case 'call': {
          // Check all call-query alternatives across contact matcher before asking "ఎవరికి ఫోన్ చేయాలి?"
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
          // Also check if user spoke just a contact name directly without "Call"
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
          });
        }
      }
    },
    [
      activePanel,
      askForContactName,
      cancelCallWithVoice,
      clearTelCheckTimer,
      executeConfirmedCall,
      findBestContactMatchFromAlternatives,
      handleReadMessage,
      handleRepeatMessage,
      handleReplayResponse,
      handleStopSpeaking,
      messages,
      selectedMessageId,
      speakResponse,
      startDuplicateContactPrompt,
      startSingleOrMultiNumberPrompt,
    ],
  );

  const handleStartListening = useCallback(() => {
    if (!isSpeechRecognitionSupported()) {
      setFeedback(createAppFeedback('SPEECH_RECOGNITION_UNAVAILABLE'));
      return;
    }

    flowSessionIdRef.current += 1;
    const sessionId = flowSessionIdRef.current;

    stopSpeaking();
    unlockSpeechSynthesis();
    clearTelCheckTimer();
    setIsSpeaking(false);
    setFeedback(null);
    setTranscript('');
    setListeningPurpose('command');

    recognitionRef.current?.abort();
    setListeningState('listening');

    const session = startVoiceRecognition({
      locale,
      onStart: () => {
        if (sessionId === flowSessionIdRef.current) {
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
        speakResponse(errFeedback.teluguMessage, errFeedback.englishMessage, {
          phraseKey:
            errorCode === 'EMPTY_TRANSCRIPT'
              ? PHRASE_KEYS.EMPTY_TRANSCRIPT
              : undefined,
          sessionId,
        });
      },
      onEnd: () => {
        if (sessionId === flowSessionIdRef.current) {
          setListeningState('idle');
        }
      },
    });

    recognitionRef.current = session;
  }, [clearTelCheckTimer, locale, processCommandAlternatives, speakResponse]);

  const handleStopListening = useCallback(() => {
    flowSessionIdRef.current += 1;
    recognitionRef.current?.stop();
    setListeningState('idle');
    setListeningPurpose('command');
  }, []);

  const isListeningForAnswer =
    listeningState === 'listening' &&
    (listeningPurpose === 'confirm_yes_no' ||
      listeningPurpose === 'choose_option' ||
      listeningPurpose === 'ask_contact_name');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <HeaderGreeting />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5">
        {feedback && (
          <ErrorBanner
            feedback={feedback}
            onDismiss={() => setFeedback(null)}
            onRetryVoice={
              capabilities.recognitionSupported ? handleStartListening : undefined
            }
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6">
            <VoiceConsole
              listeningState={listeningState}
              isSpeaking={isSpeaking}
              transcript={transcript}
              responseTe={responseTe}
              responseEn={responseEn}
              activePanel={activePanel}
              locale={locale}
              capabilities={capabilities}
              onLocaleChange={setLocale}
              onStartListening={handleStartListening}
              onStopListening={handleStopListening}
              onStopSpeaking={handleStopSpeaking}
              onReplayResponse={handleReplayResponse}
              onSelectPanel={(panel) => {
                setFeedback(null);
                setActivePanel(panel);
              }}
              onSubmitTextCommand={(cmd) => processCommandAlternatives([cmd])}
            />
          </div>

          <div className="lg:col-span-6">
            {activePanel === 'calling' ? (
              <CallingPanel
                contacts={contacts}
                callState={callState}
                isListeningForAnswer={isListeningForAnswer}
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
                  updateCallState({ status: 'idle' });
                  setFeedback(null);
                }}
              />
            ) : (
              <MessageReaderPanel
                messages={messages}
                selectedMessageId={selectedMessageId}
                isSpeaking={isSpeaking}
                onSelectMessage={(msg) => {
                  setFeedback(null);
                  setSelectedMessageId(msg.id);
                }}
                onReadMessage={handleReadMessage}
                onStopReading={handleStopSpeaking}
                onRepeatMessage={handleRepeatMessage}
                onUserMessageSubmit={handleUserMessageSubmit}
                onEmptyMessageAttempt={() => {
                  const err = createAppFeedback('EMPTY_MESSAGE_CONTENT');
                  setFeedback(err);
                  speakResponse(err.teluguMessage, err.englishMessage, {
                    phraseKey: PHRASE_KEYS.EMPTY_MESSAGE_CONTENT,
                  });
                }}
              />
            )}
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 border-t border-slate-200 text-xs sm:text-sm text-slate-600 flex flex-wrap items-center justify-between gap-2">
        <span>బుజ్జి (Bujji) · టెక్నాలజీ మనుషులకు అనుగుణంగా ఉండాలి</span>
        <span>
          Privacy-first prototype · No cloud uploads · Sample contacts &amp; messages only
        </span>
      </footer>

      <BigConfirmationOverlay
        callState={callState}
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
        onCancel={() => cancelCallWithVoice()}
      />

      <a
        ref={dialerAnchorRef}
        href="tel:"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      >
        Dial contact
      </a>
    </div>
  );
}
