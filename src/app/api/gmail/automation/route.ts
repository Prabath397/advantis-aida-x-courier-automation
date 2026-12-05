import { NextRequest, NextResponse } from "next/server";
import { assertLocalMailControl, automationScopesReady } from "@/lib/gmail";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  try {
    assertLocalMailControl(request.url);
    const ready = await automationScopesReady();
    return NextResponse.json({ ready, message: ready ? "Gmail automation permissions are ready." : "Disconnect and reconnect Gmail, then approve read and send permissions." });
  } catch {
    return NextResponse.json({ ready: false, message: "Reconnect Gmail and approve the requested read and send permissions." });
  }
}
