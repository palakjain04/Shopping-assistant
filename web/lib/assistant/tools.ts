/**
 * Tool layer. Same names and argument shapes as the Cloud Functions the
 * Conversational Agents playbook will call (functions/*). Hard rules (gender,
 * price, size, fitment, stock) are enforced HERE, not in the prompt.
 *
 * Every function returns plain data; blocks.ts turns it into UI.
 */
import {
  checkPincode, filterProducts, fitsBike, getBike, getProduct, offers, products, searchText,
  sizeGuideKey, sizeGuides, sortProducts,
} from "../catalog";
import { buildBundle, completeTheKit, genderOk, popularity, type BundleGoal } from "../recommend";
import type { Product, ProductFilter, SortKey } from "../types";

export interface SearchArgs {
  query?: string;
  category?: string;
  gender?: "men" | "women";
  price_min?: number;
  price_max?: number;
  size?: string;
  color?: string;
  bike_model?: string;
  rider_type?: string;
  season?: string;
  waterproof?: boolean;
  tags?: string[];
  sort?: SortKey;
  limit?: number;
}

export interface SearchResult {
  results: Product[];
  total: number;
  relaxed: string[]; // filters dropped to find close alternatives
  applied: SearchArgs;
}

function toFilter(a: SearchArgs): ProductFilter {
  return {
    category: a.category ? [a.category] : undefined,
    gender: a.gender ? [a.gender] : undefined,
    priceMin: a.price_min,
    priceMax: a.price_max,
    size: a.size ? [a.size] : undefined,
    color: a.color ? [a.color] : undefined,
    bike: a.bike_model,
    riderType: a.rider_type ? [a.rider_type] : undefined,
    season: a.season ? [a.season] : undefined,
    waterproof: a.waterproof,
    tags: a.tags,
    inStockOnly: true,
  };
}

/** Structured search with hard filters. Relaxes soft filters (never gender) when empty. */
export function search_products(args: SearchArgs): SearchResult {
  const limit = args.limit ?? 8;
  const run = (a: SearchArgs) => {
    let list = filterProducts(toFilter(a));
    if (a.query) list = rankByText(list, a.query);
    else list = sortProducts(list, a.sort ?? "bestsellers");
    if (a.sort && a.query) list = sortProducts(list, a.sort);
    return list;
  };
  let list = run(args);
  const relaxed: string[] = [];
  const order: (keyof SearchArgs)[] = ["color", "size", "season", "rider_type", "tags", "waterproof", "price_min", "price_max", "query"];
  let a = { ...args };
  for (const k of order) {
    if (list.length) break;
    if (a[k] == null) continue;
    a = { ...a, [k]: undefined };
    relaxed.push(k);
    list = run(a);
  }
  // Exact-gender items before unisex when a gender was asked for
  if (a.gender) list = [...list].sort((x, y) => Number(y.gender === a.gender) - Number(x.gender === a.gender));
  return { results: list.slice(0, limit), total: list.length, relaxed, applied: a };
}

const STOP = new Set(["for", "the", "a", "an", "and", "with", "my", "me", "i", "need", "want", "some", "show", "please", "to", "of", "in", "on", "is", "who", "just", "got", "rides", "ride", "rider"]);

function rankByText(list: Product[], query: string): Product[] {
  const terms = query.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 2 && !STOP.has(t));
  if (!terms.length) return sortProducts(list);
  const scored = list.map((p) => {
    const text = searchText(p);
    const s = terms.reduce((n, t) => n + (text.includes(t) ? 2 : text.includes(t.replace(/s$/, "")) ? 1.5 : 0), 0);
    return { p, s: s + popularity(p) * 0.15 };
  });
  return scored.sort((x, y) => y.s - x.s).map((x) => x.p);
}

