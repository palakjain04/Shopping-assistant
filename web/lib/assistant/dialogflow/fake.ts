/**
 * DIALOGFLOW_FAKE=1: a stand-in for the Conversational Agents API so the whole
 * dialogflow path (request, tool trace parsing, function-tool round trip, price
 * guard, fallbacks) can be tested on a machine without Google Cloud.
 * Responses are shaped like real v3beta1 detectIntent responses, with tool
 * outputs wrapped in {"200": ...} and encoded as protobuf Structs.
 */
import { getProduct } from "../../catalog";
import { get_product, search_products, store_info } from "../tools";
import { jsonToStruct, structToJson, type PStruct } from "./struct";
import type { SessionsLike } from "./client";

const memory = new Map<string, string[]>(); // session -> last product ids

const toolUse = (displayName: string, input: Record<string, unknown>, output: unknown) => ({
  toolUse: {
    tool: `projects/p/locations/l/agents/a/tools/${displayName}-id`,
    displayName,
    action: displayName,
    inputActionParameters: jsonToStruct(input),
    outputActionParameters: jsonToStruct({ "200": JSON.parse(JSON.stringify(output)) }),
  },
});
const reply = (text: string, actions: unknown[] = [], extra: unknown[] = []) => [
  { queryResult: { responseMessages: [{ text: { text: [text] } }, ...extra], generativeInfo: { actionTracingInfo: { actions } } } },
] as [never];

export class FakeSessions implements SessionsLike {
  projectLocationAgentSessionPath(p: string, l: string, a: string, s: string) {
    return `projects/${p}/locations/${l}/agents/${a}/sessions/${s}`;
  }

  async detectIntent(req: Record<string, unknown>) {
    const session = String(req.session);
    const qi = req.queryInput as { text?: { text: string }; toolCallResult?: { outputParameters: PStruct } };
    if (qi.toolCallResult) {
      const out = structToJson(qi.toolCallResult.outputParameters);
      return reply(out.ok ? `Done, it's in your bag at ${"₹" + Number(out.price ?? 0).toLocaleString("en-IN")}.\nCHIPS: View bag | Keep shopping` : `I couldn't add that (${String(out.reason)}).\nCHIPS: Pick another size | View bag`);
    }
    const text = (qi.text?.text ?? "").toLowerCase();
    const qp = (req.queryParams ?? {}) as { sessionTtl?: { seconds?: number }; endUserMetadata?: PStruct };
    if (text.includes("what do you remember")) {
      const mem = qp.endUserMetadata ? structToJson(qp.endUserMetadata) : {};
      return reply(`ttl=${qp.sessionTtl?.seconds ?? 0}; remembered=${JSON.stringify((mem as { remembered?: unknown }).remembered ?? {})}
CHIPS: Show helmets | Gift ideas`);
    }
    const remember = (ids: string[]) => memory.set(session, ids);

    if (text.includes("fail")) throw new Error("simulated agent outage");
    if (text.includes("helmet")) {
      const input = { category: "Helmets" };
      const r = search_products(input);
      remember(r.results.map((p) => p.id));
      return reply(`Here are ${r.total} helmets, all certified.\nCHIPS: Compare the first two | Touring helmets | Gloves to match`, [toolUse("search_products", input, { ...r, results: r.results.map((p) => ({ id: p.id, name: p.name, price: p.price })) })]);
    }
    if (text.includes("compare")) {
      const ids = (memory.get(session) ?? ["RE-HLM-001", "RE-HLM-005"]).slice(0, 2);
      const r = get_product({ ids, mode: "compare" });
      return reply("Here's how they compare.\nCHIPS: Add the first one | What goes with it?", [toolUse("get_product", { ids, mode: "compare" }, r)]);
    }
    if (text.includes("ladakh")) {
      const input = { mode: "bundle", goal: "high-altitude", gender: "men", size: "L", bike_model: "himalayan-450" };
      const r = get_product(input as never) as { bundle: { items: { product: { id: string } }[] } };
      remember(r.bundle.items.map((i) => i.product.id));
      return reply("Here's a layered kit for Ladakh with CE armour and waterproof outer layers.\nCHIPS: Same kit under ₹30,000 | Size guide", [toolUse("get_product", input, r)]);
    }
    if (text.includes("wrongprice")) {
      const input = { category: "Riding Jackets", price_max: 9000, waterproof: true };
      const r = search_products(input);
      return reply("The Sahyadri jacket is just ₹1,234 today!\nCHIPS: Add it | Size guide", [toolUse("search_products", input, r)]);
    }
    if (text.includes("deliver")) {
      const input = { type: "delivery", pincode: "452001" };
      return reply("Yes, we deliver there.\nCHIPS: Show offers | View bag", [toolUse("store_info", input, store_info(input as never))]);
    }
    if (text.includes("add")) {
      const id = memory.get(session)?.[0] ?? "RE-JKT-001";
      const size = /\b(xl|l|m|s)\b/.exec(text)?.[1]?.toUpperCase() ?? "L";
      const color = text.includes("pink") ? "Pink" : getProduct(id)?.colors[0] ?? "Black";
      return reply("", [], [{ toolCall: { tool: "projects/p/locations/l/agents/a/tools/add_to_cart-id", action: "add_to_cart", inputParameters: jsonToStruct({ id, size, color, qty: 1 }) } }]);
    }
    if (text.includes("viewing")) {
      // echo the page context the server prefixed
      const m = /viewing product (re-[a-z]{3}-\d{3})/.exec(text);
      const input = { ids: [m?.[1]?.toUpperCase() ?? ""], mode: "complete_the_kit" };
      return reply("These go well with it.", [toolUse("get_product", input, get_product(input as never))]); // no CHIPS line on purpose
    }
    return reply("I can help with riding gear, apparel and accessories.\nCHIPS: Show helmets | Gift ideas");
  }
}
