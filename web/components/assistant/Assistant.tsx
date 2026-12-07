"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, Mic, Minus, Plus, Sparkles, X } from "lucide-react";
import { profiles } from "@/lib/catalog";
import { ASSISTANT_NAME, DISCLAIMER, GREETING_BUBBLE, NOTICE, STARTER_CHIPS, WELCOME_TEXT } from "@/lib/assistant/prompts";
import { cn } from "@/lib/utils";
import { useAssistant, type UiMessage } from "@/stores/assistant";
import { useHydrated } from "@/components/useHydrated";
import { BlockView, Chips } from "./blocks";
import { ART } from "@/lib/art";
import { askAssistant } from "./useChat";
import { SuggestList, useSuggestions } from "@/components/SuggestList";

export function Assistant() {
  const open = useAssistant((s) => s.open);
  const setOpen = useAssistant((s) => s.setOpen);
  const greeted = useAssistant((s) => s.greeted);
  const markGreeted = useAssistant((s) => s.markGreeted);
  const hydrated = useHydrated(useAssistant);
  const [bubble, setBubble] = useState(false);

  useEffect(() => {
    if (!hydrated || greeted || open) return;
    const t = setTimeout(() => setBubble(true), 2500);
    return () => clearTimeout(t);
  }, [hydrated, greeted, open]);

  useEffect(() => {
    if (open) markGreeted();
  }, [open, markGreeted]);

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.div
            key="launcher"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 md:right-8 md:bottom-8"
          >
            <AnimatePresence>
              {bubble && !greeted && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="relative max-w-[260px] bg-white px-4 py-3 pr-9 text-[14px] shadow-xl ring-1 ring-black/10"
                  role="status"
                >
                  {GREETING_BUBBLE}
                  <button type="button" aria-label="Dismiss" onClick={() => (setBubble(false), markGreeted())} className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full hover:bg-mist">
                    <X className="size-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={`Open ${ASSISTANT_NAME} shopping assistant`}
              className="flex h-14 items-center gap-2 rounded-full bg-ink pr-6 pl-5 text-white shadow-2xl ring-2 ring-white/20 transition hover:bg-panel"
            >
              <Sparkles className="size-5 text-re-red" />
              <span className="text-[15px] font-semibold">{ASSISTANT_NAME}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>{open && <Panel onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  );
}

function Panel({ onClose }: { onClose: () => void }) {
  const messages = useAssistant((s) => s.messages);
  const clear = useAssistant((s) => s.clear);
  const accessCode = useAssistant((s) => s.accessCode);
  const setAccessCode = useAssistant((s) => s.setAccessCode);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  const streaming = messages.some((m) => m.status === "streaming");
  const [openedAt] = useState(() => Date.now()); // when the panel opened; used to label earlier visits
  const needsCode = !accessCode && messages.at(-1)?.blocks.some((b) => b.type === "error" && /access code/i.test(b.message));

  const scrollToEnd = useCallback((smooth = true) => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
    scrollToEnd(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("dialog[open]") && onClose();
    window.addEventListener("keydown", onKey);
    const isPhone = window.matchMedia("(max-width: 767px)").matches;
    if (isPhone) document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, scrollToEnd]);

  // follow the stream while the user is at the bottom
  useEffect(() => {
    if (atBottom) scrollToEnd();
  }, [messages, atBottom, scrollToEnd]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
  };

  return (
    <>
      <motion.div
        key="backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 hidden bg-black/50 md:block"
        onClick={onClose}
        aria-hidden
      />
      <motion.aside
        key="panel"
        role="dialog"
        aria-modal="true"
        aria-label={`${ASSISTANT_NAME} shopping assistant`}
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 380, damping: 40 }}
        className="fixed inset-0 z-50 flex flex-col bg-white md:inset-y-0 md:right-0 md:left-auto md:w-[min(720px,100vw)] md:shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 px-5 pt-5 md:px-10 md:pt-8">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/re-logo.avif" alt="Royal Enfield" width={1288} height={182} className="h-[18px] w-auto md:h-5" />
            <span aria-hidden className="h-7 w-px bg-line" />
            <h2 className="flex items-start text-[24px] font-bold tracking-tight md:text-[28px]">
              {ASSISTANT_NAME}
              <Sparkles className="ml-1 size-5 text-re-red" />
              <span className="t-eyebrow ml-1.5 -translate-y-1 text-[9px] text-mute">Demo</span>
            </h2>
          </div>
          <div className="flex items-center gap-5 pt-1.5">
            {messages.length > 0 && (
              <button type="button" onClick={clear} disabled={streaming} className="text-[15px] underline underline-offset-2 disabled:opacity-40">Clear chat</button>
            )}
            <button type="button" onClick={onClose} aria-label="Minimise assistant" className="grid size-10 place-items-center rounded-full hover:bg-mist">
              <Minus className="size-6" />
            </button>
          </div>
        </header>
        <p className="px-5 pt-2 text-[13px] text-mute md:px-10">{NOTICE}</p>

        <div ref={scrollRef} onScroll={onScroll} className="relative flex-1 overflow-y-auto px-5 pt-5 pb-6 md:px-10" aria-live="polite" aria-busy={streaming}>
          <Welcome compact={messages.length > 0} />
          <ol className="mt-6 flex flex-col gap-6">
            {messages.map((m, i) => (
              <Fragment key={m.id}>
                {startsNewVisit(messages, i, openedAt) && <VisitDivider ts={m.ts!} now={openedAt} />}
                <Message m={m} last={i === messages.length - 1} />
              </Fragment>
            ))}
          </ol>
        </div>

        <AnimatePresence>
          {!atBottom && (
            <motion.button
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              type="button"
              aria-label="Scroll to latest message"
              onClick={() => scrollToEnd()}
              className="absolute bottom-36 left-1/2 grid size-11 -translate-x-1/2 place-items-center rounded-full bg-white shadow-lg ring-1 ring-black/10"
            >
              <ArrowDown className="size-5" />
            </motion.button>
          )}
        </AnimatePresence>

        <div className="border-t border-line px-5 pt-4 pb-4 md:px-10 md:pb-6">
          {needsCode ? (
            <AccessCode value={accessCode} onSave={(v) => setAccessCode(v)} />
          ) : (
            <Composer inputRef={inputRef} disabled={streaming} />
          )}
          <p className="mt-2.5 px-2 text-[12px] leading-snug text-mute">{DISCLAIMER}</p>
        </div>
      </motion.aside>
    </>
  );
}

