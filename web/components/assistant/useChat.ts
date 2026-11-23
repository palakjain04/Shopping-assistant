"use client";

import { getProduct } from "@/lib/catalog";
import { formatINRShort } from "@/lib/format";
import type { Block, ChatEvent, ChatRequest, ClientAction } from "@/lib/assistant/protocol";
import { useAssistant, type UiMessage } from "@/stores/assistant";
import { useCart } from "@/stores/cart";
import { useWishlist } from "@/stores/wishlist";
import { usePage } from "@/stores/page";

let busy = false;
const uid = () => Math.random().toString(36).slice(2, 10);

export function isBusy() {
  return busy;
}

/** Runs a client tool and returns the block that reports what REALLY happened. */
function execute(a: ClientAction): Block {
  if (a.kind === "add_to_cart") {
    const r = useCart.getState().add(a.id, a.size, a.color, a.qty);
    if (r.ok) return { type: "cart_confirmation", id: a.id, name: r.name, size: a.size, color: a.color, qty: r.line.qty, price: r.price, image: r.image };
    const p = getProduct(a.id);
    const reason =
      r.reason === "out_of_stock" ? `${a.size} doesn't have enough stock.${r.inStockSizes?.length ? ` In stock: ${r.inStockSizes.join(", ")}.` : ""}`
      : r.reason === "limit" ? "This demo allows up to 5 of one item."
      : r.reason === "invalid_size" ? `That size isn't available.${r.inStockSizes?.length ? ` Try ${r.inStockSizes.join(", ")}.` : ""}`
      : "That item couldn't be added.";
    return { type: "notice", tone: "warn", text: `Not added${p ? ` (${p.name})` : ""}: ${reason}` };
  }
  const ok = useWishlist.getState().add(a.id);
  const p = getProduct(a.id);
  return ok && p ? { type: "notice", tone: "info", text: `Saved the ${p.name} (${formatINRShort(p.price)}) to your wishlist.` } : { type: "notice", tone: "warn", text: "That item couldn't be saved." };
}

export async function askAssistant(text: string) {
  const msg = text.trim();
  if (!msg || busy) return;
  busy = true;
  const s = useAssistant.getState();
  s.setOpen(true);
  const history = s.messages.filter((m) => m.status === "done" && (m.text || m.role === "user")).slice(-9);
  s.push({ id: uid(), role: "user", text: msg, blocks: [], status: "done" });
  const aid = uid();
  s.push({ id: aid, role: "assistant", text: "", blocks: [], status: "streaming" });
  const patch = (fn: (m: UiMessage) => UiMessage) => useAssistant.getState().patch(aid, fn);
  const addBlock = (b: Block) => patch((m) => ({ ...m, blocks: [...m.blocks, b] }));

  const cart = useCart.getState().lines;
  const page = usePage.getState();
  const req: ChatRequest = {
    sessionId: s.sessionId,
    accessCode: s.accessCode || undefined,
    messages: [...history.map((m) => ({ role: m.role, text: m.text.slice(0, 2000) })), { role: "user" as const, text: msg }],
    pageContext: { path: window.location.pathname, productId: page.productId, category: page.category },
    cartSummary: { count: cart.reduce((n, l) => n + l.qty, 0), items: cart.slice(0, 30).map((l) => ({ id: l.id, size: l.size, qty: l.qty })) },
    preferences: s.prefs,
    context: { lastProductIds: s.lastProductIds, lastQuestion: s.lastQuestion, lastSearch: s.lastSearch },
  };

  const fail = (message: string, code?: string) => {
    patch((m) => ({ ...m, status: "error" }));
    addBlock({ type: "error", message, retryText: code === "access" || code === "limit" ? undefined : msg });
    if (code === "access") useAssistant.getState().setAccessCode("");
  };

  try {
    const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req) });
    if (!res.body) throw new Error("no body");
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    let finished = false;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const raw = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!raw) continue;
        const e = JSON.parse(raw) as ChatEvent;
        switch (e.t) {
          case "text":
            patch((m) => ({ ...m, text: m.text + e.d }));
            break;
          case "block":
            addBlock(e.block);
            break;
          case "action":
            addBlock(execute(e.action));
            break;
          case "prefs":
            useAssistant.getState().setPrefs(e.prefs);
            break;
          case "context":
            useAssistant.getState().setContext(e.lastProductIds, e.lastQuestion, e.lastSearch);
            break;
          case "error":
            finished = true;
            fail(e.message, e.code);
            break;
          case "done":
            finished = true;
            patch((m) => ({ ...m, status: "done" }));
            if (process.env.NODE_ENV !== "production") console.info(`[assistant] ${e.source} ${e.ms}ms`, e.tools);
            break;
        }
      }
    }
    if (!finished) fail("The reply was cut off.");
  } catch {
    fail("I couldn't reach the gear guide just now.");
  } finally {
    busy = false;
  }
}
