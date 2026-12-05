import { NextRequest, NextResponse } from "next/server";
import { assertLocalMailControl, assertSameOrigin, syncInbox } from "@/lib/gmail";
import { processNewEmails, schedulePendingEmailPickups } from "@/lib/email-automation";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    assertLocalMailControl(request.url);
    assertSameOrigin(request);
    const sync = await syncInbox();
    const automation = await processNewEmails();
    const pendingPickups = await schedulePendingEmailPickups();
    return NextResponse.json({ ...sync, automation, pendingPickups });
  }
  catch (error) {
    const message = error instanceof Error ? error.message : "Gmail sync failed.";
    if (message.toLowerCase().includes("insufficient authentication scopes")) {
      return NextResponse.json({ error: "Google has not granted this saved connection permission to read mail. Click Disconnect, then Connect Gmail again and approve the Gmail read permission." }, { status: 403 });
    }
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