/** A gap of 2+ hours (or a first message from an earlier visit) starts a new visit in the history. */
const VISIT_GAP_MS = 2 * 3600_000;
function startsNewVisit(messages: UiMessage[], i: number, now: number): boolean {
  const ts = messages[i].ts;
  if (!ts) return false;
  const prev = i > 0 ? messages[i - 1].ts : undefined;
  return prev ? ts - prev > VISIT_GAP_MS : now - ts > VISIT_GAP_MS;
}

function VisitDivider({ ts, now }: { ts: number; now: number }) {
  const when = new Date(ts).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const earlier = now - ts > VISIT_GAP_MS;
  return (
    <li aria-hidden className="flex items-center gap-3 text-[12px] text-mute">
      <span className="h-px flex-1 bg-line" />
      {earlier ? `Earlier conversation · ${when}` : `Today · ${when}`}
      <span className="h-px flex-1 bg-line" />
    </li>
  );
}

function Welcome({ compact }: { compact: boolean }) {
  if (compact) return null;
  return (
    <div>
      <div className="on-dark relative isolate overflow-hidden bg-bar px-6 py-7 text-white">
        <Image src={ART.assistant} alt="" fill unoptimized className="-z-10 object-cover opacity-45" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/re-logo-white.webp" alt="Royal Enfield" width={238} height={45} className="h-6 w-auto" />
        <p className="font-serif mt-4 text-[28px] leading-tight md:text-[32px]">Describe the ride.<br />We&apos;ll find the gear.</p>
        <p className="mt-2 text-[15px] text-white/85">Bike, route, weather, budget: say it like you would to a store expert.</p>
      </div>
      <p className="mt-6 text-[16px] leading-relaxed">{WELCOME_TEXT}</p>
      <div className="mt-5">
        <Chips intro="You can ask me things like:" chips={STARTER_CHIPS} />
      </div>
      <div className="mt-5">
        <Chips intro="Or try a sample customer profile:" chips={profiles.map((p) => `Shop as ${p.name.split(" ")[0]}`)} />
      </div>
    </div>
  );
}

