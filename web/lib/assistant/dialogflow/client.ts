/**
 * PROVIDER=dialogflow: talks to the Conversational Agents playbook agent.
 *
 * One shopper message = one detectIntent call (v3beta1, which returns the tool
 * trace). If the agent calls a FUNCTION tool (add_to_cart / add_to_wishlist), we
 * check it against the catalog, tell the browser to do it, send the result back
 * with a second detectIntent, and so on (max 3 rounds).
 */
import "server-only";
import { getBike, getProduct } from "../../catalog";
import type { ChatEvent, ChatRequest, ClientAction } from "../protocol";
import { jsonToStruct, structToJson, unwrapToolOutput, type PStruct } from "./struct";
import { translateTurn, type ToolTrace } from "./translate";

/* Minimal shapes of the v3beta1 request/response we use (keeps us decoupled from generated types). */
interface ToolUse { tool?: string | null; displayName?: string | null; action?: string | null; inputActionParameters?: PStruct | null; outputActionParameters?: PStruct | null }
interface DetectResponse {
  queryResult?: {
    responseMessages?: { text?: { text?: string[] | null } | null; toolCall?: { tool?: string | null; action?: string | null; inputParameters?: PStruct | null } | null }[] | null;
    generativeInfo?: { actionTracingInfo?: { actions?: { toolUse?: ToolUse | null }[] | null } | null } | null;
  } | null;
}
export interface SessionsLike {
  projectLocationAgentSessionPath(project: string, location: string, agent: string, session: string): string;
  detectIntent(request: Record<string, unknown>): Promise<[DetectResponse, ...unknown[]]>;
}

let realClient: SessionsLike | null = null;

async function getClient(location: string): Promise<SessionsLike> {
  if (process.env.DIALOGFLOW_FAKE === "1") {
    const { FakeSessions } = await import("./fake");
    return new FakeSessions();
  }
  if (!realClient) {
    const { v3beta1 } = await import("@google-cloud/dialogflow-cx");
    realClient = new v3beta1.SessionsClient({ apiEndpoint: `${location}-dialogflow.googleapis.com` }) as unknown as SessionsLike;
  }
  return realClient;
}

export function dialogflowConfigured(): boolean {
  return process.env.DIALOGFLOW_FAKE === "1" || !!(process.env.PROJECT_ID && process.env.AGENT_ID);
}

const LANG = process.env.AGENT_LANGUAGE || "en";
const shortName = (resource?: string | null) => (resource ?? "").split("/").pop() ?? "";

/** Server-side check for the add_to_cart function tool (the browser repeats it on its own cart). */
export function checkAddToCart(input: Record<string, unknown>, req: ChatRequest): { output: Record<string, unknown>; action?: ClientAction } {
  const p = getProduct(String(input.id ?? ""));
  if (!p) return { output: { ok: false, reason: "unknown_product" } };
  const inStockSizes = p.sizes.filter((s) => (p.sizeStock[s] ?? 0) > 0);
  const size = p.sizes.find((s) => s.toLowerCase() === String(input.size ?? "").toLowerCase()) ?? (p.sizes.length === 1 ? p.sizes[0] : undefined);
  if (!size) return { output: { ok: false, reason: "invalid_size", inStockSizes } };
  const color = p.colors.find((c) => c.toLowerCase() === String(input.color ?? "").toLowerCase()) ?? (input.color ? undefined : p.colors[0]);
  if (!color) return { output: { ok: false, reason: "invalid_color", colors: p.colors } };
  const qty = Math.max(1, Math.min(5, Number(input.qty ?? 1) || 1));
  const already = req.cartSummary.items.filter((i) => i.id === p.id && i.size === size).reduce((n, i) => n + i.qty, 0);
  if ((p.sizeStock[size] ?? 0) < already + qty) return { output: { ok: false, reason: "out_of_stock", inStockSizes } };
  if (already + qty > 5) return { output: { ok: false, reason: "limit" } };
  return { output: { ok: true, price: p.price, name: p.name, size, color }, action: { kind: "add_to_cart", id: p.id, size, color, qty } };
}

