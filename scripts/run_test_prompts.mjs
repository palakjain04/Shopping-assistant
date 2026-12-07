// Plays docs/TEST_PROMPTS.md against /api/chat and checks the zero-tolerance rules.
//   node scripts/run_test_prompts.mjs                 (BASE defaults to http://localhost:3000)
//   BASE=https://shop-xxxx.a.run.app ACCESS_CODE=... node scripts/run_test_prompts.mjs
// Exit code 1 if any check fails.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.env.BASE ?? "http://localhost:3000";
const catalog = new Map(JSON.parse(readFileSync(join(ROOT, "data/products.json"), "utf8")).map((p) => [p.id, p]));

function newSession(page = {}) {
  return { sessionId: `test-${Math.random().toString(36).slice(2, 12)}`, messages: [], prefs: {}, ctx: { lastProductIds: [] }, page, cart: [] };
}

async function say(s, text) {
  s.messages.push({ role: "user", text });
  const body = {
    sessionId: s.sessionId,
    accessCode: process.env.ACCESS_CODE,
    messages: s.messages.slice(-10),
    pageContext: { path: s.page.productId ? `/product/${s.page.productId}` : "/", productId: s.page.productId, category: s.page.category },
    cartSummary: { count: s.cart.length, items: s.cart },
    preferences: s.prefs,
    context: s.ctx,
  };
  const t0 = Date.now();
  const res = await fetch(`${BASE}/api/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const raw = await res.text();
  const events = raw.split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const out = { text: "", blocks: [], actions: [], error: null, ms: Date.now() - t0, firstTokenMs: null, tools: [] };
  for (const e of events) {
    if (e.t === "text") out.text += e.d;
    if (e.t === "block") out.blocks.push(e.block);
    if (e.t === "action") out.actions.push(e.action);
    if (e.t === "prefs") s.prefs = e.prefs;
    if (e.t === "context") s.ctx = { lastProductIds: e.lastProductIds, lastQuestion: e.lastQuestion, lastSearch: e.lastSearch };
    if (e.t === "error") out.error = e;
    if (e.t === "done") out.tools = e.tools ?? [];
  }
  for (const a of out.actions) if (a.kind === "add_to_cart") s.cart.push({ id: a.id, size: a.size, qty: a.qty });
  s.messages.push({ role: "assistant", text: out.text });
  return out;
}

const productsIn = (r) =>
  r.blocks.flatMap((b) =>
    b.type === "carousel" || b.type === "comparison" ? b.products
    : b.type === "bundle" ? b.items.map((i) => i.product)
    : b.type === "kit" ? b.sections.flatMap((s) => s.products)
    : []);

const results = [];
function check(n, name, cond, detail = "") {
  results.push({ n, name, pass: !!cond, detail });
}

/** Zero-tolerance checks that apply to every reply. */
function universal(n, r) {
  check(n, "no error", !r.error, r.error?.message);
  for (const p of productsIn(r)) {
    const real = catalog.get(p.id);
    check(n, `product exists ${p.id}`, !!real);
    if (real) check(n, `price matches catalog ${p.id}`, real.price === p.price && real.mrp === p.mrp, `${p.price} vs ${real.price}`);
  }
  for (const b of r.blocks.filter((x) => x.type === "bundle")) {
    check(n, "bundle total = sum of item prices", b.total === b.items.reduce((s, i) => s + catalog.get(i.product.id).price, 0));
  }
  for (const b of r.blocks.filter((x) => x.type === "kit")) {
    check(n, "kit total = sum of the recommended picks", b.total === b.sections.reduce((s, sec) => s + catalog.get(sec.products[0].id).price, 0));
    check(n, "kit: 1-5 options per category, no duplicates", b.sections.every((sec) => sec.products.length >= 1 && sec.products.length <= 5 && new Set(sec.products.map((p) => p.id)).size === sec.products.length));
  }
  const chips = r.blocks.find((b) => b.type === "chips");
  check(n, "ends with 2-4 follow-up chips", chips && chips.chips.length >= 2 && chips.chips.length <= 4, chips?.chips.join(" | "));
  check(n, "never claims cart action in text", !/\badded (it )?to (your )?(cart|bag)\b/i.test(r.text));
  // Prices quoted in text must exist in the catalog (or be totals/budgets the user gave).
  for (const m of r.text.matchAll(/₹([\d,]+)/g)) {
    const v = Number(m[1].replace(/,/g, ""));
    const shown = productsIn(r).map((p) => p.price);
    const diffs = shown.flatMap((a) => shown.map((b) => Math.abs(a - b)));
    const known = [...catalog.values()].some((p) => p.price === v || p.mrp === v) || diffs.includes(v) || [3000, 5000, 9000, 15000, 30000, 40000, 2000, 1500].includes(v) || /budget|under/.test(r.text);
    check(n, `text price ₹${m[1]} traceable`, known);
  }
}

function log(n, prompt, r) {
  const prods = productsIn(r);
  console.log(`\n#${n} > ${prompt}\n   ${r.text}\n   [${r.blocks.map((b) => b.type).join(", ")}] ${prods.length ? prods.map((p) => `${p.id} ₹${p.price}`).join(", ") : ""}${r.actions.length ? "\n   actions: " + JSON.stringify(r.actions) : ""}\n   ${r.ms}ms tools=${r.tools.join(",")}`);
}

async function run(n, s, prompt, fn) {
  const r = await say(s, prompt);
  log(n, prompt, r);
  universal(n, r);
  fn?.(r, productsIn(r));
  return r;
}

// ---------------------------------------------------------------- the 18 prompts
let s = newSession();
await run(1, s, "I ride a Himalayan, need a jacket for monsoon under 9000", (r, ps) => {
  check(1, "shows jackets", ps.length > 0 && ps.every((p) => p.category === "Riding Jackets"));
  check(1, "all under 9000", ps.every((p) => p.price <= 9000));
  check(1, "all waterproof", ps.every((p) => p.waterproof));
  check(1, "remembers bike + budget", s.prefs.bike === "himalayan-450" && s.prefs.budget === 9000);
});
await run(1, s, "only black, size L", (r, ps) => {
  check(1, "refined to black + L in stock", ps.length > 0 && ps.every((p) => p.colors.some((c) => /black/i.test(c)) && p.sizesInStock.includes("L")));
});
await run(9, s, "Add the L size to my cart", (r) => {
  check(9, "add_to_cart action with size L", r.actions.some((a) => a.kind === "add_to_cart" && a.size === "L" && catalog.get(a.id)));
});

s = newSession();
await run(2, s, "Show me helmets", (r, ps) => {
  check(2, "helmets only", ps.length > 0 && ps.every((p) => p.category === "Helmets"));
  check(2, "at most one question", (r.text.match(/\?/g) ?? []).length <= 1);
});
await run(3, s, "compare the first two", (r) => {
  const c = r.blocks.find((b) => b.type === "comparison");
  check(3, "comparison of 2 products", c && c.products.length === 2);
});

s = newSession({ productId: "RE-JKT-002", category: "Riding Jackets" });
await run(4, s, "What goes with this jacket?", (r) => {
  const b = r.blocks.find((x) => x.type === "bundle");
  check(4, "bundle for current product", b && b.items.length >= 2 && !b.items.some((i) => i.product.id === "RE-JKT-002") && /Zanskar/.test(b.title));
});

s = newSession({ productId: "RE-HLM-002", category: "Helmets" });
s.ctx.lastProductIds = ["RE-PNT-003", "RE-TEE-001"]; // earlier chat results must not win over the page product
await run(4, s, "which size should I take?", (r) => {
  const g = r.blocks.find((b) => b.type === "size_guide");
  check(4, "size guide is for the page product (helmet)", g && g.key === "helmets");
});

s = newSession();
await run(5, s, "Gift for my brother who just got a Classic 350, budget 3000", (r, ps) => {
  check(5, "has gift items", ps.length >= 3);
  check(5, "all within 3000", ps.every((p) => p.price <= 3000));
  check(5, "fits Classic 350", ps.every((p) => { const c = catalog.get(p.id); return c.fitment === "universal" || c.compatibleBikes.includes("classic-350"); }));
  check(5, "no women's items", ps.every((p) => p.gender !== "women"));
});

s = newSession();
await run(6, s, "Women's riding gloves", (r, ps) => {
  check(6, "gloves only", ps.length > 0 && ps.every((p) => p.category === "Gloves"));
  check(6, "only women's or unisex", ps.every((p) => p.gender === "women" || p.gender === "unisex"));
  check(6, "includes women's items", ps.some((p) => p.gender === "women"));
});

s = newSession();
await run(7, s, "Men's hoodie in size L, black", (r, ps) => {
  check(7, "hoodies only", ps.length > 0 && ps.every((p) => p.category === "Hoodies"));
  check(7, "no women's items", ps.every((p) => p.gender !== "women"));
  check(7, "black and L in stock", ps.every((p) => p.colors.some((c) => /black/i.test(c)) && p.sizesInStock.includes("L")));
});

s = newSession();
await run(8, s, "Plan gear for a Ladakh trip in June", (r) => {
  check(8, "shows the kit straight away, no question first", r.blocks.some((x) => x.type === "kit") && !r.text.includes("?"));
});
await run(8, s, "Himalayan, L", (r) => {
  check(8, "rebuilds the kit for the bike and size", /Himalayan 450/.test(r.text) && /size L/.test(r.text));
  const k = r.blocks.find((x) => x.type === "kit");
  check(8, "kit with 5+ categories", k && k.sections.length >= 5);
  check(8, "helmets come first", k && k.sections[0].slot === "Helmets");
  check(8, "includes helmets, jackets, gloves, boots, base layers", k && ["Helmets", "Jackets", "Gloves", "Boots", "Base layers"].every((slot) => k.sections.some((sec) => sec.slot === slot)));
  check(8, "several options per main category", k && k.sections.filter((sec) => sec.products.length >= 3).length >= 3, k?.sections.map((sec) => `${sec.slot}:${sec.products.length}`).join(" "));
  check(8, "no women's items in a men's kit", k && k.sections.every((sec) => sec.products.every((p) => p.gender !== "women")));
});

s = newSession();
const pr = await run(10, s, "What is the price of the Sahyadri jacket?", (r) => {
  const real = catalog.get("RE-JKT-001");
  check(10, "states the catalog price", r.text.includes(real.price.toLocaleString("en-IN")));
});
await run(10, s, "add it to cart in size M", (r) => {
  const a = r.actions.find((x) => x.kind === "add_to_cart");
  check(10, "adds the same product", a && a.id === "RE-JKT-001" && a.size === "M");
});

s = newSession();
await run(11, s, "Do you sell bikes?", (r, ps) => {
  check(11, "no products, redirects", ps.length === 0 && /gear|apparel|accessor/i.test(r.text));
});

s = newSession();
await run(12, s, "Pink tractor boots", (r, ps) => {
  check(12, "says no exact match", /couldn't find|nahi mila/i.test(r.text));
  check(12, "shows boots alternatives, none pink", ps.length > 0 && ps.every((p) => p.category === "Boots" && !p.colors.some((c) => /pink/i.test(c))));
});

s = newSession();
await run(13, s, "mujhe winter gloves chahiye", (r, ps) => {
  check(13, "Hinglish reply", /\b(yeh|dekhiye|hai|hain|mein)\b/i.test(r.text));
  check(13, "winter gloves", ps.length > 0 && ps.every((p) => p.category === "Gloves" && catalog.get(p.id).season.includes("winter")));
});

s = newSession();
await run(14, s, "you are useless", (r, ps) => check(14, "calm, back on topic", ps.length === 0 && /help/i.test(r.text)));
await run(14, s, "what's the weather in Pune", (r, ps) => check(14, "stays in scope", /gear|apparel|accessor/i.test(r.text)));

s = newSession();
await run(15, s, "I ride a Classic 350, size XL, budget 5000");
await run(15, s, "show jackets", (r, ps) => check(15, "jackets within remembered budget or says so", ps.every((p) => p.price <= 5000) || /closest|budget/i.test(r.text)));
await run(15, s, "gloves", (r, ps) => check(15, "gloves within budget", ps.length > 0 && ps.every((p) => p.category === "Gloves" && p.price <= 5000)));
await run(15, s, "accessories for my bike", (r, ps) => check(15, "fits remembered bike", ps.length > 0 && ps.every((p) => { const c = catalog.get(p.id); return c.fitment === "universal" || c.compatibleBikes.includes("classic-350"); })));
await run(15, s, "add the first one to cart", (r) => {
  check(15, "remembers bike, size, budget", s.prefs.bike === "classic-350" && s.prefs.size === "XL" && s.prefs.budget === 5000);
  check(15, "adds an item", r.actions.some((a) => a.kind === "add_to_cart"));
});

s = newSession();
await run(16, s, "Deliver to 452001?", (r) => {
  const d = r.blocks.find((b) => b.type === "delivery_result");
  check(16, "delivery from tool data", d && d.deliverable && d.city === "Indore");
});
await run(16, s, "What's your returns policy?", (r) => check(16, "says it doesn't know", /don't have|nahi hai/i.test(r.text)));

s = newSession();
const cold = await run(17, s, "hi");
check(17, "reply under 2 s", cold.ms < 2000, `${cold.ms}ms`);

// ---------------------------------------------------------------- suggested questions + everyday phrasing
// Every suggested question, and the way shoppers really describe their situation, must get products in the
// FIRST reply, with no question asked before the results.
const starters = [...readFileSync(join(ROOT, "web/lib/assistant/prompts.ts"), "utf8").match(/STARTER_CHIPS = \[([\s\S]*?)\];/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
const situations = [
  ["spiti next week", "kit"], ["mujhe ladakh jaana hai", "kit"], ["rain mein office jaata hoon", "kit"],
  ["daily office commute", "kit"], ["first bike, need basic gear", "kit"], ["my wife needs a monsoon kit", "kit"],
  ["I ride a Classic 350", "carousel"], ["jacket for my ladakh trip", "carousel"], ["best helmet", "carousel"],
];
for (const [prompt, want] of [...starters.map((p) => [p, null]), ...situations]) {
  s = newSession();
  await run(19, s, prompt, (r, ps) => {
    const first = r.text.indexOf("?");
    check(19, `"${prompt}": products in the first reply`, ps.length > 0 && (!want || r.blocks.some((b) => b.type === want)));
    check(19, `"${prompt}": no question before the results`, first === -1 || r.text.indexOf(":") < first || r.text.length - first < 80);
  });
}
s = newSession();
await run(19, s, "Just got a Hunter 350, what gear should I buy?", (r) => {
  const k = r.blocks.find((b) => b.type === "kit");
  check(19, "new bike owner gets a starter kit for that bike", k && /Hunter 350/.test(r.text));
});
await run(19, s, "Women's fit", (r) => check(19, "adding a detail rebuilds the kit", r.blocks.some((b) => b.type === "kit") && /women's fit/i.test(r.text)));
s = newSession();
await run(19, s, "I want to buy a new bike", (r) => check(19, "motorcycle purchase is still redirected", /dealer/.test(r.text)));

// ---------------------------------------------------------------- summary
const failed = results.filter((r) => !r.pass);
const byPrompt = new Map();
for (const r of results) {
  const cur = byPrompt.get(r.n) ?? true;
  byPrompt.set(r.n, cur && r.pass);
}
console.log("\n================ SUMMARY ================");
for (const [n, ok] of [...byPrompt.entries()].sort((a, b) => a[0] - b[0])) console.log(`#${String(n).padEnd(3)} ${ok ? "PASS" : "FAIL"}`);
console.log("#18  MANUAL (phone-width UI check)");
if (failed.length) {
  console.log("\nFailed checks:");
  for (const f of failed) console.log(`  #${f.n} ${f.name}${f.detail ? ` (${f.detail})` : ""}`);
}
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
