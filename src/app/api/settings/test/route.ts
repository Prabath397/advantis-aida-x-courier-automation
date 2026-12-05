import { NextRequest, NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { createGeminiClient } from "@/lib/ai";
import { isAuthenticatedRequest } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  if (!isAuthenticatedRequest(request)) return NextResponse.json({ error: "Sign in to use ProjectCourier." }, { status: 401 });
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

  if (process.env.AI_PROVIDER !== "gemini") return NextResponse.json({ database, ai: false, error: "Set AI_PROVIDER=gemini to test the configured AI connection." }, { status: 400 });
  const apiKey = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL;
  if (!apiKey || !model) return NextResponse.json({ database, ai: false, error: "AI_API_KEY and AI_MODEL must both be configured." }, { status: 400 });

  try {
    const client = createGeminiClient();
    const result = await client.models.generateContent({ model, contents: "Reply with the single word OK." });
    return NextResponse.json({ database, ai: Boolean(result.text), model, aiReplyReceived: Boolean(result.text) });
  } catch (error) {
    const message = process.env.NODE_ENV === "development" && error instanceof Error ? error.message : "Gemini request failed. Check the AI model and API key configuration.";
    return NextResponse.json({ database, ai: false, error: message }, { status: 502 });
  }
}


