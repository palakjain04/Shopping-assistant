"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useCart } from "@/stores/cart";
import { Price, SwatchDot } from "./bits";

/** Small dialog to pick colour + size before adding from a card. */
export function QuickAdd({ product: p, onClose }: { product: Product; onClose: () => void }) {
  const add = useCart((s) => s.add);
  const [color, setColor] = useState(p.colors[0]);
  const firstInStock = p.sizes.find((s) => (p.sizeStock[s] ?? 0) > 0);
  const [size, setSize] = useState(p.sizes.length === 1 ? firstInStock : undefined);
  const [msg, setMsg] = useState<string | null>(null);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    const onCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    d?.addEventListener("cancel", onCancel);
    return () => d?.removeEventListener("cancel", onCancel);
  }, [onClose]);

  const submit = () => {
    if (!size) return setMsg("Pick a size first.");
    const r = add(p.id, size, color, 1);
    if (r.ok) {
      setMsg(`Added to bag: ${size}, ${color}.`);
      setTimeout(onClose, 900);
    } else setMsg(r.reason === "out_of_stock" ? "That size just ran out." : "Couldn't add that. Try another size.");
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={`qa-${p.id}`}
      className="m-auto w-[min(92vw,460px)] bg-white p-0 backdrop:bg-black/50"
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="relative flex gap-4 p-5">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute top-3 right-3 grid size-9 place-items-center rounded-full hover:bg-mist">
          <X className="size-5" />
        </button>
        <div className="relative h-32 w-26 shrink-0 bg-mist">
          <Image src={p.images[0]} alt="" fill unoptimized className="object-cover" />
        </div>
        <div className="min-w-0 pr-8">
          <h2 id={`qa-${p.id}`} className="font-condensed text-[20px] leading-tight font-semibold">{p.name}</h2>
          <div className="mt-2"><Price price={p.price} mrp={p.mrp} size="sm" /></div>
          <Link href={`/product/${p.id}`} className="mt-2 inline-block text-[13px] underline">View details</Link>
        </div>
      </div>
      <div className="border-t border-line px-5 py-4">
        <p className="font-condensed text-[17px]">Colour - {color}</p>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
          {p.colors.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={c === color} aria-label={c} onClick={() => setColor(c)}
              className={cn("grid size-10 place-items-center border", c === color ? "border-ink" : "border-transparent")}>
              <SwatchDot color={c} size={26} />
            </button>
          ))}
        </div>
        <p className="font-condensed mt-4 text-[17px]">Size</p>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
          {p.sizes.map((s) => {
            const q = p.sizeStock[s] ?? 0;
            return (
              <button key={s} type="button" role="radio" aria-checked={s === size} disabled={q === 0} onClick={() => setSize(s)}
                className={cn("size-pill", s === size && "bg-ink text-white", q === 0 && "border-line text-mute line-through")}>
                {s}
              </button>
            );
          })}
        </div>
        <button type="button" onClick={submit} className="btn-pill mt-5 w-full">Add to Bag</button>
        <p role="status" className="mt-2 min-h-5 text-center text-[13px]">{msg}</p>
      </div>
    </dialog>
  );
}
