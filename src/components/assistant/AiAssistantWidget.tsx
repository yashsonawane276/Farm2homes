/**
 * ============================================================================
 * SECTION: FAM2HOME AI SHOPPING & SUPPORT ASSISTANT WIDGET
 * FILE:    src/components/assistant/AiAssistantWidget.tsx
 * PURPOSE: Floating bottom-right multi-turn AI chat panel grounded in live Fam2Home catalog, order, delivery, and policy data.
 * API/ENV: Calls POST /api/assistant (server-side GEMINI_API_KEY via assistantApi.chat)
 * EDIT:    Customize starter prompts, labels, or panel dimensions here.
 * ============================================================================
 */
import { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import type { CustomerPage, Farmer, Order, Product, RegionConfig } from '../../types';
import { FAQS } from '../../data/seed';
import { assistantApi, type AssistantMessage } from '../../services/api';

interface ChatEntry extends AssistantMessage {
  id: string;
}

const STARTER_PROMPTS = [
  'Find organic vegetables in stock',
  'What is my latest order status?',
  'Explain your return & refund policy',
  'How fast is delivery & what are the fees?',
];

const WELCOME_MESSAGE: ChatEntry = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Hi! I am your Fam2Home Assistant. Ask me about fresh produce, prices, organic certifications, your order status, delivery times, or our return policy.',
};

