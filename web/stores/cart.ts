"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getProduct, offers } from "@/lib/catalog";
import type { Offer } from "@/lib/types";

export interface CartLine {
  id: string;
  size: string;
  color: string;
  qty: number;
}

export type CartResult =
  | { ok: true; line: CartLine; name: string; price: number; image: string }
  | { ok: false; reason: "unknown_product" | "invalid_size" | "invalid_color" | "out_of_stock" | "limit"; inStockSizes?: string[] };

const MAX_QTY = 5;

interface CartState {
  lines: CartLine[];
  coupon: string | null;
  /** Validates against the catalog; the assistant only confirms when this returns ok. */
  add: (id: string, size: string, color: string, qty?: number) => CartResult;
  setQty: (id: string, size: string, color: string, qty: number) => void;
  remove: (id: string, size: string, color: string) => void;
  clear: () => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
}

const same = (l: CartLine, id: string, size: string, color: string) => l.id === id && l.size === size && l.color === color;

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      coupon: null,
      add: (id, size, color, qty = 1) => {
        const p = getProduct(id);
        if (!p) return { ok: false, reason: "unknown_product" };
        const inStockSizes = p.sizes.filter((s) => (p.sizeStock[s] ?? 0) > 0);
        if (!p.sizes.includes(size)) return { ok: false, reason: "invalid_size", inStockSizes };
        if (!p.colors.includes(color)) return { ok: false, reason: "invalid_color" };
        const existing = get().lines.find((l) => same(l, id, size, color));
        const newQty = (existing?.qty ?? 0) + qty;
        if ((p.sizeStock[size] ?? 0) < newQty) return { ok: false, reason: "out_of_stock", inStockSizes };
        if (newQty > MAX_QTY) return { ok: false, reason: "limit" };
        const line = { id, size, color, qty: newQty };
        set((s) => ({
          lines: existing ? s.lines.map((l) => (same(l, id, size, color) ? line : l)) : [...s.lines, line],
        }));
        return { ok: true, line, name: p.name, price: p.price, image: p.images[0] };
      },
      setQty: (id, size, color, qty) => {
        const p = getProduct(id);
        const cap = Math.min(MAX_QTY, p?.sizeStock[size] ?? 0);
        const q = Math.max(1, Math.min(cap, qty));
        set((s) => ({ lines: s.lines.map((l) => (same(l, id, size, color) ? { ...l, qty: q } : l)) }));
      },
      remove: (id, size, color) => set((s) => ({ lines: s.lines.filter((l) => !same(l, id, size, color)) })),
      clear: () => set({ lines: [], coupon: null }),
      applyCoupon: (code) => {
        const o = offers.find((x) => x.code.toLowerCase() === code.trim().toLowerCase());
        if (!o) return { ok: false, message: "That code isn't valid in this demo." };
        const t = cartTotals(get().lines, o.code);
        if (!t.offer) return { ok: false, message: `Add items worth ${o.minOrder - t.subtotal > 0 ? "₹" + (o.minOrder - t.subtotal).toLocaleString("en-IN") : "more"} to use ${o.code}.` };
        set({ coupon: o.code });
        return { ok: true, message: `${o.code} applied.` };
      },
      removeCoupon: () => set({ coupon: null }),
    }),
    { name: "re-demo-cart", storage: createJSONStorage(() => localStorage), skipHydration: true },
  ),
);

export function offerDiscount(o: Offer, eligibleSubtotal: number): number {
  return o.type === "flat" ? o.value : Math.round((eligibleSubtotal * o.value) / 100);
}

export function cartTotals(lines: CartLine[], coupon: string | null) {
  let subtotal = 0;
  let mrpTotal = 0;
  let waterproofSubtotal = 0;
  let count = 0;
  for (const l of lines) {
    const p = getProduct(l.id);
    if (!p) continue;
    subtotal += p.price * l.qty;
    mrpTotal += p.mrp * l.qty;
    if (p.waterproof) waterproofSubtotal += p.price * l.qty;
    count += l.qty;
  }
  let offer: Offer | null = null;
  let discount = 0;
  const o = coupon ? offers.find((x) => x.code === coupon) : undefined;
  if (o) {
    const eligible = o.appliesTo === "tag:waterproof" ? waterproofSubtotal : subtotal;
    if (eligible >= o.minOrder) {
      offer = o;
      discount = Math.min(offerDiscount(o, eligible), subtotal);
    }
  }
  const delivery = subtotal === 0 || subtotal >= 1999 ? 0 : 99;
  return { count, subtotal, mrpTotal, savings: mrpTotal - subtotal, offer, discount, delivery, total: subtotal - discount + delivery };
}
