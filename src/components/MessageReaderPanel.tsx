import { useState } from 'react';
import {
  ClipboardPaste,
  MessageSquareText,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { VoiceMessage } from '../types/bujji';

interface MessageReaderPanelProps {
  messages: VoiceMessage[];
  selectedMessageId: string;
  isSpeaking: boolean;
  onSelectMessage: (message: VoiceMessage) => void;
  onReadMessage: (message: VoiceMessage) => void;
  onStopReading: () => void;
  onRepeatMessage: () => void;
  onUserMessageSubmit: (senderName: string, content: string) => void;
  onEmptyMessageAttempt: () => void;
}

type ReaderTab = 'demo' | 'custom';

export function MessageReaderPanel({
  messages,
  selectedMessageId,
  isSpeaking,
  onSelectMessage,
  onReadMessage,
  onStopReading,
  onRepeatMessage,
  onUserMessageSubmit,
  onEmptyMessageAttempt,
}: MessageReaderPanelProps) {
  const [activeTab, setActiveTab] = useState<ReaderTab>('demo');
  const [customSender, setCustomSender] = useState('');
  const [customText, setCustomText] = useState('');
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);

  const selectedMessage =
    messages.find((m) => m.id === selectedMessageId) ?? messages[0] ?? null;

  const handlePasteFromClipboard = async () => {
    setPasteNotice(null);
    if (!navigator.clipboard?.readText) {
      setPasteNotice('క్లిప్‌బోర్డ్ పేస్ట్ ఈ బ్రౌజర్‌లో లేదు. దయచేసి బాక్స్‌లో టైప్ లేదా పేస్ట్ చేయండి.');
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
      setPasteNotice('పేస్ట్ అనుమతి లేదు. దయచేసి బాక్స్‌లో లాంగ్-ప్రెస్ చేసి పేస్ట్ చేయండి.');
    }
  };

  const handleReadCustomText = () => {
    if (!customText.trim()) {
      onEmptyMessageAttempt();
      return;
    }
    onUserMessageSubmit(customSender.trim() || 'మీరు అందించిన సందేశం (Your Message)', customText.trim());
  };

  return (
    <section
      aria-label="Message Reader"
      className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 flex flex-col gap-5"
    >
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-950">
          మెసేజ్ చదవండి · Read Messages
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          నమూనా మెసేజ్‌లు లేదా మీరు పేస్ట్ చేసిన టెక్స్ట్ మాత్రమే · Not connected to real SMS inbox
        </p>
      </div>

      {/* Tab Switcher: Sample Demo vs User-Provided Text */}
      <div
        className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl"
        role="tablist"
        aria-label="Message source"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'demo'}
          onClick={() => setActiveTab('demo')}
          className={`min-h-[48px] px-3 py-2 rounded-xl text-sm sm:text-base font-bold transition-colors cursor-pointer ${
            activeTab === 'demo'
              ? 'bg-white text-slate-950 shadow-sm'
              : 'text-slate-700 hover:text-slate-950'
          }`}
        >
          నమూనా మెసేజ్‌లు · Samples
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'custom'}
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
          {messages.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center space-y-1">
              <p className="text-lg font-bold text-slate-900">
                చదవడానికి మెసేజ్‌లు ఏవీ లేవు
              </p>
              <p className="text-sm text-slate-600">
                No messages available. Switch to “Paste Text” to read your own message aloud.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isSelected = selectedMessage?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => onSelectMessage(msg)}
                  className={`w-full min-h-[64px] p-4 rounded-2xl border-2 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-emerald-700 bg-emerald-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-base sm:text-lg font-bold text-slate-950">
                      {msg.senderTe}
                    </p>
                    <span className="text-xs font-medium text-slate-600">
                      {msg.source === 'demo' ? 'నమూనా డేటా · Sample' : 'మీ మెసేజ్ · Your Text'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{msg.receivedLabel}</p>
                  <p className="text-base text-slate-800 mt-2 line-clamp-2">
                    {msg.content}
                  </p>
                </button>
              );
            })
          )}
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
              className="w-full p-4 rounded-xl border border-slate-300 bg-white text-lg text-slate-950 placeholder:text-slate-400 leading-relaxed"
            />
          </div>

          {pasteNotice && (
            <p className="text-sm font-medium text-amber-900">{pasteNotice}</p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleReadCustomText}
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
                className="min-h-[52px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 text-base font-semibold inline-flex items-center gap-2 hover:bg-slate-100 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>క్లియర్</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Selected Message Reader Card */}
      {selectedMessage && (
        <div className="rounded-2xl border-2 border-emerald-700 bg-emerald-50/60 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <MessageSquareText className="w-6 h-6 text-emerald-800 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-lg font-bold text-slate-950">
                  {selectedMessage.senderTe}
                </p>
                <p className="text-xs text-slate-600">
                  {selectedMessage.senderEn} ·{' '}
                  {selectedMessage.source === 'demo'
                    ? 'నమూనా మెసేజ్ (Demo Sample)'
                    : 'మీరు అందించిన మెసేజ్ (User Provided)'}
                </p>
              </div>
            </div>
          </div>

          <p className="text-xl sm:text-2xl font-semibold text-slate-950 leading-relaxed bg-white rounded-xl border border-emerald-200 p-4">
            {selectedMessage.content}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => onReadMessage(selectedMessage)}
              className="min-h-[52px] px-4 py-3 rounded-xl bg-emerald-700 text-white text-base font-bold inline-flex items-center justify-center gap-2 hover:bg-emerald-800 cursor-pointer"
            >
              <Volume2 className="w-5 h-5" aria-hidden="true" />
              <span>చదువు · Read</span>
            </button>

            <button
              type="button"
              onClick={onStopReading}
              disabled={!isSpeaking}
              className={`min-h-[52px] px-4 py-3 rounded-xl text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${
                isSpeaking
                  ? 'bg-red-700 text-white hover:bg-red-800'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <VolumeX className="w-5 h-5" aria-hidden="true" />
              <span>ఆపండి · Stop</span>
            </button>

            <button
              type="button"
              onClick={onRepeatMessage}
              className="min-h-[52px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-950 text-base font-bold inline-flex items-center justify-center gap-2 hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
              <span>మళ్ళీ · Repeat</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
