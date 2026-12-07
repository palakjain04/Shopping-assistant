/**
 * Deterministic recommendation rules over the catalog. Used by the product page
 * ("Complete the kit") and the mock assistant tools (bundles). Same rules will be
 * ported to the get_product Cloud Function so both providers answer alike.
 */
import { fitsBike, getProduct, products } from "./catalog";
import type { Gender, Product } from "./types";

const COMPLEMENTS: Record<string, string[]> = {
  "Riding Jackets": ["Riding Pants", "Gloves", "Boots", "Helmets", "Protection"],
  "Riding Pants": ["Riding Jackets", "Boots", "Gloves", "Protection"],
  Helmets: ["Gloves", "Riding Jackets", "Protection", "Caps"],
  Gloves: ["Riding Jackets", "Helmets", "Protection"],
  Boots: ["Riding Pants", "Riding Jackets", "Gloves"],
  Protection: ["Riding Jackets", "Gloves", "Riding Pants"],
  Luggage: ["Luggage", "Bike Accessories", "Protection"],
  "Bike Accessories": ["Bike Accessories", "Luggage"],
  Tees: ["Caps", "Hoodies", "Merchandise"],
  Hoodies: ["Tees", "Caps", "Merchandise"],
  Caps: ["Tees", "Hoodies", "Merchandise"],
  Merchandise: ["Merchandise", "Caps", "Tees"],
};

export const popularity = (p: Product) => p.rating * Math.log10(p.reviewCount + 10);
const family = (p: Product) => p.name.split(" ")[0].toLowerCase();

export function genderOk(p: Product, g?: Gender | "men" | "women") {
  if (!g || g === "unisex") return true;
  return p.gender === g || p.gender === "unisex";
}

/** Matching items from other categories, one per category, best first. */
export function completeTheKit(base: Product, n = 4): Product[] {
  const cats = COMPLEMENTS[base.category] ?? [];
  const g = base.gender === "unisex" ? undefined : base.gender;
  const score = (p: Product) =>
    (family(p) === family(base) ? 6 : 0) +
    p.season.filter((s) => base.season.includes(s)).length * 2 +
    p.riderType.filter((r) => base.riderType.includes(r)).length * 1.5 +
    (p.waterproof && base.waterproof ? 2 : 0) +
    popularity(p) * 0.3;
  const out: Product[] = [];
  for (const cat of cats) {
    const best = products
      .filter((p) => p.id !== base.id && p.category === cat && p.stock > 0 && genderOk(p, g))
      .filter((p) => base.fitment === "universal" || p.fitment === "universal" || p.compatibleBikes.some((b) => base.compatibleBikes.includes(b)))
      .filter((p) => !out.includes(p))
      .sort((a, b) => score(b) - score(a))[0];
    if (best) out.push(best);
    if (out.length >= n) break;
  }
  return out;
}

export type BundleGoal = "high-altitude" | "monsoon" | "city-summer" | "starter";

interface Slot {
  slot: string;
  optional?: boolean;
  apparel?: "tops" | "bottoms" | "gloves" | "boots";
  pick: (p: Product) => boolean;
  /** Looser match used only to fill the row up to KIT_OPTIONS when strict matches run out */
  fill?: (p: Product) => boolean;
}

/** Default fill: same category as the strict matches */
const sameCategoryAs = (list: Product[]) => (p: Product) => list.length > 0 && p.category === list[0].category;

const has = (p: Product, t: string) => p.tags.includes(t);

/** Kits list categories in this order: helmets first, then outer layers, hands, feet, layers, luggage. */
const isRidingHelmet = (p: Product) => p.category === "Helmets" && !!p.certification;

