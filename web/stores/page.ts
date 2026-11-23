"use client";

import { create } from "zustand";

/** What the shopper is looking at right now (sent to the assistant as pageContext). */
interface PageState {
  productId?: string;
  category?: string;
  set: (v: { productId?: string; category?: string }) => void;
}

export const usePage = create<PageState>()((set) => ({
  productId: undefined,
  category: undefined,
  set: (v) => set({ productId: v.productId, category: v.category }),
}));
