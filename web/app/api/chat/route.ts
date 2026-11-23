import { ChatRequestSchema, type ChatEvent } from "@/lib/assistant/protocol";
import { runAssistant } from "@/lib/assistant/provider";

/** Per-session daily message limit (in memory; one Cloud Run instance is enough for a demo). */
const usage = new Map<string, { day: string; count: number }>();
const today = () => new Date().toISOString().slice(0, 10);

function overLimit(sessionId: string): boolean {
  const limit = Number(process.env.DAILY_MSG_LIMIT || 60);
  const u = usage.get(sessionId);
  const d = today();
  if (!u || u.day !== d) {
    usage.set(sessionId, { day: d, count: 1 });
    return false;
  }
  u.count += 1;
  return u.count > limit;
}

const line = (e: ChatEvent) => JSON.stringify(e) + "\n";

function single(e: ChatEvent, status = 200) {
  return new Response(line(e), { status, headers: { "Content-Type": "application/x-ndjson; charset=utf-8" } });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return single({ t: "error", message: "Bad request.", code: "bad_request" }, 400);
  }
  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) return single({ t: "error", message: "Bad request.", code: "bad_request" }, 400);
  const req = parsed.data;

  const code = process.env.ACCESS_CODE;
  if (code && req.accessCode !== code) return single({ t: "error", message: "Enter the demo access code to chat.", code: "access" }, 401);
  if (overLimit(req.sessionId)) return single({ t: "error", message: "You've reached today's message limit for this demo.", code: "limit" }, 429);

  // Only the last 10 messages go to the provider.
  req.messages = req.messages.slice(-10);

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const e of runAssistant(req)) controller.enqueue(encoder.encode(line(e)));
      } catch (err) {
        console.error("[api/chat]", err);
        controller.enqueue(encoder.encode(line({ t: "error", message: "Something went wrong on our side.", code: "server" })));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
