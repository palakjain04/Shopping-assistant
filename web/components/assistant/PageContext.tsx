"use client";

import { useEffect } from "react";
import { usePage } from "@/stores/page";

/** Drop on a page to tell the assistant what is on screen. Clears on unmount. */
export function PageContext({ productId, category }: { productId?: string; category?: string }) {
  const set = usePage((s) => s.set);
  useEffect(() => {
    set({ productId, category });
    return () => set({});
  }, [productId, category, set]);
  return null;
}
