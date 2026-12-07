"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { Search, TrendingUp } from "lucide-react";
import { POPULAR_SEARCHES, suggest } from "@/lib/suggest";
import { cn } from "@/lib/utils";

/**
 * Typing suggestions shared by the chat box and the site search.
 * Empty input -> popular searches; typing -> matching suggestions.
 * Keyboard: Up/Down to move, Enter to pick, Escape to close.
 */
export function useSuggestions(text: string, onPick: (s: string) => void) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [lastText, setLastText] = useState(text);
  if (lastText !== text) {
    // new text: reset the highlighted row (adjusting state during render, per React docs)
    setLastText(text);
    setActive(-1);
  }
  const items = useMemo(() => (text.trim() ? suggest(text, 6) : POPULAR_SEARCHES.slice(0, 6)), [text]);
  const visible = open && items.length > 0;

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!visible) {
      if (e.key === "ArrowDown") setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      setOpen(false);
      onPick(items[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return {
    items,
    active,
    visible,
    popular: !text.trim(),
    open: () => setOpen(true),
    close: () => setOpen(false),
    onKeyDown,
    pick: (s: string) => {
      setOpen(false);
      onPick(s);
    },
  };
}

export function SuggestList({
  id,
  s,
  tone = "light",
  className,
  popularAs = "list",
}: {
  id: string;
  s: ReturnType<typeof useSuggestions>;
  tone?: "light" | "dark";
  className?: string;
  /** "chips": popular searches as one compact scrollable row (used in the chat panel) */
  popularAs?: "list" | "chips";
}) {
  if (!s.visible) return null;
  if (s.popular && popularAs === "chips") {
    return (
      <div className="mb-2" aria-label="Popular searches">
        <p className="t-eyebrow mb-1.5 flex items-center gap-1.5 px-1 text-[10px] text-mute">
          <TrendingUp className="size-3.5" /> Popular searches
        </p>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {s.items.map((item) => (
            <button
              key={item}
              type="button"
              // keep focus in the input on mouse; click also works from the keyboard
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => s.pick(item)}
              className="chip shrink-0 whitespace-nowrap"
            >
              {item}
            </button>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className={cn("overflow-hidden border shadow-lg", tone === "dark" ? "border-white/15 bg-panel text-white" : "border-line bg-white text-ink", className)}>
      <p className={cn("t-eyebrow px-4 pt-3 pb-1 text-[10px]", tone === "dark" ? "text-white/55" : "text-mute")}>
        {s.popular ? "Popular searches" : "Suggestions"}
      </p>
      <ul id={id} role="listbox" aria-label={s.popular ? "Popular searches" : "Suggestions"} className="pb-2">
        {s.items.map((item, i) => (
          <li
            key={item}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === s.active}
            // mousedown (not click) so the input doesn't lose focus first
            onMouseDown={(e) => {
              e.preventDefault();
              s.pick(item);
            }}
            className={cn(
              "flex cursor-pointer items-center gap-3 px-4 py-2 text-[15px]",
              i === s.active ? (tone === "dark" ? "bg-white/10" : "bg-mist") : tone === "dark" ? "hover:bg-white/5" : "hover:bg-mist",
            )}
          >
            {s.popular ? <TrendingUp className="size-4 shrink-0 opacity-60" /> : <Search className="size-4 shrink-0 opacity-60" />}
            <span className="truncate">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
