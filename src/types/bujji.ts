export type PhoneType = 'mobile' | 'home' | 'work';

export interface PhoneNumberOption {
  id: string;
  type: PhoneType;
  labelTe: string;
  labelEn: string;
  number: string;
}

export type ContactOrigin = 'demo' | 'custom' | 'phone';

export interface Contact {
  id: string;
  name: string;
  teluguName: string;
  relationshipEn: string;
  relationshipTe: string;
  aliases: string[];
  phones: PhoneNumberOption[];
  isDemo?: boolean;
  origin?: ContactOrigin;
}

export type MessageSource = 'demo' | 'user';

export interface VoiceMessage {
  id: string;
  contactId?: string;
  senderEn: string;
  senderTe: string;
  shortSenderTe?: string;
  receivedLabel: string;
  content: string;
  source: MessageSource;
}

export type ActivePanel = 'calling' | 'messages';

export type ConversationState =
  | 'idle'
  | 'awaiting_command'
  | 'awaiting_contact_name'
  | 'awaiting_call_confirmation'
  | 'awaiting_contact_choice'
  | 'reading_messages';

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

export interface MessagePromptState {
  awaitingNextConfirmation: boolean;
  retryCount: number;
  requiresBigButtonFallback: boolean;
}

export type VoiceCommandIntent =
  | { type: 'call'; query: string }
  | { type: 'check_messages' }
  | { type: 'read_message' }
  | { type: 'read_all_messages' }
  | { type: 'next_message' }
  | { type: 'previous_message' }
  | { type: 'read_sender_message'; senderQuery: string }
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
  | 'RECOGNITION_FAILED'
  | 'DEVICE_NO_PHONE';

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

export type ListeningState = 'idle' | 'starting' | 'listening' | 'processing';

export type ListeningPurpose =
  | 'command'
  | 'follow_up_command'
  | 'confirm_yes_no'
  | 'choose_option'
  | 'ask_contact_name'
  | 'confirm_next_message';
