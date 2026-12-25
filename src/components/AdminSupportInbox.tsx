import { FormEvent, useEffect, useState } from 'react';
import { Bot, MessageCircle, RefreshCw, Send, UserCheck } from 'lucide-react';
import { SupportThread, SupportThreadStatus } from '../types';
import { formatMessageTime } from '../utils/engagement';

interface AdminSupportInboxProps {
  threads: SupportThread[];
  onRefresh: () => void;
  onReply: (threadId: string, text: string) => Promise<boolean>;
  onUpdateStatus: (threadId: string, status: SupportThreadStatus) => Promise<void>;
}

export function AdminSupportInbox({
  threads,
  onRefresh,
  onReply,
  onUpdateStatus,
}: AdminSupportInboxProps) {
  const [selectedId, setSelectedId] = useState<string | null>(() => threads[0]?.id ?? null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!selectedId && threads.length > 0) {
      setSelectedId(threads[0].id);
    } else if (selectedId && !threads.some((t) => t.id === selectedId)) {
      setSelectedId(threads[0]?.id ?? null);
    }
  }, [threads, selectedId]);

  const activeThread = threads.find((t) => t.id === selectedId) ?? null;

  async function handleSendReply(event: FormEvent) {
    event.preventDefault();
    if (!activeThread || !replyText.trim() || sending) return;
    setSending(true);
    const ok = await onReply(activeThread.id, replyText.trim());
    if (ok) {
      setReplyText('');
    }
    setSending(false);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-xl">
          <h2 className="font-display text-2xl font-medium text-[var(--color-ink)]">
            Customer Support Inbox ({threads.length})
          </h2>
          <p className="text-sm text-[var(--color-ink-secondary)] mt-1">
            Every customer who messages your floating AI helpline appears here. Reply directly to
            reach them inside the same chat window.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 text-sm font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] bg-[var(--color-surface)] hover:border-[var(--color-ink)] rounded-md cursor-pointer shrink-0"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Refresh
        </button>
      </div>

      {threads.length === 0 ? (
        <div className="p-12 text-center rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface)]">
          <MessageCircle className="w-8 h-8 mx-auto text-[var(--color-ink-muted)] mb-3" aria-hidden="true" />
          <p className="font-medium text-[var(--color-ink)]">No customer messages yet</p>
          <p className="text-sm text-[var(--color-ink-muted)] mt-1">
            When a shopper sends a message in the floating helpline chatbox, their thread will
            appear here immediately.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface)] overflow-hidden min-h-[480px]">
          <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[var(--color-hairline)] divide-y divide-[var(--color-hairline)] max-h-[300px] lg:max-h-[560px] overflow-y-auto">
            {threads.map((thread) => {
              const lastMsg = thread.messages[thread.messages.length - 1];
              const isSelected = thread.id === selectedId;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => setSelectedId(thread.id)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[var(--color-accent-soft)]' : 'hover:bg-[var(--color-canvas)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                      {thread.customerName}
                    </p>
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded shrink-0 ${
                        thread.status === 'Open'
                          ? 'bg-amber-100 text-amber-800'
                          : thread.status === 'Replied'
                            ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent)]'
                            : 'bg-neutral-200 text-neutral-700'
                      }`}
                    >
                      {thread.status}
                    </span>
                  </div>
                  {(thread.customerEmail || thread.customerPhone) && (
                    <p className="text-[11px] text-[var(--color-ink-muted)] truncate mb-1">
                      {thread.customerEmail || thread.customerPhone}
                    </p>
                  )}
                  <p className="text-xs text-[var(--color-ink-secondary)] truncate">
                    {lastMsg?.text || 'No messages'}
                  </p>
                </button>
              );
            })}
          </aside>

          <div className="lg:col-span-8 flex flex-col bg-[#efeae2]">
            {activeThread && (
              <>
                <div className="px-4 py-3 bg-[var(--color-surface)] border-b border-[var(--color-hairline)] flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                      {activeThread.customerName}
                    </p>
                    <p className="text-xs text-[var(--color-ink-muted)] truncate">
                      {[activeThread.customerEmail, activeThread.customerPhone]
                        .filter(Boolean)
                        .join(' · ') || 'Guest shopper'}
                    </p>
                  </div>
                  <select
                    aria-label="Conversation status"
                    value={activeThread.status}
                    onChange={(e) =>
                      void onUpdateStatus(
                        activeThread.id,
                        e.target.value as SupportThreadStatus
                      )
                    }
                    className="h-8 px-2.5 text-xs bg-[var(--color-canvas)] border border-[var(--color-hairline-strong)] rounded-md cursor-pointer"
                  >
                    <option value="Open">Open</option>
                    <option value="Replied">Replied</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-2.5 max-h-[380px]">
                  {activeThread.messages.map((msg) => {
                    const isOwner = msg.sender === 'owner';
                    const isAi = msg.sender === 'ai';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isOwner ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed shadow-sm ${
                            isOwner
                              ? 'rounded-tr-sm bg-[#1a4d3e] text-white'
                              : isAi
                                ? 'rounded-tl-sm bg-white text-[var(--color-ink)] border border-[var(--color-hairline)]'
                                : 'rounded-tl-sm bg-[#d9fdd3] text-[#111b21]'
                          }`}
                        >
                          <p
                            className={`text-[10px] font-semibold uppercase tracking-wide mb-0.5 flex items-center gap-1 ${
                              isOwner
                                ? 'text-[#d9fdd3]'
                                : isAi
                                  ? 'text-[#1a4d3e]'
                                  : 'text-[#14532d]'
                            }`}
                          >
                            {isOwner ? (
                              <>
                                <UserCheck className="w-3 h-3" aria-hidden="true" />
                                You (Owner)
                              </>
                            ) : isAi ? (
                              <>
                                <Bot className="w-3 h-3" aria-hidden="true" />
                                AI Helpline
                              </>
                            ) : (
                              activeThread.customerName
                            )}
                          </p>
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
                </div>

                <form
                  onSubmit={handleSendReply}
                  className="p-3 bg-[#f0f2f5] border-t border-[var(--color-hairline)] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply directly to ${activeThread.customerName}...`}
                    aria-label="Reply to customer"
                    className="flex-1 h-10 px-4 rounded-full bg-white text-sm border border-[var(--color-hairline)] focus:outline-none focus:border-[#1a4d3e]"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim() || sending}
                    className="h-10 px-4 rounded-full bg-[#1a4d3e] hover:bg-[#133a2f] disabled:opacity-45 text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    Reply
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
