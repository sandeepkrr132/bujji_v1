import { useState, type FormEvent } from 'react';
import {
  MessageSquareText,
  Mic,
  MicOff,
  Phone,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ActivePanel, ListeningState, SpeechCapabilities } from '../types/bujji';
import type { RecognitionLocale } from '../utils/speechRecognition';

interface VoiceConsoleProps {
  hasStarted: boolean;
  listeningState: ListeningState;
  isSpeaking: boolean;
  isFollowingUp: boolean;
  transcript: string;
  responseTe: string;
  responseEn: string;
  activePanel: ActivePanel | null;
  locale: RecognitionLocale;
  capabilities: SpeechCapabilities;
  onLocaleChange: (locale: RecognitionLocale) => void;
  onFirstTapStart: () => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onStopSpeaking: () => void;
  onReplayResponse: () => void;
  onSelectPanel: (panel: ActivePanel) => void;
  onSubmitTextCommand: (command: string) => void;
}

const EXAMPLE_COMMANDS_TE = [
  { label: 'అమ్మకి ఫోన్ చేయి', value: 'బుజ్జి, అమ్మకి ఫోన్ చేయి' },
  { label: 'మెసేజ్ ఉందా', value: 'మెసేజ్ ఉందా' },
  { label: 'మెసేజ్ చదువు', value: 'బుజ్జి, మెసేజ్ చదువు' },
  { label: 'అమ్మ మెసేజ్ చదువు', value: 'అమ్మ మెసేజ్ చదువు' },
];

const EXAMPLE_COMMANDS_EN = [
  { label: 'Call Amma', value: 'Call Amma' },
  { label: 'Any messages?', value: 'Any messages' },
  { label: 'Read my latest message', value: 'Read my latest message' },
  { label: 'Read Amma message', value: 'Read Amma message' },
];

