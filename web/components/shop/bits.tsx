import Link from "next/link";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatINR, formatINRShort } from "@/lib/format";
import { swatchFor } from "@/lib/catalog";

/** Placeholder wordmark until the client-approved logo is confirmed (see BRAND_ASSETS). */
export function Logo({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <Link href="/" aria-label="Gear store home (demo)" className={cn("group inline-flex items-baseline gap-2", className)}>
      <span
        className={cn(
          "font-serif text-[26px] leading-none font-bold tracking-[0.04em]",
          tone === "light" ? "text-white" : "text-ink",
        )}
      >
        RE<span className="text-re-red">·</span>GEAR
      </span>
      <span className={cn("t-eyebrow hidden sm:inline", tone === "light" ? "text-white/55" : "text-mute")}>Demo store</span>
    </Link>
  );
}

export function Price({ price, mrp, size = "md", short = false }: { price: number; mrp: number; size?: "sm" | "md" | "lg"; short?: boolean }) {
  const fmt = short ? formatINRShort : formatINR;
  const off = mrp > price ? Math.round(((mrp - price) * 100) / mrp) : 0;
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      {off > 0 && (
        <span className={cn("t-mrp", size === "sm" && "text-[14px]")}>
          <span className="sr-only">Was </span>
          {fmt(mrp)}
        </span>
      )}
      <span className={cn("t-price", size === "sm" && "text-[18px]", size === "lg" && "text-[34px]", off > 0 && size !== "lg" && "text-ink")}>
        {off > 0 && <span className="sr-only">Now </span>}
        {fmt(price)}
      </span>
      {off > 0 && size !== "sm" && <span className="font-condensed text-[15px] font-semibold text-sale-red">{off}% off</span>}
    </div>
  );
}

export function Stars({ rating, count, className }: { rating: number; count?: number; className?: string }) {
  return (
    <div className={cn("flex items-center gap-1 text-[13px]", className)}>
      <span className="sr-only">Rated {rating} out of 5</span>
      <span aria-hidden className="flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className="size-3.5"
            strokeWidth={1.5}
            fill={rating >= i - 0.5 ? "currentColor" : "none"}
          />
        ))}
      </span>
      <span aria-hidden className="font-medium">{rating.toFixed(1)}</span>
      {count != null && <span className="text-mute">({count})</span>}
    </div>
  );
}

export function SwatchDot({ color, size = 10, round = false, className }: { color: string; size?: number; round?: boolean; className?: string }) {
  const bg = swatchFor(color);
  return (
    <span
      title={color}
      className={cn("inline-block shrink-0 border border-black/15", round && "rounded-full", className)}
      style={{ width: size, height: size, background: bg }}
    />
  );
}

export function SwatchRow({ colors, max = 3, round = false, size = 10 }: { colors: string[]; max?: number; round?: boolean; size?: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`Colours: ${colors.join(", ")}`}>
      {colors.slice(0, max).map((c) => (
        <SwatchDot key={c} color={c} round={round} size={size} />
      ))}
      {colors.length > max && <span className="text-[11px] text-mute">+{colors.length - max}</span>}
    </div>
  );
}

export function DemoNote({ className }: { className?: string }) {
  return <p className={cn("text-[12px] text-mute", className)}>Demo - not a live store. All products and prices are fictional.</p>;
}
