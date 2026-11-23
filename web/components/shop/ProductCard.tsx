"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Heart, Plus } from "lucide-react";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useWishlist } from "@/stores/wishlist";
import { Price, SwatchRow } from "./bits";
import { QuickAdd } from "./QuickAdd";

export function ProductCard({ p, priority = false, className }: { p: Product; priority?: boolean; className?: string }) {
  const wished = useWishlist((s) => s.ids.includes(p.id));
  const toggle = useWishlist((s) => s.toggle);
  const [quick, setQuick] = useState(false);
  const low = Object.values(p.sizeStock).some((q) => q > 0 && q <= 3);

  return (
    <article className={cn("group relative flex flex-col", className)}>
      <div className="relative aspect-[4/5] overflow-hidden bg-mist">
        <Link href={`/product/${p.id}`} className="absolute inset-0" aria-label={p.name}>
          <Image
            src={p.images[0]}
            alt=""
            fill
            unoptimized
            preload={priority}
            loading={priority ? "eager" : "lazy"}
            sizes="(min-width: 1024px) 30vw, 50vw"
            className="object-cover transition-opacity duration-300 group-hover:opacity-0"
          />
          <Image src={p.images[1]} alt="" fill unoptimized sizes="(min-width: 1024px) 30vw, 50vw" className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        </Link>
        {p.discountPct > 0 && <span className="font-condensed absolute top-3 left-3 bg-sale-red px-2.5 py-1 text-[15px] leading-none font-semibold text-white">Sale</span>}
        {p.isNew && p.discountPct === 0 && <span className="font-condensed absolute top-3 left-3 bg-ink px-2.5 py-1 text-[15px] leading-none font-semibold text-white">New</span>}
        <button
          type="button"
          onClick={() => toggle(p.id)}
          aria-pressed={wished}
          aria-label={wished ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
          className="absolute top-2.5 right-2.5 grid size-10 place-items-center rounded-full bg-white/80 backdrop-blur transition hover:bg-white"
        >
          <Heart className={cn("size-5", wished && "fill-sale-red text-sale-red")} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          onClick={() => setQuick(true)}
          aria-label={`Quick add ${p.name}`}
          className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full bg-white shadow-sm transition hover:scale-105"
        >
          <Plus className="size-5" strokeWidth={1.5} />
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <SwatchRow colors={p.colors} />
          {low && <span className="font-condensed text-[13px] text-sale-red">Few left</span>}
        </div>
        <Link href={`/product/${p.id}`} className="font-condensed line-clamp-1 text-[17px] text-ink hover:underline">
          {p.name}
        </Link>
        <Price price={p.price} mrp={p.mrp} size="sm" />
      </div>
      {quick && <QuickAdd product={p} onClose={() => setQuick(false)} />}
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col" aria-hidden>
      <div className="skeleton aspect-[4/5]" />
      <div className="skeleton mt-3 h-3 w-16" />
      <div className="skeleton mt-2 h-4 w-3/4" />
      <div className="skeleton mt-2 h-5 w-24" />
    </div>
  );
}
