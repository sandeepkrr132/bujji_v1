import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  ListChecks,
  MessageSquareText,
  Mic,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MessagePromptState, VoiceMessage } from '../types/bujji';

interface MessageReaderPanelProps {
  messages: VoiceMessage[];
  currentIndex: number;
  isSpeaking: boolean;
  isListeningForNext: boolean;
  messagePrompt: MessagePromptState;
  onSelectIndex: (index: number) => void;
  onReadCurrent: () => void;
  onReadAll: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onRepeat: () => void;
  onStopReading: () => void;
  onUserMessageSubmit: (senderName: string, content: string) => void;
  onEmptyMessageAttempt: () => void;
}

type ReaderTab = 'demo' | 'custom';

export function MessageReaderPanel({
  messages,
  currentIndex,
  isSpeaking,
  isListeningForNext,
  messagePrompt,
  onSelectIndex,
  onReadCurrent,
  onReadAll,
  onNext,
  onPrevious,
  onRepeat,
  onStopReading,
  onUserMessageSubmit,
  onEmptyMessageAttempt,
}: MessageReaderPanelProps) {
  const [activeTab, setActiveTab] = useState<ReaderTab>('demo');
  const [customSender, setCustomSender] = useState('');
  const [customText, setCustomText] = useState('');
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const safeIndex =
    messages.length > 0 ? Math.max(0, Math.min(currentIndex, messages.length - 1)) : 0;
  const activeMessage = messages[safeIndex] ?? null;

  const handlePasteFromClipboard = async () => {
    setPasteNotice(null);
    if (!navigator.clipboard?.readText) {
      setPasteNotice(
        'క్లిప్‌బోర్డ్ పేస్ట్ ఈ బ్రౌజర్‌లో లేదు. దయచేసి బాక్స్‌లో టైప్ లేదా పేస్ట్ చేయండి.',
      );
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setPasteNotice('క్లిప్‌బోర్డ్ ఖాళీగా ఉంది · Clipboard is empty.');
        return;
      }
      setCustomText(text);
    } catch {
      setPasteNotice(
        'పేస్ట్ అనుమతి లేదు. దయచేసి బాక్స్‌లో లాంగ్-ప్రెస్ చేసి పేస్ట్ చేయండి.',
      );
    }
  };

  const handleReadCustomText = () => {
    if (!customText.trim()) {
      onEmptyMessageAttempt();
      return;
    }
    onUserMessageSubmit(
      customSender.trim() || 'మీరు అందించిన సందేశం (Your Message)',
      customText.trim(),
    );
    setActiveTab('demo');
  };

  return (
    <section
      aria-label="Voice-First Message Inbox"
      className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 flex flex-col gap-5"
    >
      <div className="border-b border-slate-100 pb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-950">
            మెసేజ్‌లు · Message Inbox
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            నమూనా మెసేజ్‌లు లేదా మీరు పేస్ట్ చేసిన టెక్స్ట్ మాత్రమే · Demo inbox only (no SMS access, no sending or deleting)
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onReadAll}
            aria-label="అన్నీ మెసేజ్‌లు చదవండి (Read all messages)"
            className="min-h-[44px] px-4 py-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-950 text-sm font-bold inline-flex items-center gap-2 hover:bg-emerald-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ListChecks className="w-4 h-4" aria-hidden="true" />
            <span>అన్నీ చదువు · Read All</span>
          </button>
        )}
      </div>

      {/* Active Message Card */}
      {activeMessage ? (
        <div
          aria-live="polite"
          className="rounded-2xl border-2 border-emerald-700 bg-emerald-50/60 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <MessageSquareText
                className="w-6 h-6 text-emerald-800 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="text-xl sm:text-2xl font-bold text-slate-950">
                  {activeMessage.senderTe}
                </p>
                <p className="text-xs sm:text-sm text-slate-600">
                  {activeMessage.senderEn} ·{' '}
                  {activeMessage.source === 'demo'
                    ? 'నమూనా మెసేజ్ (Demo Sample)'
                    : 'మీరు అందించిన మెసేజ్ (User Provided)'}
                </p>
              </div>
            </div>

            <p className="text-base sm:text-lg font-bold text-emerald-950 tabular-nums">
              Message {safeIndex + 1} of {messages.length}
            </p>
          </div>

          {activeMessage.content.trim() ? (
            <p className="text-xl sm:text-2xl font-semibold text-slate-950 leading-relaxed bg-white rounded-xl border border-emerald-200 p-4 sm:p-5">
              {activeMessage.content}
            </p>
          ) : (
            <div className="bg-amber-50 rounded-xl border border-amber-300 p-4 sm:p-5">
              <p className="text-lg sm:text-xl font-bold text-amber-950">
                ఈ మెసేజ్‌లో టెక్స్ట్ లేదు (ఖాళీగా ఉంది)
              </p>
              <p className="text-sm text-amber-900 mt-1">
                Empty message body — included to demonstrate edge-case handling.
              </p>
            </div>
          )}

          {(messagePrompt.awaitingNextConfirmation || isListeningForNext) && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl bg-emerald-900 text-white px-4 py-3 flex items-center gap-2.5"
            >
              <Mic className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-base font-bold">
                {messagePrompt.retryCount > 0
                  ? 'అవునా, వద్దా? వింటున్నాను...'
                  : 'తర్వాతది చదవనా? అవును లేదా వద్దు అని చెప్పండి...'}
              </span>
            </div>
          )}

          {/* Big Fallback Controls: Read, Next, Previous, Repeat, Stop */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onPrevious}
              aria-label="ముందుది చదవండి (Previous message)"
              className="min-h-[56px] px-4 py-3 rounded-xl border-2 border-slate-300 bg-white text-slate-950 text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2 hover:bg-slate-100 cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" aria-hidden="true" />
              <span>ముందుది · Previous</span>
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="తర్వాతది చదవండి (Next message)"
              className="min-h-[56px] px-4 py-3 rounded-xl border-2 border-slate-300 bg-white text-slate-950 text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2 hover:bg-slate-100 cursor-pointer"
            >
              <span>తర్వాతది · Next</span>
              <ChevronRight className="w-6 h-6" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={onReadCurrent}
              aria-label={`ప్రస్తుత మెసేజ్ చదవండి, ${activeMessage.senderTe} (Read message ${safeIndex + 1} of ${messages.length})`}
              className="min-h-[56px] px-4 py-3 rounded-xl bg-emerald-700 text-white text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2 hover:bg-emerald-800 cursor-pointer"
            >
              <Volume2 className="w-5 h-5" aria-hidden="true" />
              <span>చదువు · Read</span>
            </button>

            <button
              type="button"
              onClick={onRepeat}
              aria-label="ఈ మెసేజ్ మళ్ళీ చదవండి (Repeat current message)"
              className="min-h-[56px] px-4 py-3 rounded-xl border-2 border-slate-300 bg-white text-slate-950 text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
              <span>మళ్ళీ · Repeat</span>
            </button>

            <button
              type="button"
              onClick={onStopReading}
              disabled={!isSpeaking && !isListeningForNext}
              aria-label="చదవడం ఆపండి (Stop reading messages)"
              className={`min-h-[56px] px-4 py-3 rounded-xl text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2 ${
                isSpeaking || isListeningForNext
                  ? 'bg-red-700 text-white hover:bg-red-800 cursor-pointer'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <VolumeX className="w-5 h-5" aria-hidden="true" />
              <span>ఆపండి · Stop</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1">
          <p className="text-lg font-bold text-slate-900">ఇంక మెసేజ్లు లేవు</p>
          <p className="text-sm text-slate-600">
            No messages available. Paste your own text below to hear it read aloud.
          </p>
        </div>
      )}

      {/* Tab Switcher: Sample Demo Inbox vs User-Provided Text */}
      <div
        className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl"
        role="tablist"
        aria-label="Message source"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'demo'}
          aria-label={`నమూనా మెసేజ్‌ల జాబితా, ${messages.length} మెసేజ్‌లు (Sample messages list)`}
          onClick={() => setActiveTab('demo')}
          className={`min-h-[48px] px-3 py-2 rounded-xl text-sm sm:text-base font-bold transition-colors cursor-pointer ${
            activeTab === 'demo'
              ? 'bg-white text-slate-950 shadow-sm'
              : 'text-slate-700 hover:text-slate-950'
          }`}
        >
          నమూనా జాబితా ({messages.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'custom'}
          aria-label="మీ మెసేజ్ పేస్ట్ చేయండి లేదా టైప్ చేయండి (Paste or type your own message)"
          onClick={() => setActiveTab('custom')}
          className={`min-h-[48px] px-3 py-2 rounded-xl text-sm sm:text-base font-bold transition-colors cursor-pointer ${
            activeTab === 'custom'
              ? 'bg-white text-slate-950 shadow-sm'
              : 'text-slate-700 hover:text-slate-950'
          }`}
        >
          మీ మెసేజ్ · Paste Text
        </button>
      </div>

      {activeTab === 'demo' ? (
        <div className="space-y-2.5">
          {messages.map((msg, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={msg.id}
                type="button"
                onClick={() => onSelectIndex(idx)}
                aria-current={isSelected ? 'true' : undefined}
                aria-label={`మెసేజ్ ${idx + 1} (${messages.length} లో), ${msg.senderTe}: ${msg.content.trim() ? msg.content : 'ఖాళీ మెసేజ్'}`}
                className={`w-full min-h-[64px] p-4 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-base sm:text-lg font-bold text-slate-950">
                    {idx + 1}. {msg.senderTe}
                  </p>
                  <span className="text-xs font-medium text-slate-600">
                    {msg.source === 'demo' ? 'నమూనా డేటా · Demo' : 'మీ మెసేజ్ · User Text'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{msg.receivedLabel}</p>
                <p className="text-base text-slate-800 mt-2 line-clamp-2">
                  {msg.content.trim()
                    ? msg.content
                    : '(ఖాళీ మెసేజ్ · Empty message body)'}
                </p>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="custom-message-sender"
              className="text-sm font-bold text-slate-900"
            >
              పంపిన వారి పేరు (ఐచ్ఛికం) · Sender Name (Optional)
            </label>
            <button
              type="button"
              onClick={handlePasteFromClipboard}
              aria-label="క్లిప్‌బోర్డ్ నుండి టెక్స్ట్ పేస్ట్ చేయండి (Paste text from clipboard)"
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 inline-flex items-center gap-2 hover:bg-slate-100 cursor-pointer"
            >
              <ClipboardPaste className="w-4 h-4" aria-hidden="true" />
              <span>పేస్ట్ చేయండి · Paste</span>
            </button>
          </div>

          <input
            id="custom-message-sender"
            type="text"
            value={customSender}
            onChange={(e) => setCustomSender(e.target.value)}
            placeholder="ఉదా: డాక్టర్ గారు లేదా Bank"
            aria-label="పంపిన వారి పేరు (Optional sender name)"
            className="w-full min-h-[48px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-base text-slate-950 placeholder:text-slate-400"
          />

          <div>
            <label
              htmlFor="custom-message-body"
              className="block text-sm font-bold text-slate-900 mb-1.5"
            >
              మెసేజ్ టెక్స్ట్ · Message Text
            </label>
            <textarea
              id="custom-message-body"
              rows={4}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="మీరు వినాలనుకుంటున్న మెసేజ్‌ను ఇక్కడ పేస్ట్ చేయండి లేదా టైప్ చేయండి..."
              aria-label="వినాలనుకుంటున్న మెసేజ్ టెక్స్ట్ రాయండి లేదా పేస్ట్ చేయండి (Message text to read aloud)"
              className="w-full p-4 rounded-xl border border-slate-300 bg-white text-lg text-slate-950 placeholder:text-slate-400 leading-relaxed"
            />
          </div>

          {pasteNotice && (
            <p role="status" aria-live="polite" className="text-sm font-medium text-amber-900">
              {pasteNotice}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleReadCustomText}
              aria-label="ఈ మెసేజ్ బిగ్గరగా చదవండి (Read this custom message aloud)"
              className="min-h-[52px] flex-1 px-5 py-3 rounded-xl bg-emerald-700 text-white text-base font-bold inline-flex items-center justify-center gap-2 hover:bg-emerald-800 cursor-pointer"
            >
              <Volume2 className="w-5 h-5" aria-hidden="true" />
              <span>ఈ మెసేజ్ చదువు · Read This Message</span>
            </button>

            {customText && (
              <button
                type="button"
                onClick={() => {
                  setCustomText('');
                  setPasteNotice(null);
                }}
                aria-label="రాసిన మెసేజ్ టెక్స్ట్ క్లియర్ చేయండి (Clear message text)"
                className="min-h-[52px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 text-base font-semibold inline-flex items-center gap-2 hover:bg-slate-100 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>క్లియర్</span>
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
