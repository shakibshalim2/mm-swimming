import "server-only";

// Override only for local testing against a mock server
const ENDPOINT = process.env.DEEPSEEK_API_URL || "https://api.deepseek.com/chat/completions";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export class AiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** Plain-language reason for DeepSeek error codes (shown in admin, logged on the server). */
function explain(status: number): string {
  if (status === 401) return "DeepSeek API key সঠিক নয়";
  if (status === 402) return "DeepSeek account-এ balance নেই, top up করুন";
  if (status === 429) return "DeepSeek rate limit — একটু পরে চেষ্টা করুন";
  if (status === 400 || status === 422) return "DeepSeek request ঠিক নেই (model নাম চেক করুন)";
  return `DeepSeek server সমস্যা (${status})`;
}

async function call(apiKey: string, body: object, signal?: AbortSignal) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
    signal: signal ?? AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new AiError(explain(res.status), res.status);
  return res;
}

/** Short non-streaming call, used by the admin "Test" button. */
export async function testDeepseek(apiKey: string, model: string): Promise<string> {
  const res = await call(apiKey, {
    model,
    messages: [{ role: "user", content: "Reply with the single word: OK" }],
    max_tokens: 5,
    thinking: { type: "disabled" },
  });
  const data = (await res.json()) as { model?: string };
  return data.model ?? model;
}

/**
 * Streams the reply as plain text chunks.
 * DeepSeek sends Server-Sent Events: `data: {json}` lines ending with `data: [DONE]`.
 */
export async function streamDeepseek(apiKey: string, model: string, messages: ChatMessage[], signal: AbortSignal) {
  const res = await call(
    apiKey,
    { model, messages, stream: true, max_tokens: 700, temperature: 0.4, thinking: { type: "disabled" } },
    signal,
  );
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  return new ReadableStream<string>({
    async pull(controller) {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) return controller.close();
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        let sent = false;
        for (const line of lines) {
          const data = line.startsWith("data:") ? line.slice(5).trim() : "";
          if (!data) continue;
          if (data === "[DONE]") return controller.close();
          try {
            const text = JSON.parse(data).choices?.[0]?.delta?.content;
            if (text) {
              controller.enqueue(text);
              sent = true;
            }
          } catch {
            // ignore keep-alive or partial lines
          }
        }
        if (sent) return;
      }
    },
    cancel() {
      reader.cancel().catch(() => {});
    },
  });
}

/** One full (non-streaming) answer, used for the admin AI reports. */
export async function completeDeepseek(apiKey: string, model: string, messages: ChatMessage[], maxTokens = 1200): Promise<string> {
  const res = await call(
    apiKey,
    { model, messages, max_tokens: maxTokens, temperature: 0.3, thinking: { type: "disabled" } },
    AbortSignal.timeout(90_000),
  );
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new AiError("DeepSeek কোনো উত্তর দেয়নি", 502);
  return text;
}
