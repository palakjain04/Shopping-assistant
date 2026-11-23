"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getProduct } from "@/lib/catalog";

interface WishlistState {
  ids: string[];
  /** Returns false for unknown ids so the assistant never confirms a phantom save. */
  add: (id: string) => boolean;
  remove: (id: string) => void;
  toggle: (id: string) => void;
  has: (id: string) => boolean;
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      add: (id) => {
        if (!getProduct(id)) return false;
        if (!get().ids.includes(id)) set((s) => ({ ids: [id, ...s.ids] }));
        return true;
      },
      remove: (id) => set((s) => ({ ids: s.ids.filter((x) => x !== id) })),
      toggle: (id) => (get().ids.includes(id) ? get().remove(id) : get().add(id)),
      has: (id) => get().ids.includes(id),
    }),
    { name: "re-demo-wishlist", storage: createJSONStorage(() => localStorage), skipHydration: true },
  ),
);
