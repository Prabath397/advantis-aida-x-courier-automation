import { NextRequest, NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { createGeminiClient } from "@/lib/ai";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });

  let database = false;
  try {
    await connectDatabase();
    database = true;
  } catch (error) {
    const message = process.env.NODE_ENV === "development" && error instanceof Error ? error.message : "MongoDB connection failed. Check Atlas network access and server configuration.";
    return NextResponse.json({ database, ai: null, error: message }, { status: 503 });
  }

  const provider = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  const apiKey = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL;
  if (!apiKey || !model) return NextResponse.json({ database, ai: false, aiProvider: provider, error: "AI_API_KEY and AI_MODEL must both be configured." }, { status: 400 });

  try {
    if (provider === "openrouter") {
      const baseUrl = (process.env.AI_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/+$/, "");
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({ model, messages: [{ role: "user", content: "Reply with the single word OK." }], max_tokens: 10 }),
      });
      const result = await response.json().catch(() => null) as { error?: { message?: string }; choices?: Array<{ message?: { content?: string | null } }> } | null;
      if (!response.ok) throw new Error(`OpenRouter request failed (${response.status}): ${result?.error?.message || "No error details returned."}`);
      const reply = result?.choices?.[0]?.message?.content || "";
      return NextResponse.json({ database, ai: Boolean(reply), aiProvider: provider, model, aiReplyReceived: Boolean(reply) });
    }
    if (provider !== "gemini") return NextResponse.json({ database, ai: false, aiProvider: provider, error: `Unsupported AI_PROVIDER: ${provider}` }, { status: 400 });
    const client = createGeminiClient();
    const result = await client.models.generateContent({ model, contents: "Reply with the single word OK." });
    return NextResponse.json({ database, ai: Boolean(result.text), aiProvider: provider, model, aiReplyReceived: Boolean(result.text) });
  } catch (error) {
    const message = process.env.NODE_ENV === "development" && error instanceof Error ? error.message : "AI provider request failed. Check the provider, model, and API key configuration.";
    return NextResponse.json({ database, ai: false, aiProvider: provider, error: message }, { status: 502 });
  }
}