function renderSafeFormattedText(text: string) {
  const cleaned = text.replace(/__(.+?)__/g, '$1');
  const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function AiAssistantWidget({
  products,
  orders,
  farmers,
  region,
  pinCode,
  onNavigate,
}: {
  products: Product[];
  orders: Order[];
  farmers: Farmer[];
  region: RegionConfig;
  pinCode: string;
  onNavigate: (page: CustomerPage) => void;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const inFlightRef = useRef(false);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = setTimeout(() => inputRef.current?.focus(), 120);
      return () => clearTimeout(timer);
    }
  }, [open, messages, loading]);

  const buildContext = () => {
    const farmById = Object.fromEntries(farmers.map((f) => [f.id, f.name]));
    return {
      regionCode: region.code,
      currencySymbol: region.symbol,
      pinCode,
      products: products
        .filter((p) => p.active && p.moderationStatus === 'approved')
        .slice(0, 30)
        .map((p) => ({
          name: p.name,
          category: p.category,
          priceInr: p.priceInr,
          unit: p.unitLabel || p.baseUnit,
          stock: p.stock,
          organic: p.organic,
          farmName: farmById[p.farmerId],
          deliveryMinutes: p.deliveryMinutes,
          description: p.description,
        })),
      orders: orders.slice(0, 12).map((o) => ({
        id: o.id,
        status: o.status,
        totalInr: o.totalInr,
        slot: o.slot,
        itemNames: o.items.map((i) => i.name),
        deliveryPartnerName: o.deliveryPartnerName,
        city: o.address.city,
        refundStatus: o.refundStatus,
      })),
      faqs: FAQS,
    };
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || inFlightRef.current) return;

    inFlightRef.current = true;
    setError(null);
    setLastFailedPrompt(null);
    setInput('');
    setLoading(true);

    const userEntry: ChatEntry = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: text,
    };

    const nextHistory = [...messages, userEntry];
    setMessages(nextHistory);

    const apiMessages: AssistantMessage[] = nextHistory
      .filter((m) => m.id !== 'welcome')
      .slice(-16)
      .map(({ role, content }) => ({ role, content }));

    try {
      const res = await assistantApi.chat({
        messages: apiMessages,
        context: buildContext(),
      });
      if (!res.ok || !res.data?.reply) {
        setError(res.error ?? 'Could not get a response from the AI Assistant.');
        setLastFailedPrompt(text);
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: res.data!.reply,
        },
      ]);
    } catch {
      setError('Unable to reach the AI Assistant server. Please check your connection and try again.');
      setLastFailedPrompt(text);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const handleRetry = () => {
    if (!lastFailedPrompt || inFlightRef.current) return;
    // Remove the failed trailing user bubble before retrying to prevent duplicate turns.
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === 'user' && last.content === lastFailedPrompt) {
        return prev.slice(0, -1);
      }
      return prev;
    });
    const retryText = lastFailedPrompt;
    setLastFailedPrompt(null);
    setTimeout(() => {
      void sendMessage(retryText);
    }, 0);
  };

  const handleReset = () => {
    if (inFlightRef.current) return;
    setMessages([WELCOME_MESSAGE]);
    setError(null);
    setLastFailedPrompt(null);
  };

  return (
    <>
      {/* Floating launcher button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Fam2Home AI Assistant"
          className="btn-primary-green fixed bottom-[76px] md:bottom-5 end-4 md:end-5 z-40 min-h-[48px] md:min-h-[52px] px-3.5 md:px-4 rounded-full bg-[#2E7D32] hover:bg-[#256628] text-white shadow-xl border border-white/20 flex items-center gap-2 cursor-pointer"
        >
          <Sparkles className="w-5 h-5" aria-hidden="true" />
          <span className="text-sm font-bold hidden sm:inline">AI Assistant</span>
          <MessageCircle className="w-4 h-4 sm:hidden" aria-hidden="true" />
        </button>
      )}

      {/* Responsive Chat Panel */}
      {open && (
        <section
          role="dialog"
          aria-label="Fam2Home AI Assistant"
          className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:end-5 sm:bottom-5 z-50 sm:w-[390px] h-[min(78vh,600px)] rounded-2xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] shadow-2xl flex flex-col overflow-hidden animate-fade-up"
        >
          {/* Header */}
          <div className="bg-[#2E7D32] text-white px-4 py-3 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold leading-tight truncate">Fam2Home Assistant</h2>
                <p className="text-[11px] text-white/80 truncate">
                  Live catalog, orders & support help
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Assistant"
                className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[var(--f2h-bg)]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                    msg.role === 'user'
                      ? 'bg-[#2E7D32] text-white rounded-br-md'
                      : 'bg-[var(--f2h-surface)] border border-[var(--f2h-border)] text-[var(--f2h-ink)] rounded-bl-md shadow-xs'
                  }`}
                >
                  {msg.role === 'assistant' ? renderSafeFormattedText(msg.content) : msg.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-md bg-[var(--f2h-surface)] border border-[var(--f2h-border)] px-3.5 py-2.5 inline-flex items-center gap-2 text-xs text-[var(--f2h-ink-muted)]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2E7D32]" aria-hidden="true" />
                  <span>Checking live Fam2Home data...</span>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3 text-xs text-[#B91C1C] space-y-2"
              >
                <p>{error}</p>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    disabled={loading}
                    className="font-bold underline cursor-pointer disabled:opacity-60"
                  >
                    Retry message
                  </button>
                )}
              </div>
            )}

            {messages.length === 1 && !loading && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold text-[var(--f2h-ink-subtle)] uppercase tracking-wide">
                  Quick questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="text-left text-xs px-3 py-1.5 rounded-xl bg-[var(--f2h-surface)] border border-[var(--f2h-border)] hover:border-[#2E7D32] text-[var(--f2h-ink)] cursor-pointer transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          {/* Shortcut links */}
          <div className="px-3 py-2 border-t border-[var(--f2h-border)] bg-[var(--f2h-surface)] flex items-center gap-2 text-[11px] shrink-0">
            <button
              type="button"
              onClick={() => {
                onNavigate('shop');
                setOpen(false);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--f2h-surface-muted)] hover:bg-[var(--f2h-primary-light)] text-[var(--f2h-ink)] font-semibold cursor-pointer"
            >
              <ShoppingBag className="w-3 h-3 text-[#2E7D32]" aria-hidden="true" />
              Browse Shop
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate('tracking');
                setOpen(false);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--f2h-surface-muted)] hover:bg-[var(--f2h-primary-light)] text-[var(--f2h-ink)] font-semibold cursor-pointer"
            >
              <Truck className="w-3 h-3 text-[#FF6B1A]" aria-hidden="true" />
              Track Orders
            </button>
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="p-3 border-t border-[var(--f2h-border)] bg-[var(--f2h-surface)] flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              maxLength={1000}
              placeholder="Ask about produce, orders, delivery..."
              aria-label="Ask Fam2Home AI Assistant"
              className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-[var(--f2h-bg)] border border-[var(--f2h-border)] text-sm text-[var(--f2h-ink)] placeholder:text-[var(--f2h-ink-subtle)] focus:border-[#2E7D32] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="min-h-[42px] min-w-[42px] rounded-xl bg-[#2E7D32] hover:bg-[#256628] disabled:opacity-50 text-white flex items-center justify-center cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
