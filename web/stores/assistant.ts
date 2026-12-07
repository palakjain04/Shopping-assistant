"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Block, Prefs } from "@/lib/assistant/protocol";

export interface UiMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  blocks: Block[];
  status: "streaming" | "done" | "error";
  /** when the message was sent (ms); used for the "Earlier conversation" divider */
  ts?: number;
}

/**
 * Memory layer: the chat, preferences and recent products are saved in this browser
 * (localStorage, never on a server) for MEMORY_DAYS, and the last MAX_SAVED messages are kept.
 */
export const MEMORY_DAYS = 30;
const MAX_SAVED = 60;

interface AssistantState {
  open: boolean;
  greeted: boolean;
  sessionId: string;
  messages: UiMessage[];
  prefs: Prefs;
  lastProductIds: string[];
  lastQuestion?: string;
  lastSearch?: Record<string, unknown>;
  accessCode: string;
  /** last time anything was saved (ms) */
  savedAt: number;
  setOpen: (open: boolean) => void;
  markGreeted: () => void;
  push: (m: UiMessage) => void;
  patch: (id: string, fn: (m: UiMessage) => UiMessage) => void;
  setPrefs: (p: Prefs) => void;
  setContext: (ids: string[], lastQuestion?: string, lastSearch?: Record<string, unknown>) => void;
  setAccessCode: (c: string) => void;
  clear: () => void;
  /** forget everything older than MEMORY_DAYS */
  expireOld: () => void;
}

const newSession = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s-${Date.now()}-${Math.random()}`;

export const useAssistant = create<AssistantState>()(
  persist(
    (set, get) => ({
      open: false,
      greeted: false,
      sessionId: newSession(),
      messages: [],
      prefs: {},
      lastProductIds: [],
      lastQuestion: undefined,
      accessCode: "",
      savedAt: 0,
      setOpen: (open) => set({ open }),
      markGreeted: () => set({ greeted: true }),
      push: (m) => set((s) => ({ messages: [...s.messages, { ...m, ts: m.ts ?? Date.now() }], savedAt: Date.now() })),
      patch: (id, fn) => set((s) => ({ messages: s.messages.map((m) => (m.id === id ? fn(m) : m)) })),
      setPrefs: (prefs) => set({ prefs, savedAt: Date.now() }),
      setContext: (lastProductIds, lastQuestion, lastSearch) => set({ lastProductIds, lastQuestion, lastSearch }),
      setAccessCode: (accessCode) => set({ accessCode }),
      clear: () => set({ messages: [], lastProductIds: [], lastQuestion: undefined, lastSearch: undefined, prefs: {}, sessionId: newSession(), savedAt: 0 }),
      expireOld: () => {
        const { savedAt, clear } = get();
        if (savedAt && Date.now() - savedAt > MEMORY_DAYS * 86_400_000) clear();
      },
    }),
    {
      name: "re-demo-assistant",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => state?.expireOld(),
      skipHydration: true,
      partialize: (s) => ({
        greeted: s.greeted,
        sessionId: s.sessionId,
        messages: s.messages.filter((m) => m.status !== "streaming").slice(-MAX_SAVED),
        savedAt: s.savedAt,
        prefs: s.prefs,
        lastProductIds: s.lastProductIds,
        lastQuestion: s.lastQuestion,
        lastSearch: s.lastSearch,
        accessCode: s.accessCode,
      }),
    },
  ),
);
