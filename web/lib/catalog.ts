/**
 * Read-only access to the fictional demo catalog in /data.
 * Shared by the pages, the mock assistant and the API route.
 */
import productsJson from "@data/products.json";
import bikesJson from "@data/bikes.json";
import offersJson from "@data/offers.json";
import sizeGuidesJson from "@data/sizeGuides.json";
import pincodesJson from "@data/pincodes.json";
import profilesJson from "@data/profiles.json";
import type {
  Bike,
  Offer,
  Pincode,
  Product,
  ProductFilter,
  Profile,
  SizeGuide,
  SortKey,
} from "./types";

export const products = productsJson as unknown as Product[];
export const bikes = bikesJson as Bike[];
export const offers = offersJson as Offer[];
export const sizeGuides = sizeGuidesJson as unknown as Record<string, SizeGuide>;
export const pincodes = pincodesJson as Pincode[];
export const profiles = profilesJson as Profile[];

const byId = new Map(products.map((p) => [p.id, p]));
const bikeById = new Map(bikes.map((b) => [b.id, b]));

export const CATEGORY_ORDER = [
  "Riding Jackets",
  "Riding Pants",
  "Helmets",
  "Gloves",
  "Boots",
  "Protection",
  "Luggage",
  "Bike Accessories",
  "Tees",
  "Hoodies",
  "Caps",
  "Merchandise",
];

export const DEPARTMENTS: { name: string; blurb: string; categories: string[] }[] = [
  { name: "Gear", blurb: "Armoured, certified, ride-tested", categories: ["Riding Jackets", "Riding Pants", "Helmets", "Gloves", "Boots", "Protection"] },
  { name: "Apparel", blurb: "Off-bike, on-brand", categories: ["Tees", "Hoodies", "Caps"] },
  { name: "Accessories", blurb: "Make the bike yours", categories: ["Luggage", "Bike Accessories"] },
  { name: "Merch", blurb: "For the garage and the gift list", categories: ["Merchandise"] },
];

export function getProduct(id: string): Product | undefined {
  return byId.get(id);
}

export function getBike(id: string): Bike | undefined {
  return bikeById.get(id);
}

export function categorySlug(category: string): string {
  return category.toLowerCase().replace(/\s+/g, "-");
}

export function categoryFromSlug(slug: string): string | undefined {
  return CATEGORY_ORDER.find((c) => categorySlug(c) === slug);
}

export function fitsBike(p: Product, bikeId: string): boolean {
  return p.fitment === "universal" || p.compatibleBikes.includes(bikeId);
}

export function searchText(p: Product): string {
  const fit = p.fitment === "universal" ? "all models" : p.compatibleBikes.map((b) => bikeById.get(b)?.name ?? b).join(" ");
  return [
    p.name, p.category, p.subcategory, p.gender, p.description, p.material,
    p.features.join(" "), p.tags.join(" "), p.season.join(" "), p.riderType.join(" "),
    p.colors.join(" "), fit, p.certification ?? "", p.waterproof ? "waterproof rain" : "",
  ].join(" ").toLowerCase();
}

const textIndex = new Map(products.map((p) => [p.id, searchText(p)]));

/** Hard filters. Gender filter keeps unisex items for "men"/"women". */
export function filterProducts(f: ProductFilter, list: Product[] = products): Product[] {
  const terms = (f.q ?? "").toLowerCase().split(/\s+/).filter((t) => t.length > 1);
  return list.filter((p) => {
    if (f.ids && !f.ids.includes(p.id)) return false;
    if (f.department && p.department !== f.department) return false;
    if (f.category?.length && !f.category.includes(p.category)) return false;
    if (f.gender?.length) {
      const ok = f.gender.includes(p.gender) || (p.gender === "unisex" && f.gender.some((g) => g !== "unisex"));
      if (!ok) return false;
    }
    if (f.size?.length && !f.size.some((s) => (p.sizeStock[s] ?? 0) > 0)) return false;
    if (f.color?.length && !f.color.some((c) => p.colors.some((pc) => pc.toLowerCase().includes(c.toLowerCase())))) return false;
    if (f.bike && !fitsBike(p, f.bike)) return false;
    if (f.riderType?.length && !f.riderType.some((r) => p.riderType.includes(r as never))) return false;
    if (f.season?.length && !f.season.some((s) => p.season.includes(s as never))) return false;
    if (f.priceMin != null && p.price < f.priceMin) return false;
    if (f.priceMax != null && p.price > f.priceMax) return false;
    if (f.ratingMin != null && p.rating < f.ratingMin) return false;
    if (f.waterproof && !p.waterproof) return false;
    if (f.inStockOnly && p.stock <= 0) return false;
    if (f.onSale && p.discountPct <= 0) return false;
    if (f.tags?.length && !f.tags.every((t) => p.tags.includes(t))) return false;
    if (terms.length) {
      const text = textIndex.get(p.id) ?? "";
      if (!terms.every((t) => text.includes(t) || text.includes(t.replace(/s$/, "")))) return false;
    }
    return true;
  });
}