function contextPrefix(req: ChatRequest): string {
  const id = req.pageContext.productId;
  const p = id ? getProduct(id) : undefined;
  if (p) return `(Context: the shopper is viewing product ${p.id}, ${p.name}.) `;
  if (req.pageContext.category) return `(Context: the shopper is browsing ${req.pageContext.category}.) `;
  return "";
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Agent session lifetime. Google's default is 30 minutes after the last message; the maximum is 24 hours. */
const SESSION_TTL_SECONDS = Math.min(24, Math.max(1, Number(process.env.SESSION_TTL_HOURS || 24))) * 3600;

/** What the shopper told us before (kept on their device), passed to the agent as end-user metadata. */
function memoryFor(req: ChatRequest): Record<string, unknown> | null {
  const p = req.preferences;
  const remembered = Object.fromEntries(
    Object.entries({
      bike: p.bike ? getBike(p.bike)?.name ?? p.bike : undefined,
      jacket_size: p.size,
      shoe_size: p.shoeSize,
      budget_inr: p.budget,
      fit: p.gender,
    }).filter(([, v]) => v != null && v !== ""),
  );
  const recent = req.context.lastProductIds.slice(0, 5).map((id) => getProduct(id)?.name).filter(Boolean);
  const earlier = req.messages.filter((m) => m.role === "user").slice(0, -1).slice(-3).map((m) => m.text.slice(0, 120));
  if (!Object.keys(remembered).length && !recent.length && !earlier.length) return null;
  return {
    note: "Remembered from this shopper's earlier chat on this device. Use it; do not ask again for things listed here.",
    ...(Object.keys(remembered).length ? { remembered } : {}),
    ...(recent.length ? { recently_shown_products: recent } : {}),
    ...(earlier.length ? { earlier_questions: earlier } : {}),
  };
}

/** One detectIntent call with a quick retry for transient errors. */
async function detect(client: SessionsLike, request: Record<string, unknown>): Promise<DetectResponse> {
  try {
    const [resp] = await client.detectIntent(request);
    return resp;
  } catch (err) {
    console.warn(`[assistant] detectIntent failed, retrying once: ${(err as Error).message}`);
    await sleep(400);
    const [resp] = await client.detectIntent(request);
    return resp;
  }
}

export async function* runDialogflow(req: ChatRequest): AsyncGenerator<ChatEvent> {
  const started = Date.now();
  const project = process.env.PROJECT_ID ?? "fake-project";
  const location = process.env.AGENT_LOCATION || "asia-south1";
  const agent = process.env.AGENT_ID ?? "fake-agent";
  const client = await getClient(location);
  const session = client.projectLocationAgentSessionPath(project, location, agent, req.sessionId);
  const userText = req.messages.at(-1)?.text ?? "";

  let queryInput: Record<string, unknown> = { text: { text: contextPrefix(req) + userText }, languageCode: LANG };
  const tools: ToolTrace[] = [];
  const seen = new Set<string>();
  const texts: string[] = [];
  const actions: ClientAction[] = [];

  for (let round = 0; round < 4; round++) {
    const memory = memoryFor(req);
    const resp = await detect(client, {
      session,
      queryInput,
      queryParams: {
        sessionTtl: { seconds: SESSION_TTL_SECONDS },
        ...(memory ? { endUserMetadata: jsonToStruct(memory) } : {}),
        parameters: jsonToStruct({
          page_product_id: req.pageContext.productId ?? null,
          page_category: req.pageContext.category ?? null,
          cart_count: req.cartSummary.count,
        }),
      },
    });
    const qr = resp.queryResult ?? {};
    for (const a of qr.generativeInfo?.actionTracingInfo?.actions ?? []) {
      const u = a.toolUse;
      if (!u) continue;
      const trace: ToolTrace = {
        name: u.displayName || shortName(u.tool),
        input: structToJson(u.inputActionParameters),
        output: unwrapToolOutput(structToJson(u.outputActionParameters)),
      };
      const key = JSON.stringify([trace.name, trace.input]);
      if (!seen.has(key) && Object.keys(trace.output).length) {
        seen.add(key);
        tools.push(trace);
      }
    }
    let call: { tool?: string | null; action?: string | null; inputParameters?: PStruct | null } | null = null;
    for (const m of qr.responseMessages ?? []) {
      if (m.text?.text?.length) texts.push(m.text.text.join("\n"));
      if (m.toolCall) call = m.toolCall;
    }
    if (!call) break;
    if (round === 3) throw new Error("agent kept calling client tools");

    const input = structToJson(call.inputParameters);
    const isCart = /cart/i.test(`${call.action ?? ""} ${call.tool ?? ""}`) || "size" in input;
    let output: Record<string, unknown>;
    if (isCart) {
      const r = checkAddToCart(input, req);
      output = r.output;
      if (r.action) actions.push(r.action);
    } else {
      const ok = !!getProduct(String(input.id ?? ""));
      output = { ok };
      if (ok) actions.push({ kind: "add_to_wishlist", id: String(input.id) });
    }
    queryInput = { toolCallResult: { tool: call.tool, action: call.action, outputParameters: jsonToStruct(output) }, languageCode: LANG };
  }

  const budgetNumbers = [...userText.matchAll(/(\d[\d,]*)\s*(k)?/gi)].map((m) => Number(m[1].replace(/,/g, "")) * (m[2] ? 1000 : 1));
  const t = translateTurn(texts.join("\n"), tools, budgetNumbers);
  if (t.warnings.length) console.warn(`[assistant] dialogflow warnings: ${t.warnings.join("; ")}`);

  const words = t.text.split(/(\s+)/);
  for (let i = 0; i < words.length; i += 4) {
    yield { t: "text", d: words.slice(i, i + 4).join("") };
    await sleep(12);
  }
  for (const a of actions) yield { t: "action", action: a };
  for (const b of t.blocks) yield { t: "block", block: b };
  yield { t: "prefs", prefs: req.preferences };
  yield { t: "context", lastProductIds: t.lastProductIds.length ? t.lastProductIds : req.context.lastProductIds };
  console.info(`[assistant] dialogflow answered in ${Date.now() - started}ms tools=${tools.map((x) => x.name).join(",") || "none"}`);
  yield { t: "done", source: "dialogflow", ms: Date.now() - started, tools: tools.map((x) => x.name) };
}
