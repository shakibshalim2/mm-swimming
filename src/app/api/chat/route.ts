import { z } from "zod";
import { getAiConfig } from "@/lib/ai/config";
import { buildSystemPrompt } from "@/lib/ai/context";
import { AiError, streamDeepseek } from "@/lib/ai/deepseek";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/** Last few turns only: keeps each request small and cheap. */
const MAX_TURNS = 12;

const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(1000) }))
    .min(1)
    .max(40),
});

const text = (message: string, status: number) =>
  new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

/** Only our own pages may use the assistant (stops other sites spending the API balance). */
function sameSite(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** POST /api/chat { messages } -> streamed plain-text reply */
export async function POST(request: Request) {
  if (!sameSite(request)) return text("Forbidden", 403);

  const ip = await clientIp();
  if (!rateLimit(`chat:min:${ip}`, 8, 60_000) || !rateLimit(`chat:day:${ip}`, 150, 86_400_000)) {
    return text("অনেক বেশি মেসেজ পাঠানো হয়েছে। একটু পরে আবার চেষ্টা করুন।", 429);
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.messages.at(-1)?.role !== "user") return text("Invalid message", 400);

  const config = await getAiConfig();
  if (!config) return text("AI assistant এখন বন্ধ আছে।", 503);

  try {
    const stream = await streamDeepseek(
      config.apiKey,
      config.model,
      [{ role: "system", content: await buildSystemPrompt() }, ...parsed.data.messages.slice(-MAX_TURNS)],
      request.signal,
    );
    return new Response(stream.pipeThrough(new TextEncoderStream()), {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
    });
  } catch (err) {
    console.error("[chat]", err instanceof AiError ? `${err.status} ${err.message}` : err);
    return text("দুঃখিত, এই মুহূর্তে উত্তর দিতে পারছি না। WhatsApp বা ফোনে যোগাযোগ করুন।", 502);
  }
}
