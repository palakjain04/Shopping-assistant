"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  const go = (d: number) => setI((v) => (v + d + images.length) % images.length);
  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row" aria-roledescription="carousel" aria-label={`${name} images`}>
      <div className="flex gap-3 md:flex-col" role="tablist" aria-label="Choose image">
        {images.map((src, idx) => (
          <button
            key={src}
            type="button"
            role="tab"
            aria-selected={idx === i}
            aria-label={`Image ${idx + 1}`}
            onClick={() => setI(idx)}
            className={cn("relative h-24 w-20 shrink-0 border bg-mist", idx === i ? "border-ink" : "border-line")}
          >
            <Image src={src} alt="" fill unoptimized className="object-cover" />
          </button>
        ))}
      </div>
      <div className="relative aspect-[4/5] flex-1 overflow-hidden bg-mist">
        <Image src={images[i]} alt={`${name}, image ${i + 1} of ${images.length} (placeholder)`} fill preload loading="eager" unoptimized sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />
        <div className="absolute right-4 bottom-4 flex gap-2">
          <button type="button" aria-label="Previous image" onClick={() => go(-1)} className="grid size-12 place-items-center rounded-full bg-white/90 shadow hover:bg-white">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" aria-label="Next image" onClick={() => go(1)} className="grid size-12 place-items-center rounded-full bg-white/90 shadow hover:bg-white">
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
