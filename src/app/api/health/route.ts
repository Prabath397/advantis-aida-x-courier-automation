import { NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";

export const runtime = "nodejs";

export async function GET() {
  let database: "connected" | "not_configured" | "error" = "not_configured";
  try {
    await connectDatabase();
    database = "connected";
  } catch {
    database = process.env.MONGODB_URI ? "error" : "not_configured";
  }
  return NextResponse.json({ database, aiProvider: process.env.AI_PROVIDER || "not_configured", aiConfigured: Boolean(process.env.AI_API_KEY && process.env.AI_MODEL), gmailConfigured: Boolean(process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET) });
}

