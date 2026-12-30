"use client";

import { fetchWithJwt } from "@/lib/jwt";
import { ArrowUpRight, Loader2, MessageCircle, Send, Sparkles, Trash2, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_ITEMS = 12;

type ChatRole = "user" | "assistant";

interface SuggestedLink {
  label: string;
  href: string;
}

interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  links?: SuggestedLink[];
}

const QUICK_PROMPTS = [
  "Who can receive O-?",
  "Donation cooldown rules",
  "How to post an urgent request",
  "Find donors in Dhaka",
];

const WELCOME_MESSAGE =
  "Hi! I'm PulseBridge Assistant. Ask me about blood-group compatibility, donation eligibility and cooldowns, or how to use PulseBridge to find donors, post requests, and fund the network.";

const WELCOME_LINKS: SuggestedLink[] = [
  { label: "Blood requests", href: "/requests" },
  { label: "Find a donor", href: "/find-donor" },
  { label: "Create request", href: "/dashboard/create-donation-request" },
];

function createMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function initialMessages(): ChatMessage[] {
  return [
    {
      id: "welcome",
      role: "assistant",
      content: WELCOME_MESSAGE,
      links: WELCOME_LINKS,
    },
  ];
}

export function BloodDonationChatbot() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    if (!list) return;
    list.scrollTop = list.scrollHeight;
  }, [messages, sending, open]);

  async function sendMessage(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setError(`Please keep messages to ${MAX_MESSAGE_LENGTH} characters or fewer.`);
      return;
    }

    setError(null);
    const userMessage: ChatMessage = {
      id: createMessageId(),
      role: "user",
      content: trimmed,
    };

    const conversation = [...messages, userMessage];
    setMessages(conversation);
    setInput("");
    setSending(true);

    const history = conversation
      .filter((item) => item.id !== "welcome")
      .slice(-MAX_HISTORY_ITEMS)
      .map((item) => ({ role: item.role, content: item.content }));

    try {
      const res = await fetchWithJwt(
        `${API_URL}/api/chatbot`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            message: trimmed,
            history,
            context: {
              route: pathname || "/",
            },
          }),
        },
        { silentAuth: true },
      );

      const json = (await res.json().catch(() => null)) as
        | {
            success?: boolean;
            reply?: unknown;
            suggestedLinks?: unknown;
            message?: unknown;
          }
        | null;

      if (!res.ok || !json?.success || typeof json.reply !== "string") {
        throw new Error(
          typeof json?.message === "string"
            ? json.message
            : `Chatbot request failed (${res.status})`,
        );
      }

      const links = Array.isArray(json.suggestedLinks)
        ? (json.suggestedLinks as unknown[]).filter(
            (item): item is SuggestedLink =>
              Boolean(
                item &&
                  typeof item === "object" &&
                  typeof (item as SuggestedLink).label === "string" &&
                  typeof (item as SuggestedLink).href === "string" &&
                  (item as SuggestedLink).href.startsWith("/"),
              ),
          )
        : [];

      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId(),
          role: "assistant",
          content: json.reply as string,
          links,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach the PulseBridge assistant. Please try again.",
      );
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(input);
    }
  }

  function handleClear() {
    setMessages(initialMessages());
    setInput("");
    setError(null);
    inputRef.current?.focus();
  }

  const showQuickPrompts = messages.length <= 1 && !sending;

  return (
    <div className="fixed bottom-5 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <section
          role="dialog"
          aria-label="PulseBridge blood donation assistant"
          className="flex h-[min(34rem,calc(100vh-7.5rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-rose-100 bg-white shadow-[0_24px_70px_-24px_rgba(15,23,42,0.45)] sm:w-[25rem]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-rose-100 bg-gradient-to-r from-rose-700 via-rose-600 to-rose-500 px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight">
                  PulseBridge Assistant
                </p>
                <p className="truncate text-[11px] font-medium uppercase tracking-[0.16em] text-rose-100">
                  Blood donation guide
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear chat"
                title="Clear chat"
                className="rounded-lg p-2 text-rose-50 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  toggleRef.current?.focus();
                }}
                aria-label="Close assistant"
                title="Close"
                className="rounded-lg p-2 text-rose-50 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div
            ref={listRef}
            className="flex-1 space-y-3 overflow-y-auto bg-[#fffafa] px-4 py-4"
            aria-live="polite"
          >
            {messages.map((message) => {
              const isUser = message.role === "user";
              return (
                <div
                  key={message.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      isUser
                        ? "rounded-br-sm bg-rose-600 text-white shadow-sm"
                        : "rounded-bl-sm border border-rose-100 bg-white text-slate-700 shadow-sm"
                    }`}
                  >
                    <p className="whitespace-pre-line break-words">
                      {message.content}
                    </p>
                    {message.links && message.links.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {message.links.map((link) => (
                          <Link
                            key={`${message.id}-${link.href}`}
                            href={link.href}
                            className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                          >
                            {link.label}
                            <ArrowUpRight
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-rose-100 bg-white px-3.5 py-2.5 text-sm text-slate-500 shadow-sm">
                  <Loader2
                    className="h-4 w-4 animate-spin text-rose-600"
                    aria-hidden="true"
                  />
                  Checking PulseBridge guidance...
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
              >
                {error}
              </div>
            )}
          </div>

          {showQuickPrompts && (
            <div className="border-t border-rose-100 bg-white px-3.5 py-2.5">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    disabled={sending}
                    className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="border-t border-rose-100 bg-white p-3"
          >
            <div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-white p-1.5 focus-within:border-rose-400 focus-within:ring-2 focus-within:ring-rose-100">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                maxLength={MAX_MESSAGE_LENGTH}
                placeholder="Ask about eligibility, blood types, or PulseBridge..."
                aria-label="Message PulseBridge Assistant"
                className="max-h-24 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={sending || input.trim().length === 0}
                aria-label="Send message"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-600 text-white transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <p className="mt-1.5 px-1 text-[10px] leading-snug text-slate-400">
              General guidance only. Final medical clearance is decided by
              hospital/blood-bank staff.
            </p>
          </form>
        </section>
      )}

      <button
        ref={toggleRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={
          open ? "Close blood donation assistant" : "Open blood donation assistant"
        }
        className="group inline-flex items-center gap-2 rounded-full bg-rose-600 px-4 py-3 text-sm font-bold text-white shadow-[0_16px_36px_-14px_rgba(225,29,72,0.8)] transition-all hover:-translate-y-0.5 hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
      >
        {open ? (
          <X className="h-4 w-4" aria-hidden="true" />
        ) : (
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
        )}
        <span>{open ? "Close" : "Ask PulseBridge"}</span>
      </button>
    </div>
  );
}
