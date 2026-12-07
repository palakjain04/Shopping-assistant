"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, BadgePercent, Check, Info, MapPin, RotateCcw, ShoppingBag, Truck } from "lucide-react";
import type { Block, ProductCardData } from "@/lib/assistant/protocol";
import { getProduct } from "@/lib/catalog";
import { formatINRShort } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCart } from "@/stores/cart";
import { useAssistant } from "@/stores/assistant";
import { Rail } from "@/components/shop/Rail";
import { Stars, SwatchRow } from "@/components/shop/bits";
import { QuickAdd } from "@/components/shop/QuickAdd";
import { askAssistant } from "./useChat";

/** Saved chats keep the image URL from when they were sent; prefer the catalog's current photo. */
const photo = (id: string, saved: string) => getProduct(id)?.images[0] ?? saved;

export function BlockView({ block, last }: { block: Block; last: boolean }) {
  switch (block.type) {
    case "carousel":
      return <ChatCarousel title={block.title} products={block.products} />;
    case "comparison":
      return <Comparison block={block} />;
    case "kit":
      return <Kit block={block} />;
    case "bundle":
      return <Bundle block={block} />;
    case "size_guide":
      return <SizeGuideView block={block} />;
    case "chips":
      return last ? <Chips chips={block.chips} /> : null;
    case "offer_card":
      return <Offers block={block} />;
    case "delivery_result":
      return <Delivery block={block} />;
    case "cart_confirmation":
      return <CartConfirmation block={block} />;
    case "notice":
      return (
        <p className={cn("flex items-start gap-2 px-3 py-2.5 text-[14px]", block.tone === "warn" ? "bg-[#fdf1e7] text-[#7a3a0c]" : "bg-mist")}>
          {block.tone === "warn" ? <AlertTriangle className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0" />} {block.text}
        </p>
      );
    case "error":
      return <ErrorView block={block} />;
  }
}

export function Chips({ chips, intro }: { chips: string[]; intro?: string }) {
  return (
    <div>
      {intro && <p className="mb-3 text-[15px]">{intro}</p>}
      <div className="flex flex-wrap gap-2">
        {chips.map((c) => (
          <button key={c} type="button" className="chip" onClick={() => askAssistant(c)}>
            <span aria-hidden className="text-mute">+</span> {c}
          </button>
        ))}
      </div>
    </div>
  );
}

function MiniCard({ p, badge }: { p: ProductCardData; badge?: string }) {
  const [quick, setQuick] = useState(false);
  const setOpen = useAssistant((s) => s.setOpen);
  const full = getProduct(p.id);
  const closeOnMobile = () => window.matchMedia("(max-width: 767px)").matches && setOpen(false);
  return (
    <div className="flex h-full flex-col">
      <Link href={`/product/${p.id}`} onClick={closeOnMobile} className="group block">
        <div className="relative aspect-[4/5] overflow-hidden bg-mist">
          <Image src={photo(p.id, p.image)} alt="" fill unoptimized sizes="180px" className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
          {badge && <span className="font-condensed absolute top-2 left-2 bg-ink px-2 py-0.5 text-[13px] font-semibold text-white">{badge}</span>}
          {p.lowStock && <span className={`font-condensed absolute left-2 bg-white px-1.5 text-[13px] text-sale-red ${badge ? "top-8" : "top-2"}`}>Few left</span>}
        </div>
        <p className="mt-2.5 line-clamp-2 text-[14px] leading-snug font-medium group-hover:underline">{p.name}</p>
      </Link>
      <div className="mt-1 text-[14px]">
        {p.discountPct > 0 ? (
          <>
            <p className="font-semibold text-sale-red">{formatINRShort(p.price)} ({p.discountPct}% off)</p>
            <p className="text-mute line-through">{formatINRShort(p.mrp)}</p>
          </>
        ) : (
          <p className="font-semibold">{formatINRShort(p.price)}</p>
        )}
      </div>
      <Stars rating={p.rating} count={p.reviewCount} className="mt-1 text-[12px]" />
      <div className="mt-2"><SwatchRow colors={p.colors} round size={18} max={2} /></div>
      {p.certification && <p className="mt-1.5 text-[11px] text-mute">{p.certification}</p>}
      <div className="mt-auto flex gap-2 pt-3">
        <button type="button" onClick={() => setQuick(true)} className="font-condensed h-9 flex-1 rounded-full bg-ink text-[15px] font-semibold text-white hover:bg-panel">Quick add</button>
        <Link href={`/product/${p.id}`} onClick={closeOnMobile} className="font-condensed grid h-9 flex-1 place-items-center rounded-full border border-ink text-[15px] font-semibold">View</Link>
      </div>
      {quick && full && <QuickAdd product={full} onClose={() => setQuick(false)} />}
    </div>
  );
}

function ChatCarousel({ title, products }: { title: string; products: ProductCardData[] }) {
  return (
    <div>
      <p className="mb-3 text-[17px] font-bold">{title}</p>
      <Rail label={title} slideClass="basis-[46%] sm:basis-[31%]" controls="bottom">
        {products.map((p) => <MiniCard key={p.id} p={p} />)}
      </Rail>
    </div>
  );
}

function Comparison({ block }: { block: Extract<Block, { type: "comparison" }> }) {
  const n = block.products.length;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] border-collapse text-[13px]">
        <caption className="sr-only">Comparison of {block.products.map((p) => p.name).join(" and ")}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-[28%]" />
            {block.products.map((p) => (
              <th key={p.id} scope="col" className="px-2 pb-3 text-left align-top font-normal" style={{ width: `${72 / n}%` }}>
                <Link href={`/product/${p.id}`} className="block">
                  <div className="relative aspect-square bg-mist"><Image src={photo(p.id, p.image)} alt="" fill unoptimized className="object-cover" /></div>
                  <p className="mt-2 line-clamp-2 text-[14px] font-semibold hover:underline">{p.name}</p>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((r) => (
            <tr key={r.label} className="border-t border-line">
              <th scope="row" className="py-2 pr-2 text-left align-top font-medium text-mute">{r.label}</th>
              {r.values.map((v, i) => <td key={i} className={cn("px-2 py-2 align-top", r.label === "Price" && "font-semibold")}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Adds several items to the bag (size from the kit, one-size, or the shopper's remembered size) and reports what really happened. */
function addManyToBag(items: { id: string; size?: string }[]): string {
  const add = useCart.getState().add;
  const prefs = useAssistant.getState().prefs;
  const done: string[] = [];
  const skipped: string[] = [];
  for (const it of items) {
    const p = getProduct(it.id);
    if (!p) continue;
    const inStock = (s?: string) => (s && (p.sizeStock[s] ?? 0) > 0 ? s : undefined);
    const size = inStock(it.size) ?? (p.sizes.length === 1 ? p.sizes[0] : undefined) ?? inStock(prefs.size) ?? inStock(prefs.shoeSize);
    if (!size) {
      skipped.push(p.name);
      continue;
    }
    const r = add(p.id, size, p.colors[0], 1);
    (r.ok ? done : skipped).push(p.name);
  }
  return `${done.length ? `Added ${done.length} item${done.length > 1 ? "s" : ""} to your bag.` : "Nothing added."}${skipped.length ? ` Pick a size for: ${skipped.join(", ")}.` : ""}`;
}

function Kit({ block }: { block: Extract<Block, { type: "kit" }> }) {
  const [result, setResult] = useState<string | null>(null);
  return (
    <div className="border border-line">
      <p className="border-b border-line px-4 py-3 text-[17px] font-bold">{block.title}</p>
      <ol className="divide-y divide-line">
        {block.sections.map((s, i) => (
          <li key={s.slot} className="px-4 py-4">
            <p className="mb-3 flex items-baseline justify-between gap-3">
              <span className="text-[16px] font-bold">
                <span className="mr-2 text-re-red">{i + 1}</span>
                {s.slot}
              </span>
              <span className="text-[12px] text-mute">
                {s.products.length} option{s.products.length > 1 ? "s" : ""}
                {s.size ? ` · size ${s.size}` : ""}
              </span>
            </p>
            <Rail label={`${s.slot} options`} slideClass="basis-[46%] sm:basis-[31%]" controls="bottom">
              {s.products.map((p, j) => <MiniCard key={p.id} p={p} badge={j === 0 ? "Our pick" : undefined} />)}
            </Rail>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-mist px-4 py-3">
        <p className="text-[15px]">
          Our picks total <span className="font-bold">{formatINRShort(block.total)}</span>
          {block.mrpTotal > block.total && <span className="ml-2 text-mute line-through">{formatINRShort(block.mrpTotal)}</span>}
        </p>
        <button
          type="button"
          onClick={() => setResult(addManyToBag(block.sections.map((s) => ({ id: s.products[0].id, size: s.size }))))}
          className="font-condensed inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-[16px] font-semibold text-white"
        >
          <ShoppingBag className="size-4" /> Add our picks
        </button>
      </div>
      {result && <p role="status" className="px-4 py-2 text-[13px]">{result}</p>}
    </div>
  );
}

function Bundle({ block }: { block: Extract<Block, { type: "bundle" }> }) {
  const [result, setResult] = useState<string | null>(null);
  const addAll = () => setResult(addManyToBag(block.items.map((it) => ({ id: it.product.id, size: it.size }))));
  return (
    <div className="border border-line">
      <p className="border-b border-line px-4 py-3 text-[17px] font-bold">{block.title}</p>
      <ul className="divide-y divide-line">
        {block.items.map((it) => (
          <li key={it.product.id} className="flex items-center gap-3 px-4 py-3">
            <Link href={`/product/${it.product.id}`} className="relative h-16 w-13 shrink-0 bg-mist"><Image src={photo(it.product.id, it.product.image)} alt="" fill unoptimized className="object-cover" /></Link>
            <div className="min-w-0 flex-1">
              <p className="t-eyebrow text-[10px] text-mute">{it.slot}</p>
              <Link href={`/product/${it.product.id}`} className="line-clamp-1 text-[14px] font-medium hover:underline">{it.product.name}</Link>
              <p className="text-[12px] text-mute">{[it.size && `Size ${it.size}`, it.product.certification].filter(Boolean).join(" · ")}</p>
            </div>
            <p className="text-[14px] font-semibold whitespace-nowrap">{formatINRShort(it.product.price)}</p>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-mist px-4 py-3">
        <p className="text-[15px]">
          Total <span className="font-bold">{formatINRShort(block.total)}</span>
          {block.mrpTotal > block.total && <span className="ml-2 text-mute line-through">{formatINRShort(block.mrpTotal)}</span>}
        </p>
        <button type="button" onClick={addAll} className="font-condensed inline-flex h-10 items-center gap-2 rounded-full bg-ink px-5 text-[16px] font-semibold text-white"><ShoppingBag className="size-4" /> Add all</button>
      </div>
      {result && <p role="status" className="px-4 py-2 text-[13px]">{result}</p>}
    </div>
  );
}

function SizeGuideView({ block }: { block: Extract<Block, { type: "size_guide" }> }) {
  const g = block.guide;
  return (
    <div className="border border-line p-4">
      <p className="text-[16px] font-bold">{g.label}{block.productName ? ` · ${block.productName}` : ""}</p>
      <table className="mt-2 w-full text-[14px]">
        <thead><tr className="text-left text-mute"><th className="py-1 font-medium">Size</th><th className="py-1 font-medium">{g.measure} ({g.unit})</th></tr></thead>
        <tbody>{g.rows.map(([s, v]) => <tr key={s} className="border-t border-line"><th scope="row" className="py-1.5 text-left font-semibold">{s}</th><td>{v}</td></tr>)}</tbody>
      </table>
      <p className="mt-2 text-[13px] text-mute">{g.tip}</p>
    </div>
  );
}

function Offers({ block }: { block: Extract<Block, { type: "offer_card" }> }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {block.offers.map((o) => (
        <li key={o.id} className="flex items-center gap-3 bg-mist p-3">
          <BadgePercent className="size-7 shrink-0" strokeWidth={1.25} />
          <div>
            <p className="font-condensed text-[18px] font-semibold">{o.code}</p>
            <p className="text-[12px] leading-snug">{o.title} (demo)</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Delivery({ block: b }: { block: Extract<Block, { type: "delivery_result" }> }) {
  return (
    <div className="flex items-start gap-3 border border-line p-4">
      {b.deliverable ? <Truck className="size-6 shrink-0 text-ok-green" /> : <MapPin className="size-6 shrink-0 text-sale-red" />}
      <div className="text-[14px]">
        <p className="font-semibold">{b.pincode}{b.city ? ` · ${b.city}, ${b.state}` : ""}</p>
        {!b.found ? (
          <p>No delivery data for this pincode in the demo.</p>
        ) : b.deliverable ? (
          <p>Delivery in about {b.days} days · {b.cod ? "Cash on delivery available" : "Prepaid only"}</p>
        ) : (
          <p>Not serviceable yet.</p>
        )}
        <p className="mt-1 text-[12px] text-mute">Demo data, not a real delivery promise.</p>
      </div>
    </div>
  );
}

function CartConfirmation({ block: b }: { block: Extract<Block, { type: "cart_confirmation" }> }) {
  return (
    <div className="flex items-center gap-3 border border-ok-green/40 bg-[#eef7f0] p-3" role="status">
      <div className="relative h-16 w-13 shrink-0 bg-white"><Image src={photo(b.id, b.image)} alt="" fill unoptimized className="object-cover" /></div>
      <div className="min-w-0 flex-1 text-[14px]">
        <p className="flex items-center gap-1.5 font-semibold text-ok-green"><Check className="size-4" /> Added to your bag</p>
        <p className="line-clamp-1">{b.name}</p>
        <p className="text-mute">{b.color} · {b.size} · Qty {b.qty} · {formatINRShort(b.price)} each</p>
      </div>
      <Link href="/cart" className="font-condensed shrink-0 text-[16px] font-semibold underline">View bag</Link>
    </div>
  );
}

function ErrorView({ block }: { block: Extract<Block, { type: "error" }> }) {
  return (
    <div className="flex flex-wrap items-center gap-3 bg-[#fdf1e7] px-3 py-3 text-[14px] text-[#7a3a0c]" role="alert">
      <AlertTriangle className="size-4 shrink-0" />
      <span className="flex-1">{block.message}</span>
      {block.retryText && (
        <button type="button" className="chip" onClick={() => askAssistant(block.retryText!)}>
          <RotateCcw className="size-4" /> Try again
        </button>
      )}
    </div>
  );
}
