"use client";

import { useEffect } from "react";
import { useCart } from "@/stores/cart";
import { useWishlist } from "@/stores/wishlist";
import { useAssistant } from "@/stores/assistant";

/** Rehydrates persisted stores after mount so server and first client render match. */
export function StoreHydrator() {
  useEffect(() => {
    void useCart.persist.rehydrate();
    void useWishlist.persist.rehydrate();
    void useAssistant.persist.rehydrate();
  }, []);
  return null;
}
