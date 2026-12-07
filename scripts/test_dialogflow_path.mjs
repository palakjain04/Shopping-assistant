// Tests the PROVIDER=dialogflow path end to end against a server started with
// DIALOGFLOW_FAKE=1 (a local stand-in for the Conversational Agents API):
//   PROVIDER=dialogflow DIALOGFLOW_FAKE=1 ACCESS_CODE=demo123 node web/server.js   (or next dev)
//   BASE=http://localhost:3100 ACCESS_CODE=demo123 node scripts/test_dialogflow_path.mjs
//   (against `npm run dev`, add SKIP_PROD_ONLY=1)
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.env.BASE ?? "http://localhost:3100";
const CODE = process.env.ACCESS_CODE ?? "demo123";
const catalog = new Map(JSON.parse(readFileSync(join(ROOT, "data/products.json"), "utf8")).map((p) => [p.id, p]));
let pass = 0;
const fails = [];
const check = (name, cond, detail = "") => (cond ? pass++ : fails.push(`${name} ${detail}`));

const session = { sessionId: `df-test-${Date.now()}`, prefs: {}, ctx: { lastProductIds: [] }, cart: [] };
async function ask(text, { productId, code = CODE } = {}) {
  const res = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: session.sessionId, accessCode: code, messages: [{ role: "user", text }],
      pageContext: { path: "/", productId }, cartSummary: { count: session.cart.length, items: session.cart },
      preferences: session.prefs, context: session.ctx,
    }),
  });
  const events = (await res.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const r = { status: res.status, text: "", blocks: [], actions: [], done: null, error: null };
  for (const e of events) {
    if (e.t === "text") r.text += e.d;
    if (e.t === "block") r.blocks.push(e.block);
    if (e.t === "action") r.actions.push(e.action);
    if (e.t === "context") session.ctx = { lastProductIds: e.lastProductIds };
    if (e.t === "done") r.done = e;
    if (e.t === "error") r.error = e;
  }
  for (const a of r.actions) if (a.kind === "add_to_cart") session.cart.push({ id: a.id, size: a.size, qty: a.qty });
  console.log(`> ${text}\n  ${r.text} | [${r.blocks.map((b) => b.type).join(", ")}] ${r.done?.source ?? r.error?.code ?? ""} ${r.done?.ms ?? ""}ms`);
  return r;
}
const block = (r, type) => r.blocks.find((b) => b.type === type);
const chipsOf = (r) => block(r, "chips")?.chips ?? [];

let r = await ask("show me helmets", { code: "wrong" });
check("access code enforced (401)", r.status === 401 && r.error?.code === "access");

r = await ask("show me helmets");
check("answered by dialogflow", r.done?.source === "dialogflow");
const car = block(r, "carousel");
check("carousel of real helmets", car && car.products.length > 0 && car.products.every((p) => catalog.get(p.id)?.category === "Helmets"));
check("card prices from catalog", car && car.products.every((p) => catalog.get(p.id).price === p.price));
check("CHIPS line parsed into chips", chipsOf(r).length === 3 && chipsOf(r)[0] === "Compare the first two");
check("CHIPS line removed from text", !/CHIPS/i.test(r.text));

r = await ask("compare the first two");
check("comparison block of 2", block(r, "comparison")?.products.length === 2);

r = await ask("plan gear for Ladakh");
const b = block(r, "kit");
check("kit from tool trace, helmets first", b && b.sections.length >= 5 && b.sections[0].slot === "Helmets");
check("kit total from catalog", b && b.total === b.sections.reduce((n, s) => n + catalog.get(s.products[0].id).price, 0));

r = await ask("show me helmets");
r = await ask("add size L to my cart");
const act = r.actions.find((a) => a.kind === "add_to_cart");
check("function tool round trip -> add_to_cart action", act && catalog.get(act.id) && act.size === "L");
check("agent confirms with the catalog price", act && r.text.includes(catalog.get(act.id).price.toLocaleString("en-IN")));

r = await ask("add size L in pink to my cart");
check("server refuses a colour the product doesn't have", !r.actions.length && /invalid_color/.test(r.text));

r = await ask("wrongprice jacket please");
check("price guard adds a notice", r.blocks.some((b) => b.type === "notice"));

r = await ask("what goes with this?", { productId: "RE-JKT-002" });
const kit = block(r, "bundle");
check("page context reaches the agent", kit && /Zanskar/.test(kit.title));
check("default chips when agent gives none", chipsOf(r).length >= 2);

r = await ask("deliver to 452001?");
check("delivery block", block(r, "delivery_result")?.city === "Indore");

session.prefs = { bike: "himalayan-450", size: "L", budget: 9000 };
r = await ask("what do you remember about me?");
check("24h agent session requested", /ttl=86400/.test(r.text), r.text);
check("remembered details passed to the agent", /Himalayan 450/.test(r.text) && /"jacket_size":"L"/.test(r.text) && /9000/.test(r.text), r.text);

r = await ask("please fail now");
check("agent outage falls back to mock, no raw error", r.done?.source === "mock-fallback" && !r.error);

// The dev-only tools route must be hidden in production builds (skip with SKIP_PROD_ONLY=1 when testing `npm run dev`).
const pages = [["/", 200], ["/product/RE-JKT-001", 200], ["/shop?cat=helmets", 200], ["/brand/re-logo.avif", 200]];
if (process.env.SKIP_PROD_ONLY !== "1") pages.push(["/api/dev/tools", 404]);
for (const [path, want] of pages) {
  const res = await fetch(BASE + path, { method: path.startsWith("/api") ? "POST" : "GET", body: path.startsWith("/api") ? "{}" : undefined });
  check(`GET ${path} -> ${want}`, res.status === want, `(got ${res.status})`);
}

console.log(`\n${pass} passed, ${fails.length} failed`);
fails.forEach((f) => console.log("FAIL", f));
process.exit(fails.length ? 1 : 0);
