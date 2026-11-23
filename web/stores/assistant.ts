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
}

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
  setOpen: (open: boolean) => void;
  markGreeted: () => void;
  push: (m: UiMessage) => void;
  patch: (id: string, fn: (m: UiMessage) => UiMessage) => void;
  setPrefs: (p: Prefs) => void;
  setContext: (ids: string[], lastQuestion?: string, lastSearch?: Record<string, unknown>) => void;
  setAccessCode: (c: string) => void;
  clear: () => void;
}

const newSession = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `s-${Date.now()}-${Math.random()}`;

export const useAssistant = create<AssistantState>()(
  persist(
    (set) => ({
      open: false,
      greeted: false,
      sessionId: newSession(),
      messages: [],
      prefs: {},
      lastProductIds: [],
      lastQuestion: undefined,
      accessCode: "",
      setOpen: (open) => set({ open }),
      markGreeted: () => set({ greeted: true }),
      push: (m) => set((s) => ({ messages: [...s.messages, m] })),
      patch: (id, fn) => set((s) => ({ messages: s.messages.map((m) => (m.id === id ? fn(m) : m)) })),
      setPrefs: (prefs) => set({ prefs }),
      setContext: (lastProductIds, lastQuestion, lastSearch) => set({ lastProductIds, lastQuestion, lastSearch }),
      setAccessCode: (accessCode) => set({ accessCode }),
      clear: () => set({ messages: [], lastProductIds: [], lastQuestion: undefined, lastSearch: undefined, prefs: {}, sessionId: newSession() }),
    }),
    {
      name: "re-demo-assistant",
      storage: createJSONStorage(() => sessionStorage),
      skipHydration: true,
      partialize: (s) => ({
        greeted: s.greeted,
        sessionId: s.sessionId,
        messages: s.messages.filter((m) => m.status !== "streaming"),
        prefs: s.prefs,
        lastProductIds: s.lastProductIds,
        lastQuestion: s.lastQuestion,
        lastSearch: s.lastSearch,
        accessCode: s.accessCode,
      }),
    },
  ),
);
