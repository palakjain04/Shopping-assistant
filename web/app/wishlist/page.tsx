"use client";

import Link from "next/link";
import { getProduct } from "@/lib/catalog";
import type { Product } from "@/lib/types";
import { useWishlist } from "@/stores/wishlist";
import { useHydrated } from "@/components/useHydrated";
import { ProductCard } from "@/components/shop/ProductCard";

export default function WishlistPage() {
  const hydrated = useHydrated(useWishlist);
  const ids = useWishlist((s) => s.ids);
  const items = ids.map(getProduct).filter((p): p is Product => !!p);
  return (
    <div className="mx-auto max-w-[1760px] px-4 pt-8 md:px-12">
      <title>Wishlist | RE Gear Store (demo)</title>
      <h1 className="t-page-title">Wishlist</h1>
      {!hydrated ? (
        <div className="skeleton mt-8 h-40" />
      ) : items.length ? (
        <>
          <p className="font-condensed mt-2 text-[17px] text-mute">{items.length} saved</p>
          <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 xl:grid-cols-4">
            {items.map((p) => <li key={p.id}><ProductCard p={p} /></li>)}
          </ul>
        </>
      ) : (
        <div className="mt-4">
          <p>Nothing saved yet. Tap the heart on any product to keep it here.</p>
          <Link href="/shop" className="btn-pill mt-6">Start shopping</Link>
        </div>
      )}
    </div>
  );
}