/** avoid: fillers that are ONLY for this season are left out (no summer mesh in a Ladakh kit) */
const GOALS: Record<BundleGoal, { title: string; avoid?: string; slots: Slot[] }> = {
  "high-altitude": {
    title: "High-altitude layered kit",
    avoid: "summer",
    slots: [
      { slot: "Helmets", pick: (p) => isRidingHelmet(p) && (has(p, "adventure") || has(p, "full-face") || has(p, "modular")) },
      { slot: "Jackets", apparel: "tops", pick: (p) => p.category === "Riding Jackets" && has(p, "high-altitude") },
      { slot: "Pants", apparel: "bottoms", pick: (p) => p.category === "Riding Pants" && p.waterproof && p.riderType.includes("adventure") },
      { slot: "Gloves", apparel: "gloves", pick: (p) => p.category === "Gloves" && p.season.includes("winter") },
      { slot: "Boots", apparel: "boots", pick: (p) => p.category === "Boots" && p.waterproof },
      { slot: "Base layers", apparel: "tops", pick: (p) => has(p, "thermal") && (p.category === "Protection" || p.category === "Tees"), fill: (p) => (p.category === "Protection" || p.category === "Tees") && (has(p, "layering") || has(p, "thermal")) },
      { slot: "Neck & face", optional: true, pick: (p) => p.category === "Protection" && has(p, "layering") && p.season.includes("winter") && !has(p, "thermal"), fill: (p) => (p.category === "Caps" && p.season.includes("winter")) || (p.category === "Protection" && has(p, "layering") && !has(p, "thermal")) },
      { slot: "Dry bags", optional: true, pick: (p) => p.category === "Luggage" && p.waterproof && p.price < 5000 },
    ],
  },
  monsoon: {
    title: "Monsoon riding kit",
    avoid: "summer",
    slots: [
      { slot: "Helmets", pick: (p) => isRidingHelmet(p) && (has(p, "anti-fog") || has(p, "full-face")) },
      { slot: "Jackets", apparel: "tops", pick: (p) => p.category === "Riding Jackets" && p.waterproof },
      { slot: "Pants", apparel: "bottoms", pick: (p) => p.category === "Riding Pants" && p.waterproof },
      { slot: "Gloves", apparel: "gloves", pick: (p) => p.category === "Gloves" && p.waterproof && !p.season.includes("winter") },
      { slot: "Boots", apparel: "boots", pick: (p) => p.category === "Boots" && p.waterproof },
      { slot: "Luggage", optional: true, pick: (p) => p.category === "Luggage" && p.waterproof && p.price < 5000 },
    ],
  },
  "city-summer": {
    title: "Hot-weather city kit",
    avoid: "winter",
    slots: [
      { slot: "Helmets", pick: (p) => isRidingHelmet(p) && p.riderType.includes("urban") },
      { slot: "Jackets", apparel: "tops", pick: (p) => p.category === "Riding Jackets" && has(p, "mesh") },
      { slot: "Riding jeans", apparel: "bottoms", pick: (p) => p.category === "Riding Pants" && has(p, "denim") },
      { slot: "Gloves", apparel: "gloves", pick: (p) => p.category === "Gloves" && (p.season.includes("summer") || p.season.includes("all-season")) && !p.season.includes("winter") },
      { slot: "Shoes", apparel: "boots", pick: (p) => p.category === "Boots" && p.riderType.includes("urban") },
    ],
  },
  starter: {
    title: "First riding kit",
    slots: [
      { slot: "Helmets", pick: (p) => isRidingHelmet(p) },
      { slot: "Jackets", apparel: "tops", pick: (p) => p.category === "Riding Jackets" },
      { slot: "Gloves", apparel: "gloves", pick: (p) => p.category === "Gloves" },
      { slot: "Boots", apparel: "boots", pick: (p) => p.category === "Boots" },
    ],
  },
};

/** How many options a kit shows per category (the recommended pick first). */
export const KIT_OPTIONS = 5;

export interface BundleOptions {
  gender?: "men" | "women";
  size?: string;
  shoeSize?: string;
  bike?: string;
  budget?: number;
}

