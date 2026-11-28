import type { AppFeedback, ErrorCode } from '../types/bujji';

const FEEDBACK_MAP: Record<ErrorCode, Omit<AppFeedback, 'code'>> = {
  SPEECH_RECOGNITION_UNAVAILABLE: {
    severity: 'warning',
    teluguMessage:
      'ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు పనిచేయదు. దయచేసి కింద ఉన్న ఫోన్ లేదా మెసేజ్ బటన్లను వాడండి.',
    englishMessage:
      'Voice recognition is not supported in this browser. Please use the manual Call or Read Messages buttons below.',
    canRetryVoice: false,
  },
  MIC_PERMISSION_DENIED: {
    severity: 'error',
    teluguMessage:
      'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్స్‌లో మైక్‌కు అనుమతి ఇవ్వండి లేదా కింది బటన్లను వాడండి.',
    englishMessage:
      'Microphone permission was denied. Allow microphone access in browser settings or use the manual buttons.',
    canRetryVoice: true,
  },
  EMPTY_TRANSCRIPT: {
    severity: 'warning',
    teluguMessage: 'మీ మాట సరిగ్గా వినిపించలేదు. దయచేసి మైక్ నొక్కి మళ్ళీ చెప్పండి.',
    englishMessage: 'Could not hear anything clearly. Please tap the microphone and try again.',
    canRetryVoice: true,
  },
  UNKNOWN_COMMAND: {
    severity: 'warning',
    teluguMessage:
      'క్షమించండి, నాకు అర్థం కాలేదు. "అమ్మకి ఫోన్ చేయి" లేదా "మెసేజ్ చదువు" అని చెప్పండి.',
    englishMessage:
      'Sorry, I did not understand that. Try saying "Call Amma" or "Read my latest message".',
    canRetryVoice: true,
  },
  UNKNOWN_CONTACT: {
    severity: 'warning',
    teluguMessage:
      'ఆ పేరుతో కాంటాక్ట్ దొరకలేదు. దయచేసి కింద ఉన్న నమూనా కాంటాక్టుల నుండి ఎంచుకోండి.',
    englishMessage:
      'No matching contact was found. Please pick a contact from the list below.',
    canRetryVoice: true,
  },
  DUPLICATE_CONTACT: {
    severity: 'info',
    teluguMessage:
      'ఈ పేరుతో ఒకటి కంటే ఎక్కువ మంది ఉన్నారు. ఎవరికి ఫోన్ చేయాలో ఎంచుకోండి.',
    englishMessage: 'More than one contact matched this name. Please choose who to call.',
    canRetryVoice: false,
  },
  MISSING_PHONE: {
    severity: 'error',
    teluguMessage: 'ఈ కాంటాక్ట్‌కు ఫోన్ నంబర్ సేవ్ చేయబడలేదు. వేరే కాంటాక్ట్ ఎంచుకోండి.',
    englishMessage: 'No phone number is saved for this contact. Please choose another contact.',
    canRetryVoice: false,
  },
  CALL_CANCELLED: {
    severity: 'info',
    teluguMessage: 'సరే, ఫోన్ చేయలేదు.',
    englishMessage: 'Okay, did not make the call.',
    canRetryVoice: false,
  },
  SYNTHESIS_UNAVAILABLE: {
    severity: 'warning',
    teluguMessage:
      'ఈ బ్రౌజర్‌లో మాటలు వినిపించే సౌకర్యం లేదు. దయచేసి తెరపై ఉన్న సమాధానాన్ని చదవండి.',
    englishMessage:
      'Voice playback is not supported in this browser. Please read the response shown on screen.',
    canRetryVoice: false,
  },
  TELUGU_VOICE_UNAVAILABLE: {
    severity: 'info',
    teluguMessage:
      'ఈ పరికరంలో తెలుగు వాయిస్ లేదు. అందుబాటులో ఉన్న వాయిస్‌తో చదువుతున్నాను, పూర్తి తెలుగు టెక్స్ట్ తెరపై ఉంది.',
    englishMessage:
      'A Telugu voice is not installed on this device. Reading with the available fallback voice while displaying Telugu text.',
    canRetryVoice: false,
  },
  NO_MESSAGES: {
    severity: 'warning',
    teluguMessage:
      'చదవడానికి మెసేజ్‌లు ఏవీ లేవు. దయచేసి మీ మెసేజ్‌ను ఇక్కడ పేస్ట్ చేయండి.',
    englishMessage: 'No messages are available to read. Please paste or type a message below.',
    canRetryVoice: false,
  },
  EMPTY_MESSAGE_CONTENT: {
    severity: 'error',
    teluguMessage: 'దయచేసి చదవడానికి ముందు మెసేజ్ టెక్స్ట్ రాయండి లేదా పేస్ట్ చేయండి.',
    englishMessage: 'Please type or paste some message text before tapping Read Aloud.',
    canRetryVoice: false,
  },
  SPEAKING_STOPPED: {
    severity: 'info',
    teluguMessage: 'చదవడం ఆపేశాను.',
    englishMessage: 'Stopped speaking.',
    canRetryVoice: false,
  },
  RECOGNITION_FAILED: {
    severity: 'error',
    teluguMessage:
      'వాయిస్ వినడంలో సమస్య వచ్చింది. దయచేసి మళ్ళీ ప్రయత్నించండి లేదా కింది బటన్లను వాడండి.',
    englishMessage:
      'There was a problem listening on this device. Please retry or use the manual buttons below.',
    canRetryVoice: true,
  },
  DEVICE_NO_PHONE: {
    severity: 'warning',
    teluguMessage: 'ఈ పరికరంలో ఫోన్ లేదు, ఫోన్లో ప్రయత్నించండి',
    englishMessage:
      'No phone dialer is available on this device. Please try on a mobile phone.',
    canRetryVoice: false,
  },
};

export function createAppFeedback(code: ErrorCode, customEnglishSuffix?: string): AppFeedback {
  const base = FEEDBACK_MAP[code];
  return {
    code,
    ...base,
    englishMessage: customEnglishSuffix
      ? `${base.englishMessage} (${customEnglishSuffix})`
      : base.englishMessage,
  };
}
