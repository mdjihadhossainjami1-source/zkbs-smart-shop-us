import { FormEvent, useEffect, useRef, useState } from 'react';
import { Bot, MessageCircle, Send, UserCheck, X } from 'lucide-react';
import { CustomerProfile, Product, SupportMessage, SupportThread } from '../types';
import { getLowestMerchantOffer } from '../utils/catalog';
import { formatMessageTime } from '../utils/engagement';

interface SupportChatWidgetProps {
  brandName: string;
  products: Product[];
  customerProfile: CustomerProfile;
  threadId: string | null;
  threadSecret: string | null;
  onPersistThreadSession: (threadId: string, threadSecret: string) => void;
}

const STARTER_PROMPTS = [
  'What are your best Amazon US deals?',
  'How do I claim my welcome voucher?',
  'Do products include Prime shipping?',
  'I want to talk to the store owner',
];

export function SupportChatWidget({
  brandName,
  products,
  customerProfile,
  threadId,
  threadSecret,
  onPersistThreadSession,
}: SupportChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [guestName, setGuestName] = useState(customerProfile.name || '');
  const [guestEmail, setGuestEmail] = useState(customerProfile.email || '');
  const [showContactBar, setShowContactBar] = useState(!customerProfile.name);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (customerProfile.name && !guestName) setGuestName(customerProfile.name);
    if (customerProfile.email && !guestEmail) setGuestEmail(customerProfile.email);
  }, [customerProfile.name, customerProfile.email, guestName, guestEmail]);

  useEffect(() => {
    if (!open || !threadId || !threadSecret) return;
    let active = true;

    const loadThread = () => {
      fetch(`/api/chat/thread/${encodeURIComponent(threadId)}`, {
        headers: { 'X-Thread-Token': threadSecret },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { thread?: SupportThread } | null) => {
          if (active && data?.thread?.messages) {
            setMessages(data.thread.messages);
          }
        })
        .catch(() => {});
    };

    loadThread();
    const timer = window.setInterval(loadThread, 8000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [open, threadId, threadSecret]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length, sending]);

  function buildCatalogSummary(): string {
    return products
      .slice(0, 6)
      .map((p) => {
        const offer = getLowestMerchantOffer(p);
        return `- ${p.name} (${p.category}): $${offer.price} USD (was $${offer.originalPrice})${
          offer.promoCode ? `, code ${offer.promoCode}` : ''
        }`;
      })
      .join('\n');
  }

  async function sendMessage(textToSend: string) {
    const cleanText = textToSend.trim();
    if (!cleanText || sending) return;
    setDraft('');
    setSending(true);
    setErrorText(null);

    const optimisticMsg: SupportMessage = {
      id: `local-${Date.now()}`,
      sender: 'customer',
      text: cleanText,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          threadId: threadId ?? undefined,
          threadSecret: threadSecret ?? undefined,
          message: cleanText,
          customerName: guestName.trim() || customerProfile.name || 'US Shopper',
          customerEmail: guestEmail.trim() || customerProfile.email || undefined,
          customerPhone: customerProfile.phone || undefined,
          catalogSummary: buildCatalogSummary(),
        }),
      });
      const data = (await res.json()) as {
        threadId?: string;
        threadSecret?: string;
        thread?: SupportThread;
        aiError?: string;
        error?: string;
      };

      if (data.threadId && data.threadSecret) {
        onPersistThreadSession(data.threadId, data.threadSecret);
      }
      if (data.thread?.messages) {
        setMessages(data.thread.messages);
      }
      if (!res.ok) {
        setErrorText(data.aiError ?? data.error ?? 'Support service is temporarily unavailable.');
      }
    } catch {
      setErrorText('Could not reach the support server. Please try again.');
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void sendMessage(draft);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <section
          role="dialog"
          aria-label="ZKBS AI Helpline Support Chat"
          className="w-[calc(100vw-2.5rem)] sm:w-[372px] h-[520px] max-h-[calc(100vh-7rem)] flex flex-col rounded-2xl border border-[var(--color-hairline-strong)] bg-[#efeae2] shadow-2xl overflow-hidden"
        >
          <header className="px-4 py-3 bg-[#1a4d3e] text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <MessageCircle className="w-4.5 h-4.5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold truncate leading-tight">
                  Support Helpline
                </h2>
                <p className="text-[11px] text-white/80 truncate">
                  AI + Direct Owner Support
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowContactBar((prev) => !prev)}
                className="text-[11px] px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                {showContactBar ? 'Hide info' : 'Your info'}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close support chat"
                className="h-8 w-8 inline-flex items-center justify-center rounded-full hover:bg-white/15 text-white cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {showContactBar && (
            <div className="px-3 py-2 bg-[#f7f7f4] border-b border-[var(--color-hairline)] grid grid-cols-2 gap-2 shrink-0">
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Your name"
                aria-label="Your name"
                className="h-8 px-2.5 text-xs rounded bg-white border border-[var(--color-hairline-strong)]"
              />
              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="Email (optional)"
                aria-label="Your email"
                className="h-8 px-2.5 text-xs rounded bg-white border border-[var(--color-hairline-strong)]"
              />
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5">
            <div className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-[var(--color-ink)] shadow-sm">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#1a4d3e] mb-0.5 flex items-center gap-1">
                  <Bot className="w-3 h-3" aria-hidden="true" />
                  AI Helpline
                </p>
                <p>
                  Welcome to {brandName}! Ask about Amazon US products, Prime shipping, or
                  vouchers. Every message is also shared with our store owner for direct help.
                </p>
              </div>
            </div>

            {messages.length === 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="text-[11px] px-2.5 py-1.5 rounded-full bg-white/90 hover:bg-white border border-[#1a4d3e]/20 text-[#1a4d3e] font-medium cursor-pointer transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {messages.map((msg) => {
              const isCustomer = msg.sender === 'customer';
              const isOwner = msg.sender === 'owner';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed shadow-sm ${
                      isCustomer
                        ? 'rounded-tr-sm bg-[#d9fdd3] text-[#111b21]'
                        : isOwner
                          ? 'rounded-tl-sm bg-[#1a4d3e] text-white'
                          : 'rounded-tl-sm bg-white text-[var(--color-ink)]'
                    }`}
                  >
                    {!isCustomer && (
                      <p
                        className={`text-[10px] font-semibold uppercase tracking-wide mb-0.5 flex items-center gap-1 ${
                          isOwner ? 'text-[#d9fdd3]' : 'text-[#1a4d3e]'
                        }`}
                      >
                        {isOwner ? (
                          <>
                            <UserCheck className="w-3 h-3" aria-hidden="true" />
                            Owner Support
                          </>
                        ) : (
                          <>
                            <Bot className="w-3 h-3" aria-hidden="true" />
                            AI Helpline
                          </>
                        )}
                      </p>
                    )}
                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    <p
                      className={`text-[10px] mt-1 text-right tabular-nums ${
                        isOwner ? 'text-white/70' : 'text-black/45'
                      }`}
                    >
                      {formatMessageTime(msg.timestamp)}
                    </p>
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-tl-sm bg-white px-3.5 py-2 text-xs text-[var(--color-ink-muted)] shadow-sm">
                  Typing reply…
                </div>
              </div>
            )}

            {errorText && (
              <div
                role="alert"
                className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900"
              >
                {errorText}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="px-2.5 py-2.5 bg-[#f0f2f5] border-t border-[var(--color-hairline)] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type your message..."
              aria-label="Type your support message"
              className="flex-1 h-10 px-4 rounded-full bg-white text-sm text-[var(--color-ink)] border border-[var(--color-hairline)] focus:outline-none focus:border-[#1a4d3e]"
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              aria-label="Send message"
              className="h-10 w-10 rounded-full bg-[#1a4d3e] hover:bg-[#133a2f] disabled:opacity-45 text-white inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close support helpline chat' : 'Open AI helpline support chat'}
        className="h-12 w-12 sm:w-auto sm:px-4 rounded-full bg-[#1a4d3e] hover:bg-[#133a2f] text-white shadow-lg inline-flex items-center justify-center gap-2 font-medium text-sm cursor-pointer transition-transform active:scale-95"
      >
        {open ? (
          <X className="w-5 h-5" aria-hidden="true" />
        ) : (
          <MessageCircle className="w-5 h-5" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">{open ? 'Close' : 'Help & Chat'}</span>
      </button>
    </div>
  );
}
