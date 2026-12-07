// Sends every phrase in data/popular_searches.json to the assistant and checks that each
// one gets products (not "I'm not sure I follow"). Run after editing the list.
//   node scripts/check_popular_searches.mjs            (BASE defaults to http://localhost:3000)
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.env.BASE ?? "http://localhost:3000";
const { searches } = JSON.parse(readFileSync(join(ROOT, "data/popular_searches.json"), "utf8"));

let fails = 0;
for (const q of searches) {
  const res = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: `popular-${Math.random().toString(36).slice(2, 10)}`, accessCode: process.env.ACCESS_CODE,
      messages: [{ role: "user", text: q }], pageContext: { path: "/" }, cartSummary: { count: 0, items: [] },
      preferences: {}, context: { lastProductIds: [] },
    }),
  });
  const events = (await res.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const text = events.filter((e) => e.t === "text").map((e) => e.d).join("");
  const blocks = events.filter((e) => e.t === "block").map((e) => e.block);
  const n = blocks.reduce((k, b) => k + (b.products?.length ?? 0) + (b.sections?.reduce((m, s) => m + s.products.length, 0) ?? 0), 0);
  const asks = blocks.some((b) => b.type === "chips") && /\?\s*$/.test(text);
  const ok = n > 0 || asks; // products, or one clarifying question (e.g. trip kits ask bike/size first)
  if (!ok) fails++;
  console.log(`${ok ? "OK  " : "FAIL"} ${q.padEnd(26)} ${n} products  ${text.slice(0, 80)}`);
}
console.log(`\n${searches.length - fails}/${searches.length} popular searches answered with products or one question`);
process.exit(fails ? 1 : 0);
