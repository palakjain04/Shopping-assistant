import Link from "next/link";
import { categorySlug, DEPARTMENTS } from "@/lib/catalog";
import { Logo } from "@/components/shop/bits";
import { PHOTO_CREDIT } from "@/lib/art";

export function Footer() {
  return (
    <footer className="on-dark mt-24 bg-bar text-white">
      <div className="mx-auto grid max-w-[1760px] gap-10 px-4 py-14 md:grid-cols-[1.3fr_repeat(4,1fr)] md:px-12">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-white/65">
            A concept store for riding gear, apparel and accessories, with an AI gear guide. Built as a client demo.
          </p>
        </div>
        {DEPARTMENTS.map((d) => (
          <nav key={d.name} aria-label={d.name}>
            <p className="t-eyebrow text-white/50">{d.name}</p>
            <ul className="mt-4 space-y-2.5 text-[15px]">
              {d.categories.map((c) => (
                <li key={c}>
                  <Link href={`/shop?cat=${categorySlug(c)}`} className="text-white/85 hover:text-white hover:underline">{c}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1760px] flex-col gap-2 px-4 py-6 text-[13px] text-white/60 md:flex-row md:items-center md:justify-between md:px-12">
          <p>
            <strong className="font-semibold text-gold">Demo - not a live store.</strong> Products, prices, offers and delivery
            times are fictional. No orders are placed and no payments are taken.
          </p>
          <p>{PHOTO_CREDIT}</p>
        </div>
      </div>
    </footer>
  );
}
