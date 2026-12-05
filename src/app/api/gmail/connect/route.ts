import { NextRequest, NextResponse } from "next/server";
import { assertLocalMailControl, connectedMailbox, GMAIL_SCOPES, randomOAuthState, requireGoogleOAuth } from "@/lib/gmail";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    assertLocalMailControl(request);
    const mailbox = await connectedMailbox();
    if (mailbox.connected) {
      const target = new URL("/", request.url);
      target.searchParams.set("gmail", "connected");
      return NextResponse.redirect(target);
    }
    const oauth = requireGoogleOAuth();
    const state = randomOAuthState();
    const url = oauth.generateAuthUrl({ access_type: "offline", prompt: "consent", include_granted_scopes: true, scope: GMAIL_SCOPES, state, login_hint: process.env.GMAIL_ALLOWED_EMAIL });
    const response = NextResponse.redirect(url);
    response.cookies.set("gmail_oauth_state", state, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/gmail/callback", maxAge: 600 });
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not start Gmail connection." }, { status: 400 });
  }
}