export interface BundleResult {
  goal: BundleGoal;
  title: string;
  /** product = recommended pick; options = up to KIT_OPTIONS choices for that category, pick first */
  items: { slot: string; product: Product; size?: string; options: Product[] }[];
  total: number;
  mrpTotal: number;
  overBudget: boolean;
  droppedSlots: string[];
}

export function buildBundle(goal: BundleGoal, o: BundleOptions = {}): BundleResult {
  const def = GOALS[goal];
  const sizeFor = (s: Slot) =>
    s.apparel === "boots" ? o.shoeSize : s.apparel === "gloves" || s.apparel === "tops" || s.apparel === "bottoms" ? o.size : undefined;

  const candidates = def.slots.map((s) => {
    const sz = sizeFor(s);
    const list = products
      .filter((p) => s.pick(p) && p.stock > 0 && genderOk(p, o.gender))
      .filter((p) => !o.bike || fitsBike(p, o.bike))
      .filter((p) => !sz || !p.sizes.includes(sz) || (p.sizeStock[sz] ?? 0) > 0)
      .sort((a, b) => popularity(b) - popularity(a));
    return { s, list, idx: 0 };
  });

  let chosen = candidates.filter((c) => c.list.length);
  const total = () => chosen.reduce((n, c) => n + c.list[c.idx].price, 0);
  const dropped: string[] = [];

  if (o.budget) {
    // 1) swap to cheaper options in the priciest slot first
    let guard = 50;
    while (total() > o.budget && guard-- > 0) {
      const swappable = chosen
        .map((c) => ({ c, cheaper: c.list.findIndex((p, i) => i !== c.idx && p.price < c.list[c.idx].price) }))
        .filter((x) => x.cheaper >= 0)
        .sort((a, b) => b.c.list[b.c.idx].price - a.c.list[a.c.idx].price);
      if (!swappable.length) break;
      const { c } = swappable[0];
      const cheaperList = c.list.map((p, i) => ({ p, i })).filter(({ p }) => p.price < c.list[c.idx].price);
      c.idx = cheaperList.sort((a, b) => popularity(b.p) - popularity(a.p))[0].i;
    }
    // 2) drop optional slots if still over
    for (const c of [...chosen].reverse()) {
      if (total() <= o.budget) break;
      if (c.s.optional) {
        dropped.push(c.s.slot);
        chosen = chosen.filter((x) => x !== c);
      }
    }
  }

  const shown = new Set<string>(); // fillers never repeat a product shown in an earlier row
  const items = chosen.map((c) => {
    const p = c.list[c.idx];
    const sz = sizeFor(c.s);
    const strict = [p, ...c.list.filter((x) => x.id !== p.id)];
    // fill the row with the closest items from the same category (same gender, stock, bike and size rules)
    const fillRule = c.s.fill ?? sameCategoryAs(c.list);
    const fill = products
      .filter((x) => !strict.includes(x) && !shown.has(x.id) && fillRule(x) && x.stock > 0 && genderOk(x, o.gender))
      .filter((x) => !(def.avoid && x.season.length === 1 && x.season[0] === def.avoid))
      .filter((x) => !o.bike || fitsBike(x, o.bike))
      .filter((x) => !sz || !x.sizes.includes(sz) || (x.sizeStock[sz] ?? 0) > 0)
      .sort((a, b) => popularity(b) - popularity(a));
    const options = [...strict, ...fill].slice(0, KIT_OPTIONS);
    options.forEach((x) => shown.add(x.id));
    return { slot: c.s.slot, product: p, size: sz && p.sizes.includes(sz) ? sz : undefined, options };
  });
  const t = items.reduce((n, i) => n + i.product.price, 0);
  return {
    goal,
    title: def.title,
    items,
    total: t,
    mrpTotal: items.reduce((n, i) => n + i.product.mrp, 0),
    overBudget: !!o.budget && t > o.budget,
    droppedSlots: dropped,
  };
}

export function productsByIds(ids: string[]): Product[] {
  return ids.map((id) => getProduct(id)).filter((p): p is Product => !!p);
}
