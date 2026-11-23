"use client";

import type { ReactNode } from "react";
import { useAssistant } from "@/stores/assistant";
import { askAssistant } from "./useChat";

/** Opens the assistant and (optionally) sends a prompt. Usable from server components. */
export function AskButton({ prompt, children, className }: { prompt?: string; children: ReactNode; className?: string }) {
  const setOpen = useAssistant((s) => s.setOpen);
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        setOpen(true);
        if (prompt) askAssistant(prompt);
      }}
    >
      {children}
    </button>
  );
}
