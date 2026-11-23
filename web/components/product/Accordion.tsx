import { Plus } from "lucide-react";
import type { ReactNode } from "react";

/** Native <details> so it works without JS and is keyboard accessible. */
export function Accordion({ title, children, defaultOpen = false }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group border-b border-line py-5">
      <summary className="font-condensed flex cursor-pointer list-none items-center justify-between text-[26px] font-semibold underline underline-offset-4 [&::-webkit-details-marker]:hidden">
        {title}
        <Plus className="size-6 transition-transform group-open:rotate-45" strokeWidth={1.5} />
      </summary>
      <div className="mt-4 text-[15px] leading-relaxed">{children}</div>
    </details>
  );
}
