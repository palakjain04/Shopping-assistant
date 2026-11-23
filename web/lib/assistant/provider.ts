/**
 * The ONLY place that talks to a model / agent. Everything else goes through runAssistant().
 *
 *   PROVIDER=mock        rule-based answers from /data (default, no cloud calls)
 *   PROVIDER=dialogflow  Conversational Agents agent on Google Cloud (wired in Milestone 5)
 *
 * If the configured provider fails, we fall back to mock and say so in the dev log.
 */
import "server-only";
import type { ChatEvent, ChatRequest } from "./protocol";
import { mockReply } from "./mock/respond";

export type ProviderName = "mock" | "dialogflow";

export function providerName(): ProviderName {
  return process.env.PROVIDER === "dialogflow" ? "dialogflow" : "mock";
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function* runAssistant(req: ChatRequest): AsyncGenerator<ChatEvent> {
  const started = Date.now();
  const provider = providerName();
  if (provider === "dialogflow") {
    try {
      // Milestone 5: detectIntent via @google-cloud/dialogflow-cx, tool trace -> blocks.
      throw new Error("Dialogflow provider not wired yet (Milestone 5)");
    } catch (err) {
      console.warn(`[assistant] dialogflow failed, falling back to mock: ${(err as Error).message}`);
    }
  }
  yield* streamMock(req, started);
}

async function* streamMock(req: ChatRequest, started: number): AsyncGenerator<ChatEvent> {
  const r = mockReply(req);
  // Stream words so the UI shows typing; first token well under 2 s.
  const words = r.text.split(/(\s+)/);
  for (let i = 0; i < words.length; i += 4) {
    yield { t: "text", d: words.slice(i, i + 4).join("") };
    await sleep(18);
  }
  for (const a of r.actions) yield { t: "action", action: a };
  for (const b of r.blocks) yield { t: "block", block: b };
  yield { t: "prefs", prefs: r.prefs };
  yield { t: "context", lastProductIds: r.context.lastProductIds, lastQuestion: r.context.lastQuestion, lastSearch: r.context.lastSearch };
  if (process.env.NODE_ENV !== "production") console.info(`[assistant] mock answered in ${Date.now() - started}ms tools=${r.tools.join(",") || "none"}`);
  yield { t: "done", source: "mock", ms: Date.now() - started, tools: r.tools };
}