const popularity = (p: Product) => p.rating * Math.log10(p.reviewCount + 10);

export function sortProducts(list: Product[], sort: SortKey = "bestsellers"): Product[] {
  const out = [...list];
  switch (sort) {
    case "price-asc":
      return out.sort((a, b) => a.price - b.price);
    case "price-desc":
      return out.sort((a, b) => b.price - a.price);
    case "discount":
      return out.sort((a, b) => b.discountPct - a.discountPct || popularity(b) - popularity(a));
    case "new":
      return out.sort((a, b) => Number(b.isNew) - Number(a.isNew) || popularity(b) - popularity(a));
    case "rating":
      return out.sort((a, b) => b.rating - a.rating);
    default:
      return out.sort((a, b) => popularity(b) - popularity(a));
  }
}

export interface Facet {
  value: string;
  count: number;
}

export function facets(list: Product[]) {
  const count = (vals: string[]) => {
    const m = new Map<string, number>();
    vals.forEach((v) => m.set(v, (m.get(v) ?? 0) + 1));
    return m;
  };
  const cat = count(list.map((p) => p.category));
  const gender = count(list.map((p) => p.gender));
  const size = count(list.flatMap((p) => p.sizes));
  const color = count(list.flatMap((p) => p.colors.map(baseColor)));
  const rider = count(list.flatMap((p) => p.riderType));
  const toArr = (m: Map<string, number>, order?: string[]) =>
    [...m.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => (order ? order.indexOf(a.value) - order.indexOf(b.value) : b.count - a.count));
  return {
    category: toArr(cat, CATEGORY_ORDER),
    gender: toArr(gender, ["men", "women", "unisex"]),
    size: toArr(size, SIZE_ORDER),
    color: toArr(color),
    riderType: toArr(rider),
  };
}

export const SIZE_ORDER = [
  "XS", "S", "M", "L", "XL", "XXL", "3XL", "S/M", "L/XL",
  "UK 3", "UK 4", "UK 5", "UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11", "One Size",
];

const BASE_COLORS = [
  "black", "white", "grey", "olive", "khaki", "sand", "brown", "tan", "maroon", "red", "teal",
  "navy", "indigo", "blue", "yellow", "silver", "cream", "carbon", "charcoal", "green",
];

/** "Matte Black" -> "Black", "Yellow/Black" -> "Yellow" (used for the colour facet) */
export function baseColor(c: string): string {
  const lc = c.toLowerCase();
  const hit = BASE_COLORS.find((b) => lc.split(/[\s/]/).includes(b));
  if (!hit) return c;
  return hit.charAt(0).toUpperCase() + hit.slice(1);
}

export const SWATCH: Record<string, string> = {
  black: "#1c1c1c", white: "#f4f4f2", olive: "#5b6236", khaki: "#b49b6b", sand: "#cbb68e",
  grey: "#8a8a8a", maroon: "#6d1f2a", teal: "#1f6f6d", brown: "#6b4429", indigo: "#2f3a63",
  silver: "#bfc3c7", red: "#b3261e", cream: "#ece2cc", yellow: "#e3b21a", carbon: "#2b2b2b",
  tan: "#a8763e", navy: "#1f2b4a", charcoal: "#3a3a3a", clear: "#dfe8ec", tinted: "#4b5560",
  brass: "#b08d3c", multi: "conic-gradient(#b3261e,#e3b21a,#1f6f6d,#1f2b4a,#b3261e)", melange: "#a3a3a3",
};

export function swatchFor(color: string): string {
  for (const w of color.toLowerCase().replace("/", " ").split(/\s+/)) {
    if (SWATCH[w]) return SWATCH[w];
  }
  return "#7a7a7a";
}

/** Which size guide applies to a product */
export function sizeGuideKey(p: Pick<Product, "category"> & Partial<Pick<Product, "sizes">>): string | null {
  switch (p.category) {
    case "Riding Jackets":
    case "Tees":
    case "Hoodies":
      return "tops";
    case "Riding Pants":
      return "bottoms";
    case "Helmets":
      return "helmets";
    case "Gloves":
      return "gloves";
    case "Boots":
      return "boots";
    default:
      return "sizes" in p && (p as Product).sizes.includes("M") ? "tops" : null;
  }
}

export function checkPincode(code: string): Pincode | null {
  return pincodes.find((p) => p.pincode === code.trim()) ?? null;
}
