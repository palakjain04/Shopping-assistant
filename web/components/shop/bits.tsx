import Link from "next/link";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatINR, formatINRShort } from "@/lib/format";
import { swatchFor } from "@/lib/catalog";

/**
 * Client-approved Royal Enfield wordmark (BRAND_ASSETS). Red on dark by default,
 * white for photo overlays. "Gear store · demo" keeps the demo labelling visible.
 */
export function Logo({
  className,
  variant = "red",
  size = "md",
  label = true,
  tone = "light",
}: {
  className?: string;
  variant?: "red" | "white";
  size?: "sm" | "md" | "lg";
  label?: boolean;
  tone?: "light" | "dark";
}) {
  const h = size === "sm" ? "h-[18px]" : size === "lg" ? "h-9" : "h-[22px] md:h-7";
  return (
    <Link href="/" aria-label="Royal Enfield gear store (demo), home" className={cn("group inline-flex items-center gap-3", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny brand file, no optimisation needed */}
      <img
        src={variant === "red" ? "/brand/re-logo.avif" : "/brand/re-logo-white.webp"}
        alt="Royal Enfield"
        width={variant === "red" ? 1288 : 238}
        height={variant === "red" ? 182 : 45}
        className={cn("w-auto", h)}
      />
      {label && (
        <span className={cn("t-eyebrow hidden border-l pl-3 leading-tight sm:inline", tone === "light" ? "border-white/25 text-white/70" : "border-black/20 text-mute")}>
          Gear store
          <br />
          <span className="text-gold">Demo</span>
        </span>
      )}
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
  if (!rating) return null; // no reviews in the data: show nothing rather than a made-up rating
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
