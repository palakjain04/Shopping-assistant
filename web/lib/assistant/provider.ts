/**
 * The ONLY place that talks to a model / agent. Everything else goes through runAssistant().
 *
 *   PROVIDER=mock        rule-based answers from /data (default, no cloud calls)
 *   PROVIDER=dialogflow  Conversational Agents agent on Google Cloud
 *                        (DIALOGFLOW_FAKE=1 swaps in a local stand-in for testing)
 *
 * If the agent fails before answering, the shopper still gets an answer from the
 * mock provider (logged), so the demo never shows a raw error.
 */
import "server-only";
import type { ChatEvent, ChatRequest } from "./protocol";
import { mockReply } from "./mock/respond";
import { dialogflowConfigured, runDialogflow } from "./dialogflow/client";

export type ProviderName = "mock" | "dialogflow";

export function providerName(): ProviderName {
  return process.env.PROVIDER === "dialogflow" ? "dialogflow" : "mock";
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function* runAssistant(req: ChatRequest): AsyncGenerator<ChatEvent> {
  const started = Date.now();
  if (providerName() === "dialogflow") {
    if (!dialogflowConfigured()) {
      console.warn("[assistant] PROVIDER=dialogflow but PROJECT_ID / AGENT_ID missing; using mock");
    } else {
      let yielded = false;
      try {
        for await (const e of runDialogflow(req)) {
          yielded = true;
          yield e;
        }
        return;
      } catch (err) {
        console.error(`[assistant] dialogflow failed after ${Date.now() - started}ms: ${(err as Error).message}`);
        if (yielded) {
          yield { t: "error", message: "The reply was interrupted.", code: "agent" };
          return;
        }
        // fall through to mock
      }
    }
  }
  yield* streamMock(req, started, providerName() === "dialogflow");
}

async function* streamMock(req: ChatRequest, started: number, isFallback: boolean): AsyncGenerator<ChatEvent> {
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
  const source = isFallback ? "mock-fallback" : "mock";
  if (process.env.NODE_ENV !== "production" || isFallback) console.info(`[assistant] ${source} answered in ${Date.now() - started}ms tools=${r.tools.join(",") || "none"}`);
  yield { t: "done", source, ms: Date.now() - started, tools: r.tools };
}