/** Plain-language search (Agent Search in production). Good for vague / gift / style asks. */
export function search_catalog(args: { query: string; price_max?: number; bike_model?: string; gender?: "men" | "women"; gift?: boolean; limit?: number }): SearchResult {
  const limit = args.limit ?? 8;
  let list = products.filter((p) => p.stock > 0 && genderOk(p, args.gender));
  if (args.price_max != null) list = list.filter((p) => p.price <= args.price_max!);
  if (args.bike_model) list = list.filter((p) => fitsBike(p, args.bike_model!));
  if (args.gift) list = list.filter((p) => p.tags.includes("gift") || (p.fitment === "specific" && p.price <= (args.price_max ?? 3000)));
  const ranked = rankByText(list, args.query).sort((a, b) => {
    // bike-specific items first when a bike is named
    if (args.bike_model) return Number(b.fitment === "specific") - Number(a.fitment === "specific");
    return 0;
  });
  return { results: ranked.slice(0, limit), total: ranked.length, relaxed: [], applied: { query: args.query, price_max: args.price_max, bike_model: args.bike_model, gender: args.gender } };
}

export type ProductMode = "details" | "compare" | "complete_the_kit" | "bundle" | "size_guide";

export function get_product(args: {
  ids?: string[];
  mode?: ProductMode;
  goal?: BundleGoal;
  gender?: "men" | "women";
  size?: string;
  shoe_size?: string;
  bike_model?: string;
  budget?: number;
  product_type?: string;
}) {
  const mode = args.mode ?? "details";
  const found = (args.ids ?? []).map((id) => getProduct(id)).filter((p): p is Product => !!p);
  const unknown = (args.ids ?? []).filter((id) => !getProduct(id));
  switch (mode) {
    case "compare":
      return { mode, products: found.slice(0, 3), unknown };
    case "complete_the_kit":
      return { mode, base: found[0] ?? null, products: found[0] ? completeTheKit(found[0], 4) : [], unknown };
    case "bundle":
      return {
        mode,
        bundle: buildBundle(args.goal ?? "starter", {
          gender: args.gender, size: args.size, shoeSize: args.shoe_size, bike: args.bike_model, budget: args.budget,
        }),
      };
    case "size_guide": {
      const key = found[0] ? sizeGuideKey(found[0]) : args.product_type ?? null;
      return { mode, key, guide: key ? sizeGuides[key] ?? null : null, product: found[0] ?? null };
    }
    default:
      return { mode, products: found, unknown };
  }
}

export function store_info(args: { type: "offers" | "delivery"; pincode?: string }) {
  if (args.type === "offers") return { type: "offers" as const, offers };
  const code = (args.pincode ?? "").trim();
  if (!/^\d{6}$/.test(code)) return { type: "delivery" as const, pincode: code, valid: false, result: null };
  return { type: "delivery" as const, pincode: code, valid: true, result: checkPincode(code) };
}

export function bikeName(id?: string) {
  return id ? getBike(id)?.name ?? id : undefined;
}

/** JSON-schema style definitions (mirrored in agent/tools/*.yaml for the playbook). */
export const TOOL_SCHEMAS = {
  search_products: {
    description: "Find products with hard filters. Use for concrete requests: category, price, size, colour, gender, bike fitment, season.",
    parameters: {
      query: "string, optional free text", category: "one of the 12 categories", gender: "men | women (unisex always included)",
      price_min: "number INR", price_max: "number INR", size: "e.g. L, XL, UK 9", color: "string", bike_model: "bike id e.g. himalayan-450",
      rider_type: "touring | adventure | urban | cruiser | off-road", season: "summer | monsoon | winter | all-season", waterproof: "boolean",
      sort: "bestsellers | price-asc | price-desc | discount | new | rating",
    },
  },
  search_catalog: { description: "Plain-language search for vague, style or gift requests.", parameters: { query: "string", price_max: "number", bike_model: "bike id", gender: "men | women", gift: "boolean" } },
  get_product: { description: "Details, comparison (2-3 ids), complete-the-kit, layered bundle for a goal, or size guide.", parameters: { ids: "string[]", mode: "details | compare | complete_the_kit | bundle | size_guide", goal: "high-altitude | monsoon | city-summer | starter", size: "string", budget: "number" } },
  store_info: { description: "Demo offers or delivery check for a 6-digit pincode.", parameters: { type: "offers | delivery", pincode: "string" } },
  add_to_cart: { description: "CLIENT tool: the page adds the item and returns ok or the reason. Confirm only after ok.", parameters: { id: "string", size: "string", color: "string", qty: "number" } },
  add_to_wishlist: { description: "CLIENT tool: saves an item to the wishlist.", parameters: { id: "string" } },
} as const;
