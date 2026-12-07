"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Heart, Menu, Search, ShoppingBag, Sparkles, User, X } from "lucide-react";
import { bikes, categorySlug, DEPARTMENTS, products, sortProducts } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { useCart } from "@/stores/cart";
import { useWishlist } from "@/stores/wishlist";
import { useAssistant } from "@/stores/assistant";
import { Logo } from "@/components/shop/bits";
import { ART } from "@/lib/art";
import { SuggestList, useSuggestions } from "@/components/SuggestList";

type MenuKey = string | null;

const FAMILIES = [...new Set(bikes.map((b) => b.family))];

function topIn(category: string) {
  return sortProducts(products.filter((p) => p.category === category))[0];
}

export function Header() {
  const [menu, setMenu] = useState<MenuKey>(null);
  const [active, setActive] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const pathname = usePathname();
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.qty, 0));
  const wish = useWishlist((s) => s.ids.length);
  const openAssistant = useAssistant((s) => s.setOpen);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelId = useId();

  // Close menus when the route changes (adjusting state during render, per React docs)
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setMenu(null);
    setDrawer(false);
    setSearchOpen(false);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (setMenu(null), setSearchOpen(false), setDrawer(false));
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openMenu = (key: string, first: string) => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    setMenu(key);
    setActive(first);
  };
  const scheduleClose = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setMenu(null), 160);
  };

  const navItems = [
    ...DEPARTMENTS.map((d) => ({ key: d.name, label: d.name, first: d.categories[0] })),
    { key: "Bikes", label: "Shop by Bike", first: FAMILIES[0] },
  ];

  return (
    <header className="sticky top-0 z-40" onMouseLeave={scheduleClose}>
      {/* Black utility bar */}
      <div className="on-dark bg-bar text-white">
        <div className="mx-auto flex h-[var(--header-h)] max-w-[1760px] items-center gap-3 px-4 md:px-12">
          <button type="button" className="-ml-2 grid size-11 place-items-center lg:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}>
            <Menu className="size-6" strokeWidth={1.5} />
          </button>
          <Logo />
          <div className="ml-auto flex items-center gap-1 md:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-expanded={searchOpen}
              aria-label="Search products"
              className="grid size-11 place-items-center rounded-full hover:bg-white/10"
            >
              <Search className="size-6" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => openAssistant(true)}
              className="font-sans hidden h-10 items-center gap-1.5 rounded-full border border-re-red px-4 text-[14px] font-semibold hover:bg-white/10 sm:inline-flex"
            >
              Ask RE <Sparkles className="size-4 text-re-red" />
            </button>
            <Link href="/wishlist" className="relative grid size-11 place-items-center rounded-full hover:bg-white/10" aria-label={`Wishlist, ${wish} ${wish === 1 ? "item" : "items"}`}>
              <Heart className="size-6" strokeWidth={1.5} />
              {wish > 0 && <Badge n={wish} />}
            </Link>
            <Link href="/cart" className="relative grid size-11 place-items-center rounded-full hover:bg-white/10" aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`}>
              <ShoppingBag className="size-6" strokeWidth={1.5} />
              {count > 0 && <Badge n={count} />}
            </Link>
            <span className="hidden size-11 place-items-center text-white/40 md:grid" title="Accounts are not part of this demo" aria-hidden>
              <User className="size-6" strokeWidth={1.5} />
            </span>
          </div>
        </div>
        {searchOpen && <SearchBar onDone={() => setSearchOpen(false)} />}
      </div>

      {/* White sub-nav */}
      <nav aria-label="Shop" className="hidden border-b border-line bg-white lg:block">
        <ul className="mx-auto flex h-[var(--subnav-h)] max-w-[1760px] items-stretch gap-2 px-12">
          {navItems.map((n) => (
            <li key={n.key} className="flex" onMouseEnter={() => openMenu(n.key, n.first)}>
              <button
                type="button"
                aria-expanded={menu === n.key}
                aria-controls={panelId}
                onClick={() => (menu === n.key ? setMenu(null) : openMenu(n.key, n.first))}
                className={cn(
                  "font-condensed relative flex items-center gap-1.5 px-4 text-[19px] text-ink",
                  menu === n.key && "after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:bg-re-red",
                )}
              >
                {n.label}
                <ChevronDown className={cn("size-4 transition-transform", menu === n.key && "rotate-180")} />
              </button>
            </li>
          ))}
          <li className="flex" onMouseEnter={scheduleClose}>
            <Link href="/shop?sale=1&sort=discount" className="font-condensed flex items-center px-4 text-[19px] text-sale-red">
              Sale
            </Link>
          </li>
        </ul>
      </nav>

      {/* Mega-menu (brand-site style, dark) */}
      {menu && (
        <div id={panelId} className="on-dark absolute inset-x-0 hidden bg-black text-white shadow-2xl lg:block" onMouseEnter={() => hoverTimer.current && clearTimeout(hoverTimer.current)}>
          <div className="mx-auto flex max-w-[1760px]">
            <div className="flex w-[420px] shrink-0 flex-col bg-panel">
              {menu === "Bikes" ? (
                <>
                  <p className="font-serif px-8 pt-7 pb-3 text-[28px]">Shop by bike</p>
                  {FAMILIES.map((f) => (
                    <MenuRow key={f} label={f} active={active === f} onFocus={() => setActive(f)} />
                  ))}
                </>
              ) : (
                <>
                  <p className="font-serif px-8 pt-7 pb-3 text-[28px]">{menu}</p>
                  {DEPARTMENTS.find((d) => d.name === menu)!.categories.map((c) => (
                    <MenuRow key={c} label={c} href={`/shop?cat=${categorySlug(c)}`} active={active === c} onFocus={() => setActive(c)} />
                  ))}
                </>
              )}
              <div className="mt-auto bg-panel-2 px-8 py-6">
                <Link href={menu === "Bikes" ? "/shop" : `/shop?dept=${menu}`} className="link-red">
                  {menu === "Bikes" ? "All gear" : `Shop all ${menu}`} <ChevronRight className="size-4" />
                </Link>
              </div>
            </div>
            <div className="grid flex-1 gap-5 p-10 md:grid-cols-2 xl:grid-cols-3">
              {menu === "Bikes"
                ? bikes
                    .filter((b) => b.family === active)
                    .map((b) => (
                      <Tile key={b.id} href={`/shop?bike=${b.id}`} img={`/art/bikes/${b.id}.svg`} label={`Gear for ${b.name}`} />
                    ))
                : active && (
                    <>
                      <Tile href={`/shop?cat=${categorySlug(active)}`} img={ART.tile(active)} label={`Shop ${active}`} />
                      {topIn(active) && (
                        <Tile href={`/product/${topIn(active).id}`} img={topIn(active).images[1]} label={`Bestseller: ${topIn(active).name}`} />
                      )}
                      <Tile href={`/shop?cat=${categorySlug(active)}&sort=new`} img={ART.story} label="New arrivals" className="hidden xl:block" />
                    </>
                  )}
            </div>
          </div>
        </div>
      )}

      {drawer && <MobileDrawer onClose={() => setDrawer(false)} onAsk={() => (setDrawer(false), openAssistant(true))} />}
    </header>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <span className="font-sans absolute top-0.5 right-0.5 grid min-w-5 place-items-center rounded-full bg-re-red px-1 text-[11px] leading-5 font-bold text-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}

function MenuRow({ label, href, active, onFocus }: { label: string; href?: string; active: boolean; onFocus: () => void }) {
  const cls = cn("flex items-center justify-between px-8 py-5 text-[18px] transition-colors", active ? "bg-panel-active font-semibold" : "hover:bg-panel-active/60");
  const body = (
    <>
      {label} <ChevronRight className="size-5" />
    </>
  );
  return href ? (
    <Link href={href} className={cls} onMouseEnter={onFocus} onFocus={onFocus}>
      {body}
    </Link>
  ) : (
    <button type="button" className={cn(cls, "text-left")} onMouseEnter={onFocus} onFocus={onFocus} onClick={onFocus}>
      {body}
    </button>
  );
}

function Tile({ href, img, label, className }: { href: string; img: string; label: string; className?: string }) {
  return (
    <Link href={href} className={cn("group relative block aspect-[4/3] overflow-hidden bg-panel", className)}>
      <Image src={img} alt="" fill unoptimized className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/90 via-black/70 to-transparent px-6 pt-10 pb-5 text-[18px] font-semibold">
        {label} <ChevronRight className="size-5" />
      </span>
    </Link>
  );
}

function SearchBar({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const go = (term: string) => {
    if (!term.trim()) return;
    router.push(`/search?q=${encodeURIComponent(term.trim())}`);
    onDone();
  };
  const sugg = useSuggestions(q, go);
  return (
    <form
      role="search"
      className="relative mx-auto flex max-w-[1760px] gap-2 px-4 pb-4 md:px-12"
      onSubmit={(e) => {
        e.preventDefault();
        go(q);
      }}
    >
      <label htmlFor="site-search" className="sr-only">Search products</label>
      <div className="relative flex-1">
        <input
          id="site-search"
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            sugg.open();
          }}
          onFocus={sugg.open}
          onBlur={sugg.close}
          onKeyDown={sugg.onKeyDown}
          role="combobox"
          aria-expanded={sugg.visible}
          aria-controls="site-suggestions"
          aria-autocomplete="list"
          aria-activedescendant={sugg.active >= 0 ? `site-suggestions-${sugg.active}` : undefined}
          autoComplete="off"
          placeholder="Search helmets, monsoon jackets, gloves..."
          className="font-condensed h-12 w-full bg-white px-4 text-[18px] text-ink outline-none placeholder:text-mute"
        />
        <SuggestList id="site-suggestions" s={sugg} className="absolute inset-x-0 top-full z-50 mt-1" />
      </div>
      <button type="submit" className="font-condensed h-12 bg-re-red px-6 text-[18px] font-semibold">Search</button>
    </form>
  );
}

function MobileDrawer({ onClose, onAsk }: { onClose: () => void; onAsk: () => void }) {
  const [open, setOpen] = useState<string | null>("Gear");
  return (
    <div className="on-dark fixed inset-0 z-50 flex flex-col overflow-y-auto bg-panel text-white lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="flex h-[var(--header-h)] items-center justify-between bg-bar px-4">
        <Logo />
        <button type="button" onClick={onClose} aria-label="Close menu" className="grid size-11 place-items-center">
          <X className="size-6" />
        </button>
      </div>
      <button type="button" onClick={onAsk} className="mx-4 mt-4 flex h-12 items-center justify-center gap-2 rounded-full border border-re-red font-semibold">
        Ask RE <Sparkles className="size-4 text-re-red" />
      </button>
      {[...DEPARTMENTS.map((d) => ({ name: d.name, items: d.categories.map((c) => ({ label: c, href: `/shop?cat=${categorySlug(c)}` })) })),
        { name: "Shop by Bike", items: bikes.map((b) => ({ label: b.name, href: `/shop?bike=${b.id}` })) }].map((g) => (
        <div key={g.name} className="border-b border-white/10">
          <button type="button" aria-expanded={open === g.name} onClick={() => setOpen(open === g.name ? null : g.name)} className="flex w-full items-center justify-between px-5 py-4 text-[18px]">
            {g.name} <ChevronDown className={cn("size-5 transition-transform", open === g.name && "rotate-180")} />
          </button>
          {open === g.name && (
            <ul className="bg-black/30 pb-2">
              {g.items.map((i) => (
                <li key={i.label}>
                  <Link href={i.href} className="block px-8 py-3 text-[16px] text-white/85">{i.label}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      <Link href="/shop?sale=1&sort=discount" className="px-5 py-4 text-[18px] text-gold">Sale</Link>
      <Link href="/wishlist" className="px-5 py-4 text-[18px]">Wishlist</Link>
    </div>
  );
}
