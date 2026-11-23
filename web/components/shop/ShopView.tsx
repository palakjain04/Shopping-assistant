"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { ArrowLeftRight, SlidersHorizontal, X } from "lucide-react";
import {
  baseColor, bikes, categoryFromSlug, categorySlug, facets, filterProducts, getBike, sortProducts,
} from "@/lib/catalog";
import { formatINRShort, genderLabel, titleCase } from "@/lib/format";
import type { Gender, ProductFilter, SortKey } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";
import { SwatchDot } from "./bits";
import { AskButton } from "@/components/assistant/AskButton";
import { PageContext } from "@/components/assistant/PageContext";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "bestsellers", label: "Bestsellers" },
  { key: "price-desc", label: "Price (High To Low)" },
  { key: "price-asc", label: "Price (Low To High)" },
  { key: "discount", label: "Discount (High To Low)" },
  { key: "new", label: "New Launches" },
];

const PRICE_BANDS: { key: string; label: string; min?: number; max?: number }[] = [
  { key: "0-1000", label: `Under ${formatINRShort(1000)}`, max: 1000 },
  { key: "1000-3000", label: `${formatINRShort(1000)} - ${formatINRShort(3000)}`, min: 1000, max: 3000 },
  { key: "3000-8000", label: `${formatINRShort(3000)} - ${formatINRShort(8000)}`, min: 3000, max: 8000 },
  { key: "8000-15000", label: `${formatINRShort(8000)} - ${formatINRShort(15000)}`, min: 8000, max: 15000 },
  { key: "15000-", label: `Above ${formatINRShort(15000)}`, min: 15000 },
];

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

function readFilter(sp: URLSearchParams): { f: ProductFilter; sort: SortKey; band: string | null } {
  const band = sp.get("price");
  const b = PRICE_BANDS.find((x) => x.key === band);
  return {
    f: {
      q: sp.get("q") ?? undefined,
      department: sp.get("dept") ?? undefined,
      category: list(sp.get("cat")).map((s) => categoryFromSlug(s)).filter(Boolean) as string[],
      gender: list(sp.get("gender")) as Gender[],
      size: list(sp.get("size")),
      color: list(sp.get("color")),
      bike: sp.get("bike") ?? undefined,
      riderType: list(sp.get("rider")),
      ratingMin: sp.get("rating") ? Number(sp.get("rating")) : undefined,
      priceMin: b?.min,
      priceMax: b?.max,
      onSale: sp.get("sale") === "1",
    },
    sort: (sp.get("sort") as SortKey) || "bestsellers",
    band,
  };
}

