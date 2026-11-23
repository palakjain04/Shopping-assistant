import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { bikes, categorySlug, CATEGORY_ORDER, offers, products, sortProducts } from "@/lib/catalog";
import { formatINRShort } from "@/lib/format";
import { ProductCard } from "@/components/shop/ProductCard";
import { Rail } from "@/components/shop/Rail";
import { AskButton } from "@/components/assistant/AskButton";

const featured = sortProducts(products.filter((p) => p.department === "Gear")).slice(0, 10);
const FAMILIES = [...new Set(bikes.map((b) => b.family))];

export default function Home() {
  return (
    <>
      {/* Hero (brand-site treatment) */}
      <section className="on-dark relative isolate flex min-h-[78vh] items-center justify-center overflow-hidden bg-black text-white">
        <Image src="/art/hero.svg" alt="" fill preload loading="eager" unoptimized className="-z-10 object-cover opacity-80" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/30 via-black/10 to-black/80" />
        <Ring />
        <div className="relative px-4 text-center">
          <p className="t-eyebrow text-white/75">Riding gear · Apparel · Accessories</p>
          <h1 className="font-display mt-4 text-[64px] leading-[0.92] tracking-wide md:text-[112px]">Gear for every road</h1>
          <p className="mx-auto mt-5 max-w-xl text-[16px] text-white/80 md:text-[18px]">
            Monsoon commutes, Himalayan passes, Sunday café runs. Tell our gear guide where you&apos;re riding and it builds the kit.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/shop?dept=Gear" className="btn-cta-dark">Shop riding gear</Link>
            <AskButton className="btn-cta-gold" prompt="Plan gear for a Ladakh trip in June">
              Plan a trip kit <ChevronRight className="size-4" />
            </AskButton>
          </div>
        </div>
      </section>

      {/* Category tiles */}
      <section className="mx-auto max-w-[1760px] px-4 pt-16 md:px-12" aria-labelledby="cat-h">
        <div className="flex items-end justify-between">
          <h2 id="cat-h" className="t-section">Shop by category</h2>
          <Link href="/shop" className="font-condensed text-[18px] underline underline-offset-4">View all</Link>
        </div>
        <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
          {CATEGORY_ORDER.map((c) => (
            <li key={c}>
              <Link href={`/shop?cat=${categorySlug(c)}`} className="group relative block aspect-square overflow-hidden bg-panel text-white">
                <Image src={`/art/tiles/${categorySlug(c)}.svg`} alt="" fill unoptimized sizes="(min-width:1024px) 16vw, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/90 to-transparent px-4 pt-8 pb-3 text-[15px] font-semibold">
                  {c} <ChevronRight className="size-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Shop by bike */}
      <section className="on-dark mt-16 bg-black py-14 text-white" aria-labelledby="bike-h">
        <div className="mx-auto max-w-[1760px] px-4 md:px-12">
          <p className="t-eyebrow text-gold">Fitment checked</p>
          <h2 id="bike-h" className="font-serif mt-2 text-[34px]">Shop by bike</h2>
          <div className="mt-8 flex gap-3 overflow-x-auto pb-2 scrollbar-none">
            {bikes.map((b) => (
              <Link key={b.id} href={`/shop?bike=${b.id}`} className="group w-[220px] shrink-0">
                <div className="relative aspect-[10/7] overflow-hidden bg-panel">
                  <Image src={`/art/bikes/${b.id}.svg`} alt="" fill unoptimized className="object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <p className="font-condensed mt-3 text-[22px] font-semibold">{b.name}</p>
                <p className="text-[13px] text-white/55">{b.family}</p>
              </Link>
            ))}
          </div>
          <p className="mt-4 text-[12px] text-white/45">Model names are used for fitment only. Families: {FAMILIES.join(", ")}.</p>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-[1760px] px-4 pt-16 md:px-12" aria-labelledby="feat-h">
        <div className="flex items-end justify-between">
          <h2 id="feat-h" className="t-section">Rider favourites</h2>
          <Link href="/shop?dept=Gear" className="font-condensed text-[18px] underline underline-offset-4">Shop gear</Link>
        </div>
        <Rail label="Rider favourites" className="mt-6">
          {featured.map((p, i) => (
            <ProductCard key={p.id} p={p} priority={i < 2} />
          ))}
        </Rail>
      </section>

      {/* Offers banner */}
      <section className="mx-auto mt-16 max-w-[1760px] px-4 md:px-12" aria-labelledby="offer-h">
        <div className="on-dark relative isolate overflow-hidden bg-bar px-6 py-10 text-white md:px-12">
          <Image src="/art/monsoon.svg" alt="" fill unoptimized className="-z-10 object-cover opacity-60" />
          <p className="t-eyebrow text-gold">Demo offers</p>
          <h2 id="offer-h" className="font-display mt-2 text-[44px] leading-none md:text-[60px]">Ride through the rain</h2>
          <ul className="mt-6 flex flex-wrap gap-3">
            {offers.slice(0, 3).map((o) => (
              <li key={o.id} className="flex items-center gap-3 border border-white/25 bg-black/40 px-4 py-3">
                <span className="font-condensed text-[20px] font-semibold tracking-wide">{o.code}</span>
                <span className="text-[13px] text-white/80">{o.title}</span>
              </li>
            ))}
          </ul>
          <Link href="/shop?cat=riding-jackets" className="link-red mt-6 text-white">
            Shop waterproof gear <ChevronRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* Rider story */}
      <section className="mx-auto mt-16 grid max-w-[1760px] items-center gap-10 px-4 md:grid-cols-2 md:px-12" aria-labelledby="story-h">
        <div className="relative aspect-[4/3] overflow-hidden bg-panel">
          <Image src="/art/story.svg" alt="" fill unoptimized className="object-cover" />
        </div>
        <div>
          <p className="t-eyebrow text-mute">Rider story · sample content</p>
          <h2 id="story-h" className="font-serif mt-3 text-[34px] leading-tight md:text-[42px]">Layers, not luck: packing for a high-altitude ride</h2>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-[#333]">
            Mornings at the pass can be near freezing while the valley afternoon is warm. The trick is a thermal base,
            an armoured shell with a removable liner, and gloves you can actually operate the levers in. Our gear guide can put
            that kit together for your bike and budget in one message.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <AskButton className="btn-pill" prompt="Plan gear for a Ladakh trip in June">Build my trip kit</AskButton>
            <Link href="/shop?cat=protection" className="btn-pill-outline">Shop layering</Link>
          </div>
          <p className="mt-4 text-[13px] text-mute">Trip kits start around {formatINRShort(20000)} in this demo catalog.</p>
        </div>
      </section>
    </>
  );
}

function Ring() {
  return (
    <svg aria-hidden viewBox="0 0 600 600" className="pointer-events-none absolute top-1/2 left-1/2 -z-10 w-[min(92vw,720px)] -translate-x-1/2 -translate-y-1/2 opacity-70">
      {Array.from({ length: 72 }).map((_, i) => {
        const a = (i / 72) * Math.PI * 2;
        const r1 = 250;
        const r2 = i % 6 === 0 ? 285 : 270;
        return (
          <line key={i} x1={(300 + r1 * Math.cos(a)).toFixed(1)} y1={(300 + r1 * Math.sin(a)).toFixed(1)} x2={(300 + r2 * Math.cos(a)).toFixed(1)} y2={(300 + r2 * Math.sin(a)).toFixed(1)} stroke="white" strokeWidth={i % 6 === 0 ? 5 : 3} strokeLinecap="round" />
        );
      })}
    </svg>
  );
}
