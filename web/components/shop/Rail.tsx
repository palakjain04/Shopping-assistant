"use client";

import useEmblaCarousel from "embla-carousel-react";
import { Children, useCallback, useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Horizontal Embla carousel with round prev/next buttons (Macy's-style rail). */
export function Rail({
  children,
  label,
  slideClass = "basis-[72%] sm:basis-[42%] lg:basis-[24%]",
  controls = "bottom",
  className,
}: {
  children: ReactNode;
  label: string;
  slideClass?: string;
  controls?: "bottom" | "top" | "none";
  className?: string;
}) {
  const [ref, api] = useEmblaCarousel({ align: "start", containScroll: "trimSnaps", dragFree: true });
  const [can, setCan] = useState({ prev: false, next: false });

  const update = useCallback(() => {
    if (!api) return;
    setCan({ prev: api.canScrollPrev(), next: api.canScrollNext() });
  }, [api]);

  useEffect(() => {
    if (!api) return;
    const raf = requestAnimationFrame(update);
    api.on("select", update).on("reInit", update).on("scroll", update);
    return () => {
      cancelAnimationFrame(raf);
      api.off("select", update).off("reInit", update).off("scroll", update);
    };
  }, [api, update]);

  const buttons = controls !== "none" && (can.prev || can.next) && (
    <div className={cn("flex gap-2", controls === "top" ? "" : "mt-4")}>
      <RoundBtn label="Previous" disabled={!can.prev} onClick={() => api?.scrollPrev()}>
        <ChevronLeft className="size-5" />
      </RoundBtn>
      <RoundBtn label="Next" disabled={!can.next} onClick={() => api?.scrollNext()}>
        <ChevronRight className="size-5" />
      </RoundBtn>
    </div>
  );

  return (
    <section aria-roledescription="carousel" aria-label={label} className={className}>
      {controls === "top" && <div className="mb-3 flex justify-end">{buttons}</div>}
      <div ref={ref} className="overflow-hidden">
        <div className="-ml-4 flex touch-pan-y">
          {Children.map(children, (c, i) => (
            <div className={cn("min-w-0 shrink-0 grow-0 pl-4", slideClass)} role="group" aria-roledescription="slide" aria-label={`${i + 1}`}>
              {c}
            </div>
          ))}
        </div>
      </div>
      {controls === "bottom" && buttons}
    </section>
  );
}

function RoundBtn({ children, label, disabled, onClick }: { children: ReactNode; label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-10 place-items-center rounded-full border border-[#cfcfcf] bg-white text-ink transition hover:border-ink disabled:opacity-35"
    >
      {children}
    </button>
  );
}