export function ShopView({ mode = "shop" }: { mode?: "shop" | "search" }) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [showFilters, setShowFilters] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const { f, sort, band } = useMemo(() => readFilter(new URLSearchParams(sp.toString())), [sp]);

  const results = useMemo(() => sortProducts(filterProducts(f), sort), [f, sort]);
  // Facet counts: everything filtered except the facet itself
  const fc = useMemo(
    () => ({
      category: facets(filterProducts({ ...f, category: [] })).category,
      gender: facets(filterProducts({ ...f, gender: [] })).gender,
      size: facets(filterProducts({ ...f, size: [] })).size,
      color: facets(filterProducts({ ...f, color: [] })).color,
      riderType: facets(filterProducts({ ...f, riderType: [] })).riderType,
    }),
    [f],
  );

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(sp.toString());
    if (value == null || value === "") next.delete(key);
    else next.set(key, value);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };
  const toggle = (key: string, value: string) => {
    const cur = list(sp.get(key));
    set(key, (cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value]).join(","));
  };
  const clearAll = () => router.replace(mode === "search" && f.q ? `${pathname}?q=${encodeURIComponent(f.q)}` : pathname, { scroll: false });

  const bike = f.bike ? getBike(f.bike) : undefined;
  const title =
    mode === "search"
      ? f.q ? `Results for "${f.q}"` : "Search"
      : bike ? `Gear for ${bike.name}`
      : f.category?.length === 1 ? f.category[0]
      : f.onSale ? "Sale"
      : f.department ?? "All";
  const activeCount = [...sp.keys()].filter((k) => !["sort", "q", "dept"].includes(k)).length;

  const panel = (
    <FilterPanel>
      <Group title="Sort by">
        {SORTS.map((s) => (
          <Radio key={s.key} name="sort" checked={sort === s.key} onChange={() => set("sort", s.key === "bestsellers" ? null : s.key)} label={s.label} />
        ))}
      </Group>
      <Group title="Category" more={fc.category.length > 6}>
        {fc.category.map((c) => (
          <Check key={c.value} checked={!!f.category?.includes(c.value)} onChange={() => toggle("cat", categorySlug(c.value))} label={c.value} count={c.count} />
        ))}
      </Group>
      <Group title="Gender">
        {fc.gender.map((g) => (
          <Check key={g.value} checked={!!f.gender?.includes(g.value as Gender)} onChange={() => toggle("gender", g.value)} label={genderLabel(g.value)} count={g.count} />
        ))}
        {(f.gender?.length ?? 0) > 0 && <p className="text-[12px] text-mute">Unisex items are included.</p>}
      </Group>
      <Group title="Bike model">
        <label htmlFor="bike-select" className="sr-only">Bike model</label>
        <select id="bike-select" value={f.bike ?? ""} onChange={(e) => set("bike", e.target.value || null)} className="font-condensed h-11 w-full border border-[#cfcfcf] bg-white px-3 text-[17px]">
          <option value="">Any bike</option>
          {bikes.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </Group>
      <Group title="Price">
        {PRICE_BANDS.map((b) => (
          <Radio key={b.key} name="price" checked={band === b.key} onChange={() => set("price", band === b.key ? null : b.key)} label={b.label} />
        ))}
      </Group>
      <Group title="Size" more={fc.size.length > 6}>
        {fc.size.map((s) => (
          <Check key={s.value} checked={!!f.size?.includes(s.value)} onChange={() => toggle("size", s.value)} label={s.value} count={s.count} />
        ))}
      </Group>
      <Group title="Color" more={fc.color.length > 6}>
        {fc.color.map((c) => (
          <Check key={c.value} checked={!!f.color?.includes(c.value)} onChange={() => toggle("color", c.value)} label={baseColor(c.value)} count={c.count} swatch={c.value} />
        ))}
      </Group>
      <Group title="Rider type">
        {fc.riderType.map((r) => (
          <Check key={r.value} checked={!!f.riderType?.includes(r.value)} onChange={() => toggle("rider", r.value)} label={titleCase(r.value)} count={r.count} />
        ))}
      </Group>
      <Group title="Rating">
        {[4.5, 4, 3.5].map((r) => (
          <Radio key={r} name="rating" checked={f.ratingMin === r} onChange={() => set("rating", f.ratingMin === r ? null : String(r))} label={`${r} and above`} />
        ))}
      </Group>
    </FilterPanel>
  );

  return (
    <div className="mx-auto max-w-[1760px] px-4 pt-8 md:px-12">
      <PageContext category={f.category?.length === 1 ? f.category[0] : undefined} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="t-page-title">{title}</h1>
          <p className="font-condensed mt-2 text-[17px] text-mute" role="status">{results.length} products found</p>
        </div>
        <div className="flex items-center gap-6">
          {activeCount > 0 && (
            <button type="button" onClick={clearAll} className="font-condensed text-[19px] text-mute underline underline-offset-4 hover:text-ink">Clear Filters</button>
          )}
          <button type="button" onClick={() => setShowFilters((v) => !v)} className="font-condensed hidden items-center gap-2 text-[19px] font-semibold lg:flex" aria-expanded={showFilters}>
            <ArrowLeftRight className="size-5" /> {showFilters ? "Hide" : "Show"} Filter{activeCount ? ` (${activeCount})` : ""}
          </button>
          <button type="button" onClick={() => setDrawer(true)} className="font-condensed flex h-11 items-center gap-2 border border-ink px-4 text-[18px] lg:hidden">
            <SlidersHorizontal className="size-5" /> Filter & sort{activeCount ? ` (${activeCount})` : ""}
          </button>
        </div>
      </div>

      <div className="mt-8 flex gap-10">
        {showFilters && <aside className="hidden w-[300px] shrink-0 lg:block" aria-label="Filters">{panel}</aside>}
        <div className="min-w-0 flex-1">
          {results.length ? (
            <ul className={cn("grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3", !showFilters && "xl:grid-cols-4")}>
              {results.map((p, i) => (
                <li key={p.id}>
                  <ProductCard p={p} priority={i < 3} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="border border-line px-6 py-14 text-center">
              <p className="t-section">Nothing matches those filters</p>
              <p className="mt-2 text-mute">Try removing a filter, or ask the gear guide to find the closest match.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={clearAll} className="btn-pill-outline">Clear filters</button>
                <AskButton className="btn-pill" prompt={f.q ? `Find something like "${f.q}"` : "Help me find riding gear"}>Ask RE</AskButton>
              </div>
            </div>
          )}
        </div>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white lg:hidden" role="dialog" aria-modal="true" aria-label="Filter and sort">
          <div className="flex h-16 items-center justify-between border-b border-line px-4">
            <p className="font-condensed text-[22px] font-semibold">Filter & sort</p>
            <button type="button" onClick={() => setDrawer(false)} aria-label="Close filters" className="grid size-11 place-items-center"><X className="size-6" /></button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4">{panel}</div>
          <div className="flex gap-3 border-t border-line p-4">
            <button type="button" onClick={clearAll} className="btn-pill-outline flex-1">Clear</button>
            <button type="button" onClick={() => setDrawer(false)} className="btn-pill flex-1">Show {results.length}</button>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterPanel({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-8">{children}</div>;
}

function Group({ title, children, more = false }: { title: string; children: ReactNode; more?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const items = Array.isArray(children) ? children.flat() : [children];
  const shown = more && !expanded ? items.slice(0, 6) : items;
  return (
    <fieldset>
      <legend className="font-condensed mb-3 text-[22px] font-semibold">{title}</legend>
      <div className="flex flex-col gap-3">{shown}</div>
      {more && items.length > 6 && (
        <button type="button" onClick={() => setExpanded((v) => !v)} className="font-condensed mt-3 text-[18px] underline underline-offset-4">
          {expanded ? "Show less" : `+${items.length - 6} more`}
        </button>
      )}
    </fieldset>
  );
}

function Check({ checked, onChange, label, count, swatch }: { checked: boolean; onChange: () => void; label: string; count?: number; swatch?: string }) {
  return (
    <label className="font-condensed flex cursor-pointer items-center gap-3 text-[18px]">
      <input type="checkbox" checked={checked} onChange={onChange} className="size-[18px] accent-ink" />
      {swatch && <SwatchDot color={swatch} size={18} />}
      <span>{label}</span>
      {count != null && <span className="text-mute">({count})</span>}
    </label>
  );
}

function Radio({ name, checked, onChange, label }: { name: string; checked: boolean; onChange: () => void; label: string }) {
  return (
    <label className="font-condensed flex cursor-pointer items-center gap-3 text-[18px]">
      <input type="radio" name={name} checked={checked} onChange={onChange} onClick={() => checked && onChange()} className="size-[20px] accent-ink" />
      {label}
    </label>
  );
}

export function ShopSkeleton() {
  return (
    <div className="mx-auto max-w-[1760px] px-4 pt-8 md:px-12" aria-busy="true" aria-label="Loading products">
      <div className="skeleton h-12 w-48" />
      <div className="skeleton mt-3 h-4 w-32" />
      <div className="mt-8 flex gap-10">
        <div className="hidden w-[300px] shrink-0 space-y-4 lg:block">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-5 w-3/4" />)}
        </div>
        <div className="grid flex-1 grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      </div>
    </div>
  );
}

export function ShopLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="underline">{children}</Link>;
}
