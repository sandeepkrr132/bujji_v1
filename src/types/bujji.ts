export type PhoneType = 'mobile' | 'home' | 'work';

export interface PhoneNumberOption {
  id: string;
  type: PhoneType;
  labelTe: string;
  labelEn: string;
  number: string;
}

export interface Contact {
  id: string;
  name: string;
  teluguName: string;
  relationshipEn: string;
  relationshipTe: string;
  aliases: string[];
  phones: PhoneNumberOption[];
  isDemo: true;
}

export type MessageSource = 'demo' | 'user';

export interface VoiceMessage {
  id: string;
  senderEn: string;
  senderTe: string;
  receivedLabel: string;
  content: string;
  source: MessageSource;
}

export type ActivePanel = 'calling' | 'messages';

export type CallFlowStatus =
  | 'idle'
  | 'awaiting_contact_name'
  | 'confirm_single'
  | 'disambiguate_contact'
  | 'choose_number'
  | 'ready_to_dial'
  | 'cancelled'
  | 'unknown_contact'
  | 'missing_phone';

export interface CallFlowState {
  status: CallFlowStatus;
  query?: string;
  selectedContact?: Contact;
  selectedPhone?: PhoneNumberOption;
  duplicateMatches?: Contact[];
  retryCount?: number;
  requiresBigButtonFallback?: boolean;
  fallbackReason?: 'mic_blocked' | 'tel_blocked' | null;
}

export type VoiceCommandIntent =
  | { type: 'call'; query: string }
  | { type: 'read_message' }
  | { type: 'confirm' }
  | { type: 'cancel' }
  | { type: 'stop' }
  | { type: 'repeat' }
  | { type: 'unknown'; rawText: string };

export type YesNoResult = 'yes' | 'no' | 'unclear';

export type OrdinalChoiceResult =
  | { type: 'choice'; index: number }
  | { type: 'cancel' }
  | { type: 'unclear' };

export type ErrorCode =
  | 'SPEECH_RECOGNITION_UNAVAILABLE'
  | 'MIC_PERMISSION_DENIED'
  | 'EMPTY_TRANSCRIPT'
  | 'UNKNOWN_COMMAND'
  | 'UNKNOWN_CONTACT'
  | 'DUPLICATE_CONTACT'
  | 'MISSING_PHONE'
  | 'CALL_CANCELLED'
  | 'SYNTHESIS_UNAVAILABLE'
  | 'TELUGU_VOICE_UNAVAILABLE'
  | 'NO_MESSAGES'
  | 'EMPTY_MESSAGE_CONTENT'
  | 'SPEAKING_STOPPED'
  | 'RECOGNITION_FAILED';

export interface AppFeedback {
  code: ErrorCode;
  severity: 'error' | 'warning' | 'info';
  teluguMessage: string;
  englishMessage: string;
  canRetryVoice?: boolean;
}

export interface SpeechCapabilities {
  recognitionSupported: boolean;
  synthesisSupported: boolean;
  teluguVoiceAvailable: boolean;
  selectedVoiceName: string | null;
}

export type ListeningState = 'idle' | 'listening' | 'processing';

export type ListeningPurpose =
  | 'command'
  | 'confirm_yes_no'
  | 'choose_option'
  | 'ask_contact_name';
