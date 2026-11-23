"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgePercent, Heart, Ruler, Search, ShoppingBag } from "lucide-react";
import { checkPincode, offers, sizeGuideKey, sizeGuides } from "@/lib/catalog";
import type { Pincode, Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCart } from "@/stores/cart";
import { useWishlist } from "@/stores/wishlist";
import { Price, SwatchDot } from "@/components/shop/bits";

export function BuyBox({ p }: { p: Product }) {
  const add = useCart((s) => s.add);
  const wished = useWishlist((s) => s.ids.includes(p.id));
  const toggleWish = useWishlist((s) => s.toggle);
  const [color, setColor] = useState(p.colors[0]);
  const [size, setSize] = useState<string | undefined>(p.sizes.length === 1 ? p.sizes[0] : undefined);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [pin, setPin] = useState("");
  const [pinResult, setPinResult] = useState<Pincode | null | "invalid" | "unknown">(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const guideKey = sizeGuideKey(p);
  const guide = guideKey ? sizeGuides[guideKey] : null;

  const addToBag = () => {
    if (!size) return setMsg({ tone: "err", text: "Please select a size." });
    const r = add(p.id, size, color, 1);
    setMsg(
      r.ok
        ? { tone: "ok", text: `Added to bag: ${color}, ${size}.` }
        : { tone: "err", text: r.reason === "out_of_stock" ? "Not enough stock in that size." : r.reason === "limit" ? "Max 5 per item in this demo." : "Couldn't add that." },
    );
  };

  const check = () => {
    if (!/^\d{6}$/.test(pin)) return setPinResult("invalid");
    setPinResult(checkPincode(pin) ?? "unknown");
  };

  return (
    <div className="mt-6">
      <Price price={p.price} mrp={p.mrp} size="lg" />
      <p className="mt-1 text-[13px]">Inclusive of all taxes</p>

      <p className="font-condensed mt-7 text-[20px]">Colour - <span className="uppercase">{color}</span></p>
      <div className="mt-3 flex flex-wrap gap-3" role="radiogroup" aria-label="Colour">
        {p.colors.map((c) => (
          <button key={c} type="button" role="radio" aria-checked={c === color} aria-label={c} onClick={() => setColor(c)}
            className={cn("grid size-11 place-items-center border", c === color ? "border-ink" : "border-transparent")}>
            <SwatchDot color={c} size={28} />
          </button>
        ))}
      </div>

      <div className="mt-7 flex items-center justify-between">
        <p className="font-condensed text-[20px]">Size{size ? ` - ${size}` : ""}</p>
        {guide && (
          <button type="button" onClick={() => setGuideOpen((v) => !v)} aria-expanded={guideOpen} className="font-condensed flex items-center gap-2 text-[18px] underline underline-offset-4">
            <Ruler className="size-5" /> Size Chart
          </button>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-2" role="radiogroup" aria-label="Size">
        {p.sizes.map((s) => {
          const q = p.sizeStock[s] ?? 0;
          return (
            <div key={s} className="flex flex-col items-center">
              <span className="font-condensed h-5 text-[13px] text-sale-red">{q > 0 && q <= 3 ? `Only ${q} Left!` : q === 0 ? "Sold out" : ""}</span>
              <button type="button" role="radio" aria-checked={s === size} disabled={q === 0} onClick={() => { setSize(s); setMsg(null); }}
                className={cn("size-pill", s === size && "bg-ink text-white", q === 0 && "border-line text-mute line-through")}>
                {s}
              </button>
            </div>
          );
        })}
      </div>
      {guide && guideOpen && (
        <div className="mt-4 border border-line p-4">
          <p className="font-condensed text-[18px] font-semibold">{guide.label} ({guide.measure}, {guide.unit})</p>
          <table className="mt-2 w-full text-[14px]">
            <tbody>
              {guide.rows.map(([s, v]) => (
                <tr key={s} className="border-b border-line last:border-0"><th scope="row" className="py-1.5 text-left font-semibold">{s}</th><td>{v}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[13px] text-mute">{guide.tip}</p>
        </div>
      )}

      <p className="font-condensed mt-8 text-[20px]">Service availability</p>
      <form className="mt-3 flex max-w-[530px]" onSubmit={(e) => { e.preventDefault(); check(); }}>
        <label htmlFor="pincode" className="sr-only">Pincode</label>
        <input id="pincode" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="Pincode" className="field" />
        <button type="submit" aria-label="Check pincode" className="grid h-14 w-14 shrink-0 place-items-center bg-mist"><Search className="size-5" /></button>
      </form>
      <p role="status" className="mt-2 min-h-5 text-[14px]">
        {pinResult === "invalid" && <span className="text-sale-red">Enter a 6-digit pincode.</span>}
        {pinResult === "unknown" && <span>We don&apos;t have delivery data for {pin} in this demo.</span>}
        {pinResult && typeof pinResult === "object" &&
          (pinResult.deliverable ? (
            <span className="text-ok-green">Delivers to {pinResult.city} in about {pinResult.days} days{pinResult.cod ? " · Cash on delivery available" : ""} (demo data).</span>
          ) : (
            <span className="text-sale-red">Sorry, we don&apos;t deliver to {pinResult.city} yet (demo data).</span>
          ))}
      </p>

      <p className="font-condensed mt-6 text-[20px]">Offers ({offers.length})</p>
      <ul className="mt-3 flex gap-3 overflow-x-auto pb-2 scrollbar-none" aria-label="Demo offers">
        {offers.map((o) => (
          <li key={o.id} className="flex w-[290px] shrink-0 items-center gap-3 bg-mist p-4">
            <BadgePercent className="size-8 shrink-0" strokeWidth={1.25} />
            <span className="font-condensed text-[18px] font-semibold">{o.code}</span>
            <span className="border-l border-[#cfcfcf] pl-3 text-[13px] leading-snug">{o.title}. Demo T&amp;C.</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-center gap-3">
        <button type="button" onClick={() => toggleWish(p.id)} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
          className="grid size-13 shrink-0 place-items-center rounded-full bg-ink text-white">
          <Heart className={cn("size-6", wished && "fill-sale-red text-sale-red")} strokeWidth={1.5} />
        </button>
        <button type="button" onClick={addToBag} disabled={p.stock === 0} className="btn-pill h-13 flex-1">
          {p.stock === 0 ? "Sold out" : "Add to Bag"} <ShoppingBag className="size-5" strokeWidth={1.5} />
        </button>
      </div>
      <p role="status" className={cn("mt-2 min-h-5 text-[14px]", msg?.tone === "err" ? "text-sale-red" : "text-ok-green")}>
        {msg?.text}
        {msg?.tone === "ok" && <> <Link href="/cart" className="ml-1 text-ink underline">View bag</Link></>}
      </p>
    </div>
  );
}
