import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, X, RotateCcw, Phone, ArrowUpRight, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { COMPANY_INFO } from '../data/siteData';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

function renderInlineBold(line: string): React.ReactNode[] {
  const segments = line.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((seg, i) => {
    if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{seg}</React.Fragment>;
  });
}

function renderFormattedMessage(text: string): React.ReactNode {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        const isBullet = trimmed.startsWith('* ') || trimmed.startsWith('- ');
        const content = isBullet ? trimmed.slice(2) : trimmed;
        if (isBullet) {
          return (
            <div key={idx} className="flex items-start gap-2">
              <span className="text-emerald-800 font-bold leading-relaxed" aria-hidden="true">
                ·
              </span>
              <span>{renderInlineBold(content)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(content)}</p>;
      })}
    </div>
  );
}

const STARTER_PROMPTS = {
  en: [
    'What e-waste items do you accept?',
    'How can I sell electronic scrap?',
    'What ISO & CPCB certifications do you have?',
    'Where is your recycling plant located?',
  ],
  hi: [
    'आप कौन सा ई-वेस्ट स्वीकार करते हैं?',
    'मैं अपना इलेक्ट्रॉनिक स्क्रैप कैसे बेचूं?',
    'आपके पास कौन से ISO और CPCB प्रमाणन हैं?',
    'आपका रीसाइक्लिंग प्लांट कहाँ स्थित है?',
  ],
};

export const AiChatbot: React.FC = () => {
  const { lang, localizePath, pick } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = setTimeout(() => inputRef.current?.focus(), 80);
      return () => clearTimeout(timer);
    }
  }, [isOpen, messages, loading]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed.slice(0, 1200),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: lang,
          messages: nextHistory.slice(-14).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      const data = (await resp.json()) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        setError(
          data.error ||
            pick(
              'Unable to get a response right now. Please try again.',
              'अभी उत्तर प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।'
            )
        );
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: data.reply || '',
        },
      ]);
    } catch {
      setError(
        pick(
          'Network error while connecting to AVITAAS Assistant. Please try again.',
          'अवितास सहायक से जुड़ने में नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const resetChat = () => {
    setMessages([]);
    setError(null);
    setInput('');
  };

  const greetingText = pick(
    'Hello! Welcome to AVITAAS Recycling Hub. Ask me anything about our e-waste recycling services, accepted materials, ISO & CPCB compliance, or how to sell your electronic and industrial scrap.',
    'नमस्ते! अवितास रीसाइक्लिंग हब में आपका स्वागत है। आप हमारी ई-वेस्ट रीसाइक्लिंग सेवाओं, स्वीकार्य सामग्री, ISO व CPCB प्रमाणन या अपना स्क्रैप बेचने के बारे में कुछ भी पूछ सकते हैं।'
  );

  const starters = lang === 'hi' ? STARTER_PROMPTS.hi : STARTER_PROMPTS.en;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {/* Chat Panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-label={pick('AVITAAS AI Assistant Chat', 'अवितास एआई सहायक चैट')}
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[395px] h-[550px] max-h-[82vh] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="bg-emerald-950 text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="bg-white rounded-md px-1.5 py-1 shrink-0">
                <img
                  src={COMPANY_INFO.logo}
                  alt="AVITAAS"
                  className="h-6 w-auto object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-tight truncate">
                  {pick('AVITAAS AI Assistant', 'अवितास एआई सहायक')}
                </p>
                <p className="text-[11px] text-emerald-300 truncate">
                  {pick('E-Waste & B2B Recycling Desk', 'ई-वेस्ट एवं बी2बी रीसाइक्लिंग सहायता')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={resetChat}
                  title={pick('New Conversation', 'नई बातचीत')}
                  aria-label={pick('Reset conversation', 'बातचीत रीसेट करें')}
                  className="p-1.5 text-emerald-200 hover:text-white hover:bg-emerald-900 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={pick('Close chat', 'चैट बंद करें')}
                className="p-1.5 text-emerald-200 hover:text-white hover:bg-emerald-900 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50">
            {/* Initial Welcome Bubble */}
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-900 text-white flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
              <div className="bg-white border border-slate-200 rounded-xl rounded-tl-sm px-3.5 py-2.5 text-xs sm:text-[13px] text-slate-700 leading-relaxed shadow-xs">
                {greetingText}
              </div>
            </div>

            {/* Starter Prompt Suggestions */}
            {messages.length === 0 && (
              <div className="pl-9 space-y-2">
                <p className="text-[11px] font-semibold text-slate-500">
                  {pick('Quick questions:', 'त्वरित प्रश्न:')}
                </p>
                <div className="flex flex-col gap-1.5">
                  {starters.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="text-left text-xs text-emerald-950 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-lg px-3 py-2 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Conversation History */}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'items-start gap-2.5'}`}
              >
                {msg.role === 'model' && (
                  <div className="w-7 h-7 rounded-lg bg-emerald-900 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                )}
                <div
                  className={`max-w-[84%] rounded-xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-emerald-900 text-white rounded-tr-sm whitespace-pre-line'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-xs'
                  }`}
                >
                  {msg.role === 'model' ? renderFormattedMessage(msg.text) : msg.text}
                </div>
              </div>
            ))}

            {/* Loading indicator */}
            {loading && (
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-emerald-900 text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse" aria-hidden="true" />
                </div>
                <div className="bg-white border border-slate-200 rounded-xl rounded-tl-sm px-3.5 py-2.5 text-xs text-slate-500">
                  {pick('Thinking...', 'उत्तर तैयार हो रहा है...')}
                </div>
              </div>
            )}

            {/* Error Alert */}
            {error && (
              <div
                role="alert"
                className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
              >
                {error}
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Quick Navigation Strip */}
          <div className="px-3 py-2 bg-white border-t border-slate-200 flex items-center justify-between gap-2 text-[11px] shrink-0">
            <div className="flex items-center gap-2 overflow-x-auto">
              <Link
                to={localizePath('/sell-waste')}
                onClick={() => setIsOpen(false)}
                className="inline-flex items-center gap-1 font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap"
              >
                <span>{pick('Sell Your Waste', 'अपना स्क्रैप बेचें')}</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <Link
                to="/supplier"
                onClick={() => setIsOpen(false)}
                className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-emerald-900 whitespace-nowrap"
              >
                <span>{pick('Supplier Portal', 'सप्लायर पोर्टल')}</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
            <a
              href={`tel:${COMPANY_INFO.phoneTel}`}
              className="inline-flex items-center gap-1 font-mono font-medium text-slate-600 hover:text-emerald-900 whitespace-nowrap shrink-0"
            >
              <Phone className="w-3 h-3" />
              <span>9091555551</span>
            </a>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1000}
              disabled={loading}
              placeholder={pick('Ask about e-waste, services, or selling...', 'ई-वेस्ट, सेवाओं या बिक्री के बारे में पूछें...')}
              className="flex-1 px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:bg-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={pick('Send message', 'संदेश भेजें')}
              className="p-2.5 bg-emerald-900 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-lg transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={pick('Open AVITAAS AI Assistant', 'अवितास एआई सहायक खोलें')}
        className="inline-flex items-center gap-2.5 px-4 py-3 bg-emerald-900 hover:bg-emerald-800 text-white text-sm font-semibold rounded-full shadow-lg border border-emerald-700/60 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4" />
            <span>{pick('Close Chat', 'बंद करें')}</span>
          </>
        ) : (
          <>
            <MessageSquare className="w-4 h-4" />
            <span>{pick('Ask AVITAAS AI', 'AVITAAS AI से पूछें')}</span>
          </>
        )}
      </button>
    </div>
  );
};
