import { NextRequest, NextResponse } from "next/server";
import { assertLocalMailControl, assertSameOrigin, connectedMailbox, disconnectMailbox } from "@/lib/gmail";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try { assertLocalMailControl(request.url); return NextResponse.json(await connectedMailbox()); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not read Gmail status." }, { status: 503 }); }
}

export async function DELETE(request: NextRequest) {
  try { assertLocalMailControl(request.url); assertSameOrigin(request); await disconnectMailbox(); return NextResponse.json({ disconnected: true }); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not disconnect Gmail." }, { status: 400 }); }
}