export function VoiceConsole({
  hasStarted,
  listeningState,
  isSpeaking,
  isFollowingUp,
  transcript,
  responseTe,
  responseEn,
  activePanel,
  locale,
  capabilities,
  onLocaleChange,
  onFirstTapStart,
  onStartListening,
  onStopListening,
  onStopSpeaking,
  onReplayResponse,
  onSelectPanel,
  onSubmitTextCommand,
}: VoiceConsoleProps) {
  const [manualCommand, setManualCommand] = useState('');

  const isListening = listeningState === 'listening';
  const isStarting = listeningState === 'starting';
  const isMicActive = isListening || isStarting;
  const isEnglish = locale === 'en-IN';
  const exampleCommands = isEnglish ? EXAMPLE_COMMANDS_EN : EXAMPLE_COMMANDS_TE;

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!manualCommand.trim()) return;
    onSubmitTextCommand(manualCommand.trim());
    setManualCommand('');
  };

  const handleMicClick = () => {
    if (!hasStarted) {
      onFirstTapStart();
      return;
    }
    if (isMicActive) {
      onStopListening();
    } else {
      onStartListening();
    }
  };

  return (
    <section
      aria-label="బుజ్జి వాయిస్ కంట్రోల్ (Bujji Voice Companion)"
      className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 flex flex-col gap-6"
    >
      {/* Status & Locale Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="flex items-center gap-2.5"
        >
          {isListening ? (
            <Mic className="w-5 h-5 text-red-700 shrink-0" aria-hidden="true" />
          ) : isSpeaking ? (
            <Volume2 className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
          ) : (
            <Volume2 className="w-5 h-5 text-slate-600 shrink-0" aria-hidden="true" />
          )}
          <span className="text-base font-semibold text-slate-900">
            {isListening
              ? isEnglish
                ? isFollowingUp
                  ? 'Anything else? Speak now...'
                  : 'Speak now... Listening'
                : isFollowingUp
                  ? 'ఇంకేమైనా కావాలా? మాట్లాడండి... (Listening...)'
                  : 'మాట్లాడండి... వింటున్నాను (Listening...)'
              : isStarting
                ? isEnglish
                  ? 'Starting mic...'
                  : 'మైక్ సిద్ధమవుతోంది... (Starting mic...)'
                : isSpeaking
                  ? isEnglish
                    ? 'Bujji is speaking...'
                    : 'బుజ్జి చెప్తోంది... (Speaking...)'
                  : !hasStarted
                    ? isEnglish
                      ? 'Tap anywhere to start'
                      : 'ప్రారంభించడానికి నొక్కండి (Tap anywhere to start)'
                    : isEnglish
                      ? 'Ready to help (English)'
                      : 'సిద్ధంగా ఉన్నాను (తెలుగు)'}
          </span>
        </div>

        <div
          data-skip-first-tap="true"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
          role="group"
          aria-label="వాయిస్ భాష (Voice and speech language)"
        >
          <button
            type="button"
            onClick={() => onLocaleChange('te-IN')}
            aria-pressed={locale === 'te-IN'}
            aria-label="తెలుగు వాయిస్ మరియు మాట్లాడే భాష ఎంచుకోండి (Switch to Telugu voice)"
            className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              locale === 'te-IN'
                ? 'bg-blue-700 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-950 hover:bg-white/60'
            }`}
          >
            తెలుగు
          </button>
          <button
            type="button"
            onClick={() => onLocaleChange('en-IN')}
            aria-pressed={locale === 'en-IN'}
            aria-label="Switch to English voice and speech"
            className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              locale === 'en-IN'
                ? 'bg-blue-700 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-950 hover:bg-white/60'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Dominant Microphone Hero */}
      <div className="flex flex-col items-center text-center gap-5 py-4 sm:py-6">
        {!hasStarted && (
          <button
            type="button"
            onClick={onFirstTapStart}
            aria-label="ప్రారంభించడానికి నొక్కండి. నమస్కారం, నేను బుజ్జిని. ఫోన్ చేయాలా, మెసేజ్ చదవాలా? బీప్ వచ్చిన తర్వాత మాట్లాడండి."
            className="w-full rounded-2xl border-2 border-blue-600 bg-blue-50 px-5 py-4 text-center hover:bg-blue-100 cursor-pointer transition-colors"
          >
            <p className="text-lg sm:text-xl font-bold text-blue-950">
              ప్రారంభించడానికి స్క్రీన్ మీద ఎక్కడైనా నొక్కండి
            </p>
            <p className="text-sm sm:text-base font-medium text-blue-800 mt-0.5">
              Tap anywhere on the screen to start Bujji
            </p>
          </button>
        )}

        {capabilities.recognitionSupported ? (
          <>
            <button
              type="button"
              onClick={handleMicClick}
              aria-pressed={isListening}
              aria-label={
                !hasStarted
                  ? 'బుజ్జిని ప్రారంభించడానికి నొక్కండి (Tap to start Bujji)'
                  : isListening
                    ? 'మాట్లాడండి, వినడం ఆపడానికి మళ్ళీ నొక్కండి (Speak now — tap to stop listening)'
                    : isStarting
                      ? 'మైక్ సిద్ధమవుతోంది, ఆపడానికి నొక్కండి (Preparing microphone — tap to cancel)'
                      : 'మైక్ నొక్కండి (Tap microphone to start listening)'
              }
              className={`w-44 h-44 sm:w-52 sm:h-52 rounded-full flex flex-col items-center justify-center gap-2.5 border-8 transition-transform active:scale-95 cursor-pointer shadow-lg ${
                isListening
                  ? 'bg-red-700 border-red-200 text-white hover:bg-red-800'
                  : isStarting
                    ? 'bg-amber-600 border-amber-200 text-white hover:bg-amber-700'
                    : 'bg-blue-700 border-blue-200 text-white hover:bg-blue-800'
              }`}
            >
              {isListening ? (
                <Square className="w-16 h-16 fill-current" aria-hidden="true" />
              ) : (
                <Mic className="w-16 h-16 sm:w-20 sm:h-20" aria-hidden="true" />
              )}
              <span className="text-xl sm:text-2xl font-bold tracking-tight">
                {isListening
                  ? isEnglish
                    ? 'Speak now'
                    : 'మాట్లాడండి'
                  : isStarting
                    ? isEnglish
                      ? 'Starting...'
                      : 'సిద్ధమవుతోంది...'
                    : isEnglish
                      ? 'Tap Mic'
                      : 'మైక్ నొక్కండి'}
              </span>
            </button>

            <div className="space-y-1 max-w-md" aria-live="polite">
              <p className="text-xl sm:text-2xl font-bold text-slate-950">
                {!hasStarted
                  ? isEnglish
                    ? 'Tap anywhere and Bujji will greet you and listen'
                    : 'నొక్కగానే బుజ్జి పలకరించి వింటుంది'
                  : isListening
                    ? isEnglish
                      ? isFollowingUp
                        ? 'Speak now — Anything else?'
                        : 'Speak now — tap again to stop listening'
                      : isFollowingUp
                        ? 'మాట్లాడండి — ఇంకేమైనా కావాలా?'
                        : 'మాట్లాడండి — వినడం ఆపడానికి మళ్ళీ నొక్కండి'
                    : isStarting
                      ? isEnglish
                        ? 'Preparing microphone — wait for the beep...'
                        : 'మైక్ సిద్ధమవుతోంది, ఒక్క క్షణం ఆగండి...'
                      : isEnglish
                        ? 'Tap the mic and say your request'
                        : 'మైక్ నొక్కి మీ మాట చెప్పండి'}
              </p>
              <p className="text-sm sm:text-base text-slate-600">
                {!hasStarted
                  ? 'Tap anywhere — Bujji will greet you and start listening automatically'
                  : isListening
                    ? isEnglish
                      ? 'Speak clearly — tap the red button to stop'
                      : 'Speak now — tap the red button to stop'
                    : isStarting
                      ? 'Preparing microphone — wait for the beep before speaking'
                      : isEnglish
                        ? 'Say "Call Amma", "Any messages", or "Read my latest message"'
                        : 'No menu needed — just say "అమ్మకి ఫోన్ చేయి" or "మెసేజ్ చదువు"'}
              </p>
            </div>
          </>
        ) : (
          <div
            role="status"
            aria-live="polite"
            className="w-full rounded-2xl border border-amber-300 bg-amber-50 p-5 text-center space-y-2"
          >
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-100 text-amber-900 mx-auto">
              <MicOff className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="text-lg font-bold text-amber-950">
              ఈ బ్రౌజర్‌లో వాయిస్ మైక్ సౌకర్యం లేదు
            </p>
            <p className="text-sm text-amber-900">
              Browser speech recognition is unavailable here. Type a command or use the fallback buttons below.
            </p>
          </div>
        )}
      </div>

      {/* Recognized Transcript */}
      {transcript && (
        <div
          aria-live="polite"
          aria-atomic="true"
          className="rounded-2xl bg-slate-100 border border-slate-200 p-4"
        >
          <p className="text-xs font-semibold text-slate-600 mb-1">
            మీరు అన్నది · You said
          </p>
          <p className="text-lg sm:text-xl font-semibold text-slate-950">“{transcript}”</p>
        </div>
      )}

      {/* Spoken Response Box with aria-live for TalkBack */}
      <div className="rounded-2xl bg-blue-50/70 border border-blue-200 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-blue-950">
            బుజ్జి మాట · Bujji Response
          </span>

          <div data-skip-first-tap="true" className="flex items-center gap-2">
            {isSpeaking ? (
              <button
                type="button"
                onClick={onStopSpeaking}
                aria-label="బుజ్జి మాట్లాడటం ఆపండి (Stop Bujji speaking)"
                className="min-h-[44px] px-4 py-2 rounded-xl bg-red-700 text-white text-sm font-bold inline-flex items-center gap-2 hover:bg-red-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <VolumeX className="w-4 h-4" aria-hidden="true" />
                <span>మాట్లాడటం ఆపండి · Stop</span>
              </button>
            ) : (
              capabilities.synthesisSupported && (
                <button
                  type="button"
                  onClick={onReplayResponse}
                  aria-label="చివరి సమాధానం మళ్ళీ వినండి (Replay Bujji response)"
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-300 bg-white text-blue-950 text-sm font-semibold inline-flex items-center gap-2 hover:bg-blue-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>మళ్ళీ వినండి · Replay</span>
                </button>
              )
            )}
          </div>
        </div>

        <div role="status" aria-live="polite" aria-atomic="true" className="space-y-1.5">
          <p className="text-xl sm:text-2xl font-bold text-slate-950 leading-snug">
            {isEnglish ? responseEn : responseTe}
          </p>
          <p className="text-sm sm:text-base text-slate-700 leading-snug">
            {isEnglish ? responseTe : responseEn}
          </p>
        </div>

        {!capabilities.synthesisSupported && (
          <p className="text-xs font-medium text-amber-900 pt-1">
            గమనిక: ఈ బ్రౌజర్‌లో వాయిస్ ప్లేబ్యాక్ అందుబాటులో లేదు · Speech playback unavailable in this browser.
          </p>
        )}
        {capabilities.synthesisSupported && isEnglish && (
          <p className="text-xs font-medium text-slate-600 pt-1">
            Voice mode: English (en-IN){capabilities.selectedVoiceName ? ` · ${capabilities.selectedVoiceName}` : ''}
          </p>
        )}
        {capabilities.synthesisSupported && !isEnglish && !capabilities.teluguVoiceAvailable && (
          <p className="text-xs font-medium text-slate-600 pt-1">
            గమనిక: ఈ బ్రౌజర్‌లో తెలుగు (te-IN) వాయిస్ లేదు ({capabilities.selectedVoiceName ?? 'Default'} వాడుతున్నాము).
          </p>
        )}
        {capabilities.synthesisSupported &&
          !isEnglish &&
          capabilities.teluguVoiceAvailable &&
          capabilities.selectedVoiceName && (
            <p className="text-xs font-medium text-slate-600 pt-1">
              తెలుగు వాయిస్: {capabilities.selectedVoiceName}
            </p>
          )}
      </div>

      {/* Accessible Text Command Fallback */}
      <div data-skip-first-tap="true" className="border-t border-slate-100 pt-4 space-y-3">
        <p className="text-sm font-semibold text-slate-700">
          {isEnglish
            ? 'Or type a command · మాట్లాడలేకపోతే ఇక్కడ టైప్ చేయండి'
            : 'మాట్లాడలేకపోతే ఇక్కడ టైప్ చేయండి · Or type a command'}
        </p>

        <form onSubmit={handleFormSubmit} className="flex gap-2">
          <input
            type="text"
            value={manualCommand}
            onChange={(e) => setManualCommand(e.target.value)}
            placeholder={
              isEnglish
                ? 'e.g. Call Amma or Read my latest message'
                : 'ఉదా: అమ్మకి ఫోన్ చేయి లేదా మెసేజ్ చదువు'
            }
            aria-label="కమాండ్ టైప్ చేయండి (Type a voice command)"
            className="flex-1 min-w-0 min-h-[48px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-base text-slate-950 placeholder:text-slate-400"
          />
          <button
            type="submit"
            aria-label="టైప్ చేసిన కమాండ్ పంపండి (Send typed command)"
            className="min-h-[48px] px-4 py-2 rounded-xl bg-slate-900 text-white text-base font-semibold inline-flex items-center gap-2 hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{isEnglish ? 'Send' : 'పంపండి'}</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {exampleCommands.map((cmd) => (
            <button
              key={cmd.value}
              type="button"
              onClick={() => onSubmitTextCommand(cmd.value)}
              aria-label={`ఉదాహరణ కమాండ్ పంపండి: ${cmd.label}`}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              “{cmd.label}”
            </button>
          ))}
        </div>
      </div>

      {/* Small Secondary Fallback Buttons Lower on Screen */}
      <div
        data-skip-first-tap="true"
        className="border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-2.5"
      >
        <span className="text-xs font-medium text-slate-600">
          మాన్యువల్ ఎంపిక · Secondary fallback:
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectPanel('calling')}
            aria-expanded={activePanel === 'calling'}
            aria-label="ఫోన్ చేయండి, కాంటాక్టుల జాబితా తెరవండి (Open Call Contacts manually)"
            className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activePanel === 'calling'
                ? 'bg-blue-50 border-blue-600 text-blue-950'
                : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
            }`}
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span>ఫోన్ · Call</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectPanel('messages')}
            aria-expanded={activePanel === 'messages'}
            aria-label="మెసేజ్‌లు చదవండి, ఇన్‌బాక్స్ తెరవండి (Open Message Inbox manually)"
            className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activePanel === 'messages'
                ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
            }`}
          >
            <MessageSquareText className="w-4 h-4" aria-hidden="true" />
            <span>మెసేజ్‌లు · Read Messages</span>
          </button>
        </div>
      </div>
    </section>
  );
}
