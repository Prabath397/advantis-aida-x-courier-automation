import { NextRequest, NextResponse } from "next/server";
import { connectDatabase } from "@/lib/mongodb";
import { assertLocalMailControl, encryptRefreshToken, requireGoogleOAuth } from "@/lib/gmail";
import { GmailConnection } from "@/models";
import { google } from "googleapis";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const target = new URL("/", request.url);
  const response = (status: string) => { target.searchParams.set("gmail", status); const result = NextResponse.redirect(target); result.cookies.delete("gmail_oauth_state"); return result; };
  try {
    assertLocalMailControl(request.url);
    const state = request.nextUrl.searchParams.get("state");
    if (!state || state !== request.cookies.get("gmail_oauth_state")?.value) return response("state-error");
    if (request.nextUrl.searchParams.has("error")) return response("cancelled");
    const code = request.nextUrl.searchParams.get("code");
    if (!code) return response("code-error");
    const oauth = requireGoogleOAuth();
    const { tokens } = await oauth.getToken(code);
    if (!tokens.refresh_token) return response("token-error");
    oauth.setCredentials(tokens);
    const profile = await google.oauth2({ version: "v2", auth: oauth }).userinfo.get();
    const mailbox = profile.data.email?.toLowerCase();
    const allowed = process.env.GMAIL_ALLOWED_EMAIL?.toLowerCase();
    if (!mailbox || (allowed && mailbox !== allowed)) {
      await oauth.revokeToken(tokens.refresh_token).catch(() => undefined);
      return response("account-error");
    }
    await connectDatabase();
    const encrypted = encryptRefreshToken(tokens.refresh_token);
    await GmailConnection.deleteMany({});
    await GmailConnection.create({ mailbox, ...encrypted, connectedAt: new Date() });
    return response("connected");
  } catch {
    return response("connection-error");
  }
}
