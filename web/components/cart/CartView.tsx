"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Heart, Minus, Plus, Trash2 } from "lucide-react";
import { getProduct, offers } from "@/lib/catalog";
import { formatINR } from "@/lib/format";
import { cartTotals, useCart } from "@/stores/cart";
import { useWishlist } from "@/stores/wishlist";
import { useHydrated } from "@/components/useHydrated";
import { Price } from "@/components/shop/bits";

export function CartView() {
  const hydrated = useHydrated(useCart);
  const { lines, coupon, setQty, remove, applyCoupon, removeCoupon } = useCart();
  const addWish = useWishlist((s) => s.add);
  const [code, setCode] = useState("");
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; message: string } | null>(null);
  const t = cartTotals(lines, coupon);

  if (!hydrated) return <div className="mx-auto max-w-[1400px] px-4 pt-8 md:px-12"><div className="skeleton h-12 w-48" /><div className="skeleton mt-8 h-40" /></div>;

  if (!lines.length)
    return (
      <div className="mx-auto max-w-[1400px] px-4 pt-10 md:px-12">
        <h1 className="t-page-title">Your bag</h1>
        <p className="mt-4 text-[16px]">Your bag is empty.</p>
        <div className="mt-6 flex gap-3">
          <Link href="/shop?dept=Gear" className="btn-pill">Shop riding gear</Link>
          <Link href="/wishlist" className="btn-pill-outline">View wishlist</Link>
        </div>
      </div>
    );

  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-8 md:px-12">
      <h1 className="t-page-title">Your bag</h1>
      <p className="font-condensed mt-2 text-[17px] text-mute">{t.count} {t.count === 1 ? "item" : "items"} · demo cart</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px]">
        <ul className="divide-y divide-line border-y border-line">
          {lines.map((l) => {
            const p = getProduct(l.id);
            if (!p) return null;
            const max = Math.min(5, p.sizeStock[l.size] ?? 0);
            return (
              <li key={`${l.id}-${l.size}-${l.color}`} className="flex gap-4 py-6">
                <Link href={`/product/${p.id}`} className="relative h-36 w-28 shrink-0 bg-mist">
                  <Image src={p.images[0]} alt="" fill unoptimized className="object-cover" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex justify-between gap-4">
                    <Link href={`/product/${p.id}`} className="font-condensed text-[20px] leading-tight font-semibold hover:underline">{p.name}</Link>
                    <p className="font-condensed text-[20px] font-semibold whitespace-nowrap">{formatINR(p.price * l.qty)}</p>
                  </div>
                  <p className="font-condensed mt-1 text-[16px] text-mute">{l.color} · Size {l.size}</p>
                  <div className="mt-1"><Price price={p.price} mrp={p.mrp} size="sm" /></div>
                  <div className="mt-auto flex flex-wrap items-center gap-4 pt-3">
                    <div className="flex items-center border border-ink" role="group" aria-label={`Quantity for ${p.name}`}>
                      <button type="button" aria-label="Decrease quantity" disabled={l.qty <= 1} onClick={() => setQty(l.id, l.size, l.color, l.qty - 1)} className="grid size-10 place-items-center disabled:opacity-30"><Minus className="size-4" /></button>
                      <span className="font-condensed w-8 text-center text-[18px]" aria-live="polite">{l.qty}</span>
                      <button type="button" aria-label="Increase quantity" disabled={l.qty >= max} onClick={() => setQty(l.id, l.size, l.color, l.qty + 1)} className="grid size-10 place-items-center disabled:opacity-30"><Plus className="size-4" /></button>
                    </div>
                    <button type="button" onClick={() => { addWish(l.id); remove(l.id, l.size, l.color); }} className="flex items-center gap-1.5 text-[14px] underline"><Heart className="size-4" /> Move to wishlist</button>
                    <button type="button" onClick={() => remove(l.id, l.size, l.color)} className="flex items-center gap-1.5 text-[14px] underline"><Trash2 className="size-4" /> Remove</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <aside className="h-fit bg-mist p-6" aria-label="Order summary">
          <h2 className="font-condensed text-[26px] font-semibold">Order summary</h2>
          <form
            className="mt-4 flex"
            onSubmit={(e) => {
              e.preventDefault();
              setCouponMsg(applyCoupon(code));
            }}
          >
            <label htmlFor="coupon" className="sr-only">Coupon code</label>
            <input id="coupon" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Coupon code" className="font-condensed h-12 flex-1 border border-[#cfcfcf] bg-white px-3 text-[17px]" />
            <button type="submit" className="font-condensed h-12 bg-ink px-5 text-[17px] font-semibold text-white">Apply</button>
          </form>
          <p role="status" className={couponMsg?.ok ? "mt-2 text-[13px] text-ok-green" : "mt-2 text-[13px] text-sale-red"}>{couponMsg?.message}</p>
          <p className="mt-1 text-[12px] text-mute">Demo codes: {offers.map((o) => o.code).join(", ")}</p>
          <dl className="font-condensed mt-5 space-y-2 text-[18px]">
            <div className="flex justify-between"><dt>MRP total</dt><dd>{formatINR(t.mrpTotal)}</dd></div>
            {t.savings > 0 && <div className="flex justify-between text-ok-green"><dt>Discount on MRP</dt><dd>-{formatINR(t.savings)}</dd></div>}
            {t.offer && (
              <div className="flex justify-between text-ok-green">
                <dt>Coupon {t.offer.code} <button type="button" onClick={removeCoupon} className="ml-1 text-[13px] text-ink underline">remove</button></dt>
                <dd>-{formatINR(t.discount)}</dd>
              </div>
            )}
            {coupon && !t.offer && <p className="text-[14px] text-sale-red">{coupon} no longer applies to this bag.</p>}
            <div className="flex justify-between"><dt>Delivery</dt><dd>{t.delivery ? formatINR(t.delivery) : "Free"}</dd></div>
            <div className="flex justify-between border-t border-[#cfcfcf] pt-3 text-[22px] font-semibold"><dt>Total</dt><dd>{formatINR(t.total)}</dd></div>
          </dl>
          <Link href="/checkout" className="btn-pill mt-6 w-full">Checkout</Link>
          <p className="mt-3 text-center text-[12px] text-mute">Demo checkout. No payment is taken.</p>
        </aside>
      </div>
    </div>
  );
}
