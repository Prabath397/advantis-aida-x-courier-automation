import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectedMailbox, syncInbox } from "@/lib/gmail";
import { processNewEmails, schedulePendingEmailPickups } from "@/lib/email-automation";

export const runtime = "nodejs";
export const maxDuration = 60;

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  if (!secret || !supplied) return false;
  const expectedBytes = Buffer.from(secret);
  const suppliedBytes = Buffer.from(supplied);
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes);
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized cron request." }, { status: 401 });
  try {
    const mailbox = await connectedMailbox();
    const sync = mailbox.connected ? await syncInbox() : { added: 0, query: null };
    const automation = mailbox.connected ? await processNewEmails() : { processed: 0, skipped: true, message: "Gmail is not connected." };
    const pendingPickups = await schedulePendingEmailPickups();
    return NextResponse.json({ ok: true, mailbox: mailbox.connected, sync, automation, pendingPickups });
  } catch (error) {
    console.error("Scheduled Gmail automation failed.", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Scheduled email processing failed. Check Vercel function logs." }, { status: 502 });
  }
}

export const POST = GET;
