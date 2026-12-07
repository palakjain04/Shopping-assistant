/**
 * Turns one agent turn (its text + the tool calls it made) into chat events.
 * Product facts on the cards ALWAYS come from our catalog, looked up by the ids
 * the tools returned, never from the model's text.
 */
import { getProduct, offers as allOffers, sizeGuides } from "../../catalog";
import { formatINRShort } from "../../format";
import type { Product } from "../../types";
import { carousel, cardData, chips as chipsBlock, comparison } from "../blocks";
import type { Block } from "../protocol";

export interface ToolTrace {
  name: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
}

export interface Translated {
  text: string;
  blocks: Block[];
  lastProductIds: string[];
  warnings: string[];
}

const DEFAULT_CHIPS = ["Show helmets", "Gear for my bike", "Gift ideas"];

/** Splits the trailing "CHIPS: a | b | c" line off the agent text. */
export function splitChips(text: string): { text: string; chips: string[] } {
  const lines = text.trim().split(/\r?\n/);
  const idx = lines.findIndex((l) => /^\s*chips\s*:/i.test(l));
  if (idx === -1) return { text: text.trim(), chips: [] };
  const chips = lines[idx]
    .replace(/^\s*chips\s*:/i, "")
    .split("|")
    .map((c) => c.trim().replace(/^["'`]|["'`]$/g, ""))
    .filter((c) => c.length > 0 && c.length <= 60)
    .slice(0, 4);
  const rest = [...lines.slice(0, idx), ...lines.slice(idx + 1)].join("\n").trim();
  return { text: rest, chips };
}

const idsOf = (list: unknown): string[] =>
  Array.isArray(list) ? list.map((p) => (p && typeof p === "object" ? String((p as { id?: unknown }).id ?? "") : "")).filter(Boolean) : [];

function lookup(ids: string[], warnings: string[]): Product[] {
  const out: Product[] = [];
  for (const id of ids) {
    const p = getProduct(id);
    if (p) out.push(p);
    else warnings.push(`tool returned unknown product id ${id}`);
  }
  return out;
}

function searchTitle(input: Record<string, unknown>): string {
  const parts: string[] = [];
  if (typeof input.color === "string") parts.push(input.color);
  if (input.gender === "women") parts.push("Women's");
  if (input.gender === "men") parts.push("Men's");
  if (input.waterproof === true) parts.push("Waterproof");
  else if (typeof input.season === "string") parts.push(String(input.season).replace(/^./, (c) => c.toUpperCase()));
  parts.push(typeof input.category === "string" ? input.category.toLowerCase() : input.gift ? "gift ideas" : "picks for you");
  const t = parts.join(" ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** allowedAmounts: numbers the shopper said themselves (budgets), which the agent may repeat. */
export function translateTurn(agentText: string, tools: ToolTrace[], allowedAmounts: number[] = []): Translated {
  const warnings: string[] = [];
  const blocks: Block[] = [];
  let lastProductIds: string[] = [];
  const shownPrices = new Set<number>();
  const note = (list: Product[]) => list.forEach((p) => (shownPrices.add(p.price), shownPrices.add(p.mrp)));

  for (const t of tools) {
    const out = t.output;
    if (typeof out.error === "string") {
      warnings.push(`${t.name} returned error: ${out.error}`);
      continue;
    }
    if (t.name === "search_products" || t.name === "search_catalog" || Array.isArray(out.results)) {
      const list = lookup(idsOf(out.results), warnings);
      if (list.length) {
        blocks.push(carousel(searchTitle(t.input), list));
        lastProductIds = list.map((p) => p.id);
        note(list);
      }
      continue;
    }
    const mode = String(out.mode ?? t.input.mode ?? "");
    if (t.name === "get_product" || mode) {
      if (mode === "compare") {
        const list = lookup(idsOf(out.products), warnings);
        if (list.length >= 2) {
          blocks.push(comparison(list));
          lastProductIds = list.map((p) => p.id);
          note(list);
        }
      } else if (mode === "complete_the_kit") {
        const base = getProduct(String((out.base as { id?: string } | null)?.id ?? ""));
        const list = lookup(idsOf(out.products), warnings);
        if (list.length) {
          blocks.push({
            type: "bundle",
            title: base ? `Goes with the ${base.name}` : "Goes well together",
            items: list.map((p) => ({ slot: p.category.replace("Riding ", ""), product: cardData(p) })),
            total: list.reduce((n, p) => n + p.price, 0),
            mrpTotal: list.reduce((n, p) => n + p.mrp, 0),
          });
          lastProductIds = list.map((p) => p.id);
          note(list);
          shownPrices.add(list.reduce((n, p) => n + p.price, 0));
        }
      } else if (mode === "bundle") {
        type KitItem = { slot?: string; product?: { id?: string }; size?: string | null; options?: { id?: string }[] };
        const b = (out.bundle ?? {}) as { title?: string; items?: KitItem[]; total?: number };
        const sections = (b.items ?? [])
          .map((i) => {
            const pick = getProduct(String(i.product?.id ?? ""));
            if (!pick) warnings.push("kit contained an unknown product");
            const others = lookup(idsOf(i.options), warnings).filter((p) => p.id !== pick?.id);
            return { slot: String(i.slot ?? ""), size: i.size ?? undefined, products: pick ? [pick, ...others].slice(0, 5) : [] };
          })
          .filter((s) => s.products.length);
        if (sections.length) {
          const total = sections.reduce((n, s) => n + s.products[0].price, 0);
          if (b.total != null && b.total !== total) warnings.push(`kit total from tool ${b.total} != catalog ${total}; using catalog`);
          blocks.push({
            type: "kit",
            title: b.title ?? "Your kit",
            sections: sections.map((s) => ({ slot: s.slot, size: s.size, products: s.products.map(cardData) })),
            total,
            mrpTotal: sections.reduce((n, s) => n + s.products[0].mrp, 0),
          });
          lastProductIds = sections.map((s) => s.products[0].id);
          note(sections.flatMap((s) => s.products));
          shownPrices.add(total);
        }
      } else if (mode === "size_guide") {
        const key = typeof out.key === "string" ? out.key : null;
        if (key && sizeGuides[key]) {
          const prod = getProduct(String((out.product as { id?: string } | null)?.id ?? ""));
          blocks.push({ type: "size_guide", key, guide: sizeGuides[key], productName: prod?.name });
        }
      } else {
        const list = lookup(idsOf(out.products), warnings);
        if (list.length) {
          blocks.push(carousel(list.length === 1 ? list[0].name : "Products", list));
          lastProductIds = list.map((p) => p.id);
          note(list);
        }
      }
      continue;
    }
    if (t.name === "store_info" || out.type === "offers" || out.type === "delivery") {
      if (out.type === "offers") {
        blocks.push({ type: "offer_card", offers: allOffers });
        allOffers.forEach((o) => (shownPrices.add(o.value), shownPrices.add(o.minOrder)));
      } else {
        const r = out.result as { city?: string; state?: string; deliverable?: boolean; days?: number | null; cod?: boolean } | null;
        blocks.push({ type: "delivery_result", pincode: String(out.pincode ?? t.input.pincode ?? ""), found: !!r, deliverable: !!r?.deliverable, city: r?.city, state: r?.state, days: r?.days ?? null, cod: r?.cod });
      }
    }
  }

  const { text, chips } = splitChips(agentText);
  // Price guard: every ₹ amount in the text must be a price we are showing (or a difference / total of them).
  const amounts = [...text.matchAll(/(?:₹|rs\.?\s*|inr\s*)\s*([\d,]+(?:\.\d+)?)/gi)].map((m) => Math.round(Number(m[1].replace(/,/g, ""))));
  const shown = [...shownPrices];
  const okAmount = (v: number) => shownPrices.has(v) || allowedAmounts.includes(v) || shown.some((a) => shown.some((b) => Math.abs(a - b) === v));
  const bad = amounts.filter((v) => !okAmount(v) && !lastProductIds.some((id) => getProduct(id)?.price === v));
  if (bad.length && shown.length) {
    warnings.push(`text mentions ${bad.map(formatINRShort).join(", ")} which is not a shown price`);
    blocks.push({ type: "notice", tone: "info", text: "Prices on the cards come straight from the catalog; please go by those." });
  }
  blocks.push(chipsBlock(chips.length >= 2 ? chips : chips.length ? [...chips, ...DEFAULT_CHIPS].slice(0, 3) : DEFAULT_CHIPS));
  return { text, blocks, lastProductIds, warnings };
}
