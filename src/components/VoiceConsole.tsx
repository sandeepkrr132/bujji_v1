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
  listeningState: ListeningState;
  isSpeaking: boolean;
  transcript: string;
  responseTe: string;
  responseEn: string;
  activePanel: ActivePanel;
  locale: RecognitionLocale;
  capabilities: SpeechCapabilities;
  onLocaleChange: (locale: RecognitionLocale) => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onStopSpeaking: () => void;
  onReplayResponse: () => void;
  onSelectPanel: (panel: ActivePanel) => void;
  onSubmitTextCommand: (command: string) => void;
}

const EXAMPLE_COMMANDS = [
  { label: 'అమ్మకి ఫోన్ చేయి', value: 'బుజ్జి, అమ్మకి ఫోన్ చేయి' },
  { label: 'మెసేజ్ చదువు', value: 'బుజ్జి, మెసేజ్ చదువు' },
  { label: 'Call Amma', value: 'Call Amma' },
];

export function VoiceConsole({
  listeningState,
  isSpeaking,
  transcript,
  responseTe,
  responseEn,
  activePanel,
  locale,
  capabilities,
  onLocaleChange,
  onStartListening,
  onStopListening,
  onStopSpeaking,
  onReplayResponse,
  onSelectPanel,
  onSubmitTextCommand,
}: VoiceConsoleProps) {
  const [manualCommand, setManualCommand] = useState('');

  const isListening = listeningState === 'listening';

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!manualCommand.trim()) return;
    onSubmitTextCommand(manualCommand.trim());
    setManualCommand('');
  };

  return (
    <section
      aria-label="Voice Companion Console"
      className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 flex flex-col gap-6"
    >
      {/* Status & Locale Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          {isListening ? (
            <Mic className="w-5 h-5 text-red-700" aria-hidden="true" />
          ) : isSpeaking ? (
            <Volume2 className="w-5 h-5 text-blue-700" aria-hidden="true" />
          ) : (
            <Volume2 className="w-5 h-5 text-slate-600" aria-hidden="true" />
          )}
          <span className="text-base font-semibold text-slate-900">
            {isListening
              ? 'వింటున్నాను... మాట్లాడండి (Listening...)'
              : isSpeaking
                ? 'మాట్లాడుతున్నాను... (Speaking...)'
                : 'సిద్ధంగా ఉన్నాను (Ready to help)'}
          </span>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl"
          role="group"
          aria-label="Voice recognition language"
        >
          <button
            type="button"
            onClick={() => onLocaleChange('te-IN')}
            disabled={isListening}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              locale === 'te-IN'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-700 hover:text-slate-950'
            }`}
          >
            తెలుగు
          </button>
          <button
            type="button"
            onClick={() => onLocaleChange('en-IN')}
            disabled={isListening}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              locale === 'en-IN'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-700 hover:text-slate-950'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Large Microphone Trigger */}
      <div className="flex flex-col items-center text-center gap-4 py-2">
        {capabilities.recognitionSupported ? (
          <>
            <button
              type="button"
              onClick={isListening ? onStopListening : onStartListening}
              aria-label={isListening ? 'వినడం ఆపండి (Stop Listening)' : 'మాట్లాడటానికి నొక్కండి (Tap to Speak)'}
              className={`w-32 h-32 sm:w-36 sm:h-36 rounded-full flex flex-col items-center justify-center gap-2 border-4 transition-transform active:scale-95 cursor-pointer shadow-md ${
                isListening
                  ? 'bg-red-700 border-red-200 text-white hover:bg-red-800'
                  : 'bg-blue-700 border-blue-200 text-white hover:bg-blue-800'
              }`}
            >
              {isListening ? (
                <Square className="w-11 h-11 fill-current" aria-hidden="true" />
              ) : (
                <Mic className="w-12 h-12" aria-hidden="true" />
              )}
              <span className="text-sm font-bold">
                {isListening ? 'ఆపండి' : 'మాట్లాడండి'}
              </span>
            </button>

            <div className="space-y-1">
              <p className="text-lg sm:text-xl font-bold text-slate-900">
                {isListening
                  ? 'వినడం ఆపడానికి మళ్ళీ నొక్కండి'
                  : 'మైక్ నొక్కి మీ మాట చెప్పండి'}
              </p>
              <p className="text-sm text-slate-600">
                {isListening
                  ? 'Listening now — tap to stop'
                  : 'Tap the microphone and say "అమ్మకి ఫోన్ చేయి" or "మెసేజ్ చదువు"'}
              </p>
            </div>
          </>
        ) : (
          <div className="w-full rounded-2xl border border-amber-300 bg-amber-50 p-5 text-center space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-100 text-amber-900 mx-auto">
              <MicOff className="w-6 h-6" aria-hidden="true" />
            </div>
            <p className="text-lg font-bold text-amber-950">
              ఈ బ్రౌజర్‌లో వాయిస్ మైక్ సౌకర్యం లేదు
            </p>
            <p className="text-sm text-amber-900">
              Browser speech recognition is unavailable here. Use the large Call and Read Messages buttons or type a command below.
            </p>
          </div>
        )}
      </div>

      {/* Recognized Transcript */}
      {transcript && (
        <div className="rounded-2xl bg-slate-100 border border-slate-200 p-4">
          <p className="text-xs font-semibold text-slate-600 mb-1">
            మీరు అన్నది · You said
          </p>
          <p className="text-lg font-semibold text-slate-950">“{transcript}”</p>
        </div>
      )}

      {/* Spoken Response Box */}
      <div className="rounded-2xl bg-blue-50/70 border border-blue-200 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-blue-950">
            బుజ్జి మాట · Bujji Response
          </span>

          <div className="flex items-center gap-2">
            {isSpeaking ? (
              <button
                type="button"
                onClick={onStopSpeaking}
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
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-300 bg-white text-blue-950 text-sm font-semibold inline-flex items-center gap-2 hover:bg-blue-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>మళ్ళీ వినండి · Replay</span>
                </button>
              )
            )}
          </div>
        </div>

        <p className="text-xl sm:text-2xl font-bold text-slate-950 leading-snug">
          {responseTe}
        </p>
        <p className="text-sm sm:text-base text-slate-700 leading-snug">
          {responseEn}
        </p>

        {!capabilities.synthesisSupported && (
          <p className="text-xs font-medium text-amber-900 pt-1">
            గమనిక: ఈ బ్రౌజర్‌లో వాయిస్ ప్లేబ్యాక్ అందుబాటులో లేదు · Speech playback unavailable in this browser.
          </p>
        )}
        {capabilities.synthesisSupported && !capabilities.teluguVoiceAvailable && (
          <p className="text-xs font-medium text-slate-600 pt-1">
            గమనిక: ఈ బ్రౌజర్‌లో తెలుగు (te-IN) వాయిస్ లేదు ({capabilities.selectedVoiceName ?? 'Default'} వాడుతున్నాము). స్వచ్ఛమైన తెలుగు కోసం Chrome Android / Edge (Shruti) వాడండి లేదా public/audio/*.mp3 జతచేయండి.
          </p>
        )}
        {capabilities.synthesisSupported && capabilities.teluguVoiceAvailable && capabilities.selectedVoiceName && (
          <p className="text-xs font-medium text-slate-600 pt-1">
            తెలుగు వాయిస్: {capabilities.selectedVoiceName}
          </p>
        )}
      </div>

      {/* Two Core Manual Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onSelectPanel('calling')}
          className={`min-h-[64px] px-5 py-3.5 rounded-2xl border-2 text-left flex items-center gap-3.5 transition-colors cursor-pointer ${
            activePanel === 'calling'
              ? 'bg-blue-700 border-blue-700 text-white'
              : 'bg-white border-slate-300 text-slate-950 hover:border-blue-600 hover:bg-blue-50/50'
          }`}
        >
          <Phone className="w-7 h-7 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <span className="block text-lg font-bold leading-tight">ఫోన్ చేయండి</span>
            <span
              className={`block text-sm ${
                activePanel === 'calling' ? 'text-blue-100' : 'text-slate-600'
              }`}
            >
              Call Contacts
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectPanel('messages')}
          className={`min-h-[64px] px-5 py-3.5 rounded-2xl border-2 text-left flex items-center gap-3.5 transition-colors cursor-pointer ${
            activePanel === 'messages'
              ? 'bg-emerald-700 border-emerald-700 text-white'
              : 'bg-white border-slate-300 text-slate-950 hover:border-emerald-600 hover:bg-emerald-50/50'
          }`}
        >
          <MessageSquareText className="w-7 h-7 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <span className="block text-lg font-bold leading-tight">మెసేజ్ చదవండి</span>
            <span
              className={`block text-sm ${
                activePanel === 'messages' ? 'text-emerald-100' : 'text-slate-600'
              }`}
            >
              Read Messages
            </span>
          </div>
        </button>
      </div>

      {/* Accessible Text Command Fallback */}
      <div className="border-t border-slate-100 pt-4 space-y-3">
        <p className="text-sm font-semibold text-slate-700">
          మాట్లాడలేకపోతే ఇక్కడ టైప్ చేయండి · Or type a command to test
        </p>

        <form onSubmit={handleFormSubmit} className="flex gap-2">
          <input
            type="text"
            value={manualCommand}
            onChange={(e) => setManualCommand(e.target.value)}
            placeholder="ఉదా: అమ్మకి ఫోన్ చేయి లేదా Call Amma"
            aria-label="Type a voice command"
            className="flex-1 min-w-0 min-h-[48px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-base text-slate-950 placeholder:text-slate-400"
          />
          <button
            type="submit"
            className="min-h-[48px] px-4 py-2 rounded-xl bg-slate-900 text-white text-base font-semibold inline-flex items-center gap-2 hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>పంపండి</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {EXAMPLE_COMMANDS.map((cmd) => (
            <button
              key={cmd.value}
              type="button"
              onClick={() => onSubmitTextCommand(cmd.value)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 text-sm font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              “{cmd.label}”
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