function Message({ m, last }: { m: UiMessage; last: boolean }) {
  if (m.role === "user")
    return (
      <li className="flex justify-end">
        <p className="max-w-[85%] rounded-[22px] bg-cream px-5 py-3 text-[16px]">{m.text}</p>
      </li>
    );
  return (
    <li className="flex flex-col gap-4">
      {m.status === "streaming" && !m.text && !m.blocks.length ? (
        <TypingDots />
      ) : (
        m.text && <p className="text-[16px] leading-relaxed whitespace-pre-line">{m.text}</p>
      )}
      {m.blocks.map((b, i) => (
        <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          <BlockView block={b} last={last} />
        </motion.div>
      ))}
    </li>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1.5 py-2" role="status" aria-label="Gear guide is typing">
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="size-2 rounded-full bg-mute" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }} />
      ))}
    </div>
  );
}

type SpeechRec = { lang: string; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

function Composer({ inputRef, disabled }: { inputRef: React.RefObject<HTMLInputElement | null>; disabled: boolean }) {
  const [text, setText] = useState("");
  const [showIdeas, setShowIdeas] = useState(false);
  const [listening, setListening] = useState(false);
  // The panel only renders client-side (after a click), so reading window here is safe.
  const [voice] = useState<(() => SpeechRec) | null>(() => {
    if (typeof window === "undefined") return null;
    const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    return C ? () => new C() : null;
  });
  const recRef = useRef<SpeechRec | null>(null);

  const send = (t = text) => {
    if (!t.trim() || disabled) return;
    void askAssistant(t);
    setText("");
    setShowIdeas(false);
  };
  const sugg = useSuggestions(text, (s) => send(s));

  const toggleVoice = () => {
    if (!voice) return;
    if (listening) return recRef.current?.stop();
    const rec = voice();
    rec.lang = "en-IN";
    rec.interimResults = false;
    rec.onresult = (e) => {
      const said = e.results[0]?.[0]?.transcript ?? "";
      setText(said);
      if (said) send(said);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div>
      {!showIdeas && (
        <SuggestList id="assistant-suggestions" s={sugg} popularAs="chips" className="mb-2 rounded-2xl" />
      )}
      {showIdeas && (
        <div className="mb-3 flex flex-wrap gap-2">
          {STARTER_CHIPS.map((c) => (
            <button key={c} type="button" className="chip" onClick={() => send(c)}>{c}</button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex h-14 items-center gap-1 rounded-full border border-[#b9b9b9] pr-1.5 pl-2 transition focus-within:border-re-red focus-within:ring-1 focus-within:ring-re-red"
      >
        <button type="button" aria-label={showIdeas ? "Hide suggestions" : "Show suggestions"} aria-expanded={showIdeas} onClick={() => setShowIdeas((v) => !v)} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-mist">
          <Plus className={cn("size-5 transition-transform", showIdeas && "rotate-45")} />
        </button>
        <label htmlFor="assistant-input" className="sr-only">Message the gear guide</label>
        <input
          id="assistant-input"
          ref={inputRef}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            sugg.open();
          }}
          onFocus={sugg.open}
          onBlur={sugg.close}
          onKeyDown={sugg.onKeyDown}
          role="combobox"
          aria-expanded={sugg.visible}
          aria-controls="assistant-suggestions"
          aria-autocomplete="list"
          aria-activedescendant={sugg.active >= 0 ? `assistant-suggestions-${sugg.active}` : undefined}
          placeholder={listening ? "Listening..." : "I'm looking for..."}
          autoComplete="off"
          maxLength={500}
          className="h-full min-w-0 flex-1 bg-transparent px-1 text-[16px] outline-none placeholder:text-mute"
        />
        {voice && (
          <button type="button" onClick={toggleVoice} aria-pressed={listening} aria-label={listening ? "Stop voice input" : "Speak your question"} className={cn("grid size-10 shrink-0 place-items-center rounded-full hover:bg-mist", listening && "bg-re-red text-white hover:bg-re-red")}>
            <Mic className="size-5" />
          </button>
        )}
        <button type="submit" aria-label="Send" disabled={!text.trim() || disabled} className="grid size-11 shrink-0 place-items-center rounded-full bg-re-red text-white transition disabled:bg-[#d4d4d4]">
          <ArrowRight className="size-5" />
        </button>
      </form>
    </div>
  );
}

function AccessCode({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  return (
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); onSave(v.trim()); }}>
      <label htmlFor="access-code" className="sr-only">Demo access code</label>
      <input id="access-code" value={v} onChange={(e) => setV(e.target.value)} placeholder="Demo access code" className="field h-12 flex-1 rounded-full" />
      <button type="submit" className="btn-pill h-12 px-6">Save</button>
    </form>
  );
}
