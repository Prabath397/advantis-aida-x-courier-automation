import { NextRequest, NextResponse } from "next/server";
import { assertLocalMailControl, assertSameOrigin } from "@/lib/gmail";
import { classifyEmail } from "@/lib/email-automation";
import { connectDatabase } from "@/lib/mongodb";
import { Email, EmailAnalysis } from "@/models";

export const runtime = "nodejs";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertLocalMailControl(request);
    assertSameOrigin(request);
    const body = await request.json().catch(() => ({}));
    if (body.consent !== true) return NextResponse.json({ error: "Confirm authorization to send this email to the configured AI provider before analysis." }, { status: 400 });
    if (!process.env.AI_PROVIDER || !process.env.AI_API_KEY || !process.env.AI_MODEL) return NextResponse.json({ error: "Configure AI_PROVIDER, AI_API_KEY, and AI_MODEL first." }, { status: 503 });
    await connectDatabase();
    const { id } = await context.params;
    if (!/^[a-f\d]{24}$/i.test(id)) return NextResponse.json({ error: "Invalid message ID." }, { status: 400 });
    const email = await Email.findOne({ _id: id, demo: false }).lean() as unknown as { _id: unknown; from?: string; subject?: string; bodyText?: string; receivedAt?: Date } | null;
    if (!email) return NextResponse.json({ error: "Email not found." }, { status: 404 });
    const parsed = await classifyEmail(email);
    const analysis = await EmailAnalysis.findOneAndUpdate({ emailId: email._id }, { $set: { emailId: email._id, intent: parsed.intent, extraction: parsed, missingFields: parsed.missingFields, ambiguities: parsed.ambiguities, model: process.env.AI_MODEL } }, { upsert: true, new: true });
    await Email.updateOne({ _id: email._id }, { $set: { status: "analyzed" } });
    return NextResponse.json({ analysis });
  } catch (error) {
    const message = process.env.NODE_ENV === "development" && error instanceof Error ? error.message : "Email analysis failed. Check MongoDB and AI provider configuration.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
