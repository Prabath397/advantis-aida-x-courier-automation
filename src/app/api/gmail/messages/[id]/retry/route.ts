import { NextRequest, NextResponse } from "next/server";
import { assertLocalMailControl, assertSameOrigin } from "@/lib/gmail";
import { retryFailedEmail } from "@/lib/email-automation";

export const runtime = "nodejs";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertLocalMailControl(request);
    assertSameOrigin(request);
    const { id } = await context.params;
    if (!/^[a-f\d]{24}$/i.test(id)) return NextResponse.json({ error: "Invalid message ID." }, { status: 400 });
    const result = await retryFailedEmail(id);
    return NextResponse.json({ ...result, message: result.status === "retry_wait" ? "The AI provider is still busy. ProjectCourier will retry automatically." : `Retry finished: ${result.status}.` });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not retry email processing.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
