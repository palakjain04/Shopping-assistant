/**
 * Search suggestions for the chat box and the site search.
 * Order: popular searches (data/popular_searches.json) first, then categories,
 * "<bike> accessories", then product names. Pure and fast: runs on every keystroke.
 */
import popular from "@data/popular_searches.json";
import { bikes, CATEGORY_ORDER, products } from "./catalog";

export const POPULAR_SEARCHES: string[] = popular.searches;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();

const EXTRA: string[] = [
  ...CATEGORY_ORDER.map((c) => c.toLowerCase()),
  ...bikes.map((b) => `${b.name.toLowerCase()} accessories`),
];
const NAMES: string[] = products.map((p) => p.name);

/** Up to `max` suggestions for what the shopper has typed so far. */
export function suggest(input: string, max = 6): string[] {
  const q = norm(input);
  if (!q) return POPULAR_SEARCHES.slice(0, max);
  const words = q.split(" ");
  const matches = (s: string) => {
    const t = norm(s);
    // every typed word must start a word in the suggestion ("rid jac" -> "riding jacket")
    return words.every((w) => t.split(" ").some((tw) => tw.startsWith(w)));
  };
  const out: string[] = [];
  const push = (s: string) => {
    if (out.length < max && norm(s) !== q && !out.some((x) => norm(x) === norm(s))) out.push(s);
  };
  // popular searches that start with the query rank highest, then other popular matches
  POPULAR_SEARCHES.filter((s) => norm(s).startsWith(q)).forEach(push);
  POPULAR_SEARCHES.filter(matches).forEach(push);
  EXTRA.filter(matches).forEach(push);
  NAMES.filter(matches).forEach(push);
  return out;
}
