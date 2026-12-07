// Proves the Python Cloud Function logic (functions/logic.py) gives the same answers
// as the TypeScript tools used by the mock assistant (web/lib/assistant/tools.ts).
// Needs the dev server running (npm --prefix web run dev).
//   node scripts/check_tool_parity.mjs
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.env.BASE ?? "http://localhost:3000";

const cases = [
  ["search_products", { category: "Gloves", gender: "women" }],
  ["search_products", { category: "Riding Jackets", waterproof: true, season: "monsoon", price_max: 9000, bike_model: "himalayan-450" }],
  ["search_products", { category: "Helmets" }],
  ["search_products", { category: "Helmets", rider_type: "touring" }],
  ["search_products", { category: "Helmets", sort: "price-asc" }],
  ["search_products", { category: "Boots", color: "Pink" }],
  ["search_products", { category: "Hoodies", gender: "men", size: "L", color: "Black" }],
  ["search_products", { category: "Riding Jackets", price_max: 5000 }],
  ["search_products", { category: "Gloves", season: "winter" }],
  ["search_products", { bike_model: "classic-350", price_max: 5000, limit: 12 }],
  ["search_products", { bike_model: "himalayan-450", rider_type: "adventure", gender: "men", price_max: 15000, limit: 12 }],
  ["search_products", { query: "waterproof touring", category: "Riding Pants" }],
  ["search_products", { category: "Tees", sort: "discount" }],
  ["search_products", { category: "Caps", sort: "new" }],
  ["search_products", { category: "Luggage", sort: "price-desc", limit: 3 }],
  ["search_products", { category: "Riding Jackets", gender: "women", price_max: 1000 }],
  ["search_catalog", { query: "gift for my brother who just got a classic 350 budget 3000", price_max: 3000, bike_model: "classic-350", gender: "men", gift: true, limit: 16 }],
  ["search_catalog", { query: "gift", gift: true }],
  ["search_catalog", { query: "something to keep my bike dry when parked" }],
  ["search_catalog", { query: "ladakh high altitude gear", limit: 10 }],
  ["search_catalog", { query: "leather heritage boots" }],
  ["get_product", { ids: ["RE-HLM-001", "RE-HLM-005"], mode: "compare" }],
  ["get_product", { ids: ["RE-JKT-002"], mode: "complete_the_kit" }],
  ["get_product", { ids: ["RE-JKT-008"], mode: "complete_the_kit" }],
  ["get_product", { ids: ["RE-ACC-002"], mode: "complete_the_kit" }],
  ["get_product", { ids: ["RE-TEE-004"], mode: "complete_the_kit" }],
  ["get_product", { mode: "bundle", goal: "high-altitude", gender: "men", size: "L", bike_model: "himalayan-450" }],
  ["get_product", { mode: "bundle", goal: "high-altitude", gender: "women", size: "M", shoe_size: "UK 5" }],
  ["get_product", { mode: "bundle", goal: "high-altitude", gender: "men", budget: 40000 }],
  ["get_product", { mode: "bundle", goal: "monsoon", gender: "men", budget: 12000 }],
  ["get_product", { mode: "bundle", goal: "city-summer", gender: "women" }],
  ["get_product", { mode: "bundle", goal: "starter" }],
  ["get_product", { ids: ["RE-HLM-002"], mode: "size_guide" }],
  ["get_product", { ids: ["RE-PRT-004"], mode: "size_guide" }],
  ["get_product", { ids: ["RE-JKT-001", "RE-NOPE-1"] }],
  ["store_info", { type: "offers" }],
  ["store_info", { type: "delivery", pincode: "452001" }],
  ["store_info", { type: "delivery", pincode: "744101" }],
  ["store_info", { type: "delivery", pincode: "999999" }],
].map(([tool, args]) => ({ tool, args }));

const ids = (list) => (list ?? []).map((p) => p.id);
function normalise(tool, args, r) {
  if (tool === "search_products" || tool === "search_catalog") return { ids: ids(r.results), total: r.total, relaxed: r.relaxed };
  if (tool === "store_info") return r.type === "offers" ? { codes: r.offers.map((o) => o.code) } : { valid: r.valid, city: r.result?.city ?? null, ok: r.result?.deliverable ?? null };
  switch (args.mode ?? "details") {
    case "bundle":
      return { items: r.bundle.items.map((i) => [i.slot, i.product.id, i.size ?? null, (i.options ?? []).map((o) => o.id)]), total: r.bundle.total, mrp: r.bundle.mrpTotal, over: r.bundle.overBudget, dropped: r.bundle.droppedSlots };
    case "size_guide":
      return { key: r.key, rows: r.guide?.rows?.length ?? 0 };
    case "complete_the_kit":
      return { base: r.base?.id ?? null, ids: ids(r.products) };
    default:
      return { ids: ids(r.products), unknown: r.unknown };
  }
}

const ts = [];
for (const c of cases) {
  const res = await fetch(`${BASE}/api/dev/tools`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) });
  if (!res.ok) throw new Error(`dev route failed: ${res.status} (is the dev server running?)`);
  ts.push(await res.json());
}
const py = JSON.parse(execFileSync("python", [join(ROOT, "functions/tests/parity_cases.py")], { input: JSON.stringify(cases), maxBuffer: 1 << 26 }).toString());

let fails = 0;
cases.forEach((c, i) => {
  const a = JSON.stringify(normalise(c.tool, c.args, ts[i]));
  const b = JSON.stringify(normalise(c.tool, c.args, py[i]));
  const ok = a === b;
  if (!ok) fails++;
  console.log(`${ok ? "SAME" : "DIFF"}  ${c.tool} ${JSON.stringify(c.args)}${ok ? "" : `\n      ts: ${a}\n      py: ${b}`}`);
});
console.log(`\n${cases.length - fails}/${cases.length} cases identical`);
process.exit(fails ? 1 : 0);
