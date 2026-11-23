"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { checkPincode } from "@/lib/catalog";
import { formatINR } from "@/lib/format";
import { cartTotals, useCart } from "@/stores/cart";
import { useHydrated } from "@/components/useHydrated";

/** Mock checkout: nothing leaves the browser. */
export default function CheckoutPage() {
  const hydrated = useHydrated(useCart);
  const { lines, coupon, clear } = useCart();
  const t = cartTotals(lines, coupon);
  const [done, setDone] = useState<{ ref: string; total: number } | null>(null);
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);

  if (done)
    return (
      <div className="mx-auto max-w-xl px-4 pt-16 text-center">
        <title>Order placed | RE Gear Store (demo)</title>
        <CheckCircle2 className="mx-auto size-14 text-ok-green" strokeWidth={1.25} />
        <h1 className="t-page-title mt-4">Demo order placed</h1>
        <p className="mt-3">Reference {done.ref} · {formatINR(done.total)}</p>
        <p className="mt-2 text-mute">This is a demo. Nothing was charged and nothing will ship.</p>
        <Link href="/" className="btn-pill mt-8">Back to the store</Link>
      </div>
    );

  if (hydrated && !lines.length)
    return (
      <div className="mx-auto max-w-xl px-4 pt-16">
        <h1 className="t-page-title">Checkout</h1>
        <p className="mt-4">Your bag is empty.</p>
        <Link href="/shop" className="btn-pill mt-6">Shop now</Link>
      </div>
    );

  return (
    <div className="mx-auto grid max-w-[1200px] gap-10 px-4 pt-8 md:px-12 lg:grid-cols-[1fr_360px]">
      <title>Checkout | RE Gear Store (demo)</title>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const p = checkPincode(pin);
          if (!/^\d{6}$/.test(pin)) return setErr("Enter a 6-digit pincode.");
          if (p && !p.deliverable) return setErr(`We don't deliver to ${p.city} in this demo.`);
          setDone({ ref: `DEMO-${Date.now().toString().slice(-6)}`, total: t.total });
          clear();
        }}
      >
        <h1 className="t-page-title">Checkout</h1>
        <p className="mt-2 border-l-4 border-gold bg-mist px-4 py-3 text-[14px]">
          Demo checkout. Please use made-up details: nothing you type here is sent anywhere.
        </p>
        <fieldset className="mt-8 grid gap-4 sm:grid-cols-2">
          <legend className="font-condensed mb-3 text-[22px] font-semibold">Delivery address</legend>
          {[
            ["name", "Full name", "text", "name"],
            ["phone", "Phone", "tel", "off"],
            ["line1", "Address", "text", "off"],
            ["city", "City", "text", "off"],
          ].map(([id, label, type, ac]) => (
            <label key={id} className="flex flex-col gap-1 text-[14px] sm:col-span-1">
              {label}
              <input id={id} type={type} required autoComplete={ac} className="field h-12" />
            </label>
          ))}
          <label className="flex flex-col gap-1 text-[14px]">
            Pincode
            <input inputMode="numeric" maxLength={6} required value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setErr(null); }} className="field h-12" />
          </label>
        </fieldset>
        <fieldset className="mt-8">
          <legend className="font-condensed mb-3 text-[22px] font-semibold">Payment</legend>
          <label className="flex items-center gap-3 text-[16px]"><input type="radio" name="pay" defaultChecked className="size-5 accent-ink" /> Demo payment (no money moves)</label>
        </fieldset>
        <p role="alert" className="mt-4 min-h-5 text-[14px] text-sale-red">{err}</p>
        <button type="submit" className="btn-pill mt-2 w-full sm:w-auto" disabled={!hydrated}>Place demo order</button>
      </form>
      <aside className="h-fit bg-mist p-6" aria-label="Order summary">
        <h2 className="font-condensed text-[24px] font-semibold">Summary</h2>
        <dl className="font-condensed mt-4 space-y-2 text-[18px]">
          <div className="flex justify-between"><dt>Items ({t.count})</dt><dd>{formatINR(t.subtotal)}</dd></div>
          {t.offer && <div className="flex justify-between text-ok-green"><dt>{t.offer.code}</dt><dd>-{formatINR(t.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Delivery</dt><dd>{t.delivery ? formatINR(t.delivery) : "Free"}</dd></div>
          <div className="flex justify-between border-t border-[#cfcfcf] pt-3 text-[22px] font-semibold"><dt>Total</dt><dd>{formatINR(t.total)}</dd></div>
        </dl>
      </aside>
    </div>
  );
}
