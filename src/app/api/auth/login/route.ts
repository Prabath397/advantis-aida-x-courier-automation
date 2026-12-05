import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

export const runtime = "nodejs";

function matches(candidate: string, expected: string) {
  const a = createHmac("sha256", "projectcourier-login-check").update(candidate).digest();
  const b = createHmac("sha256", "projectcourier-login-check").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  const configuredEmail = process.env.APP_LOGIN_EMAIL;
  const configuredPassword = process.env.APP_LOGIN_PASSWORD;
  if (!configuredEmail || !configuredPassword || !process.env.AUTH_SECRET) return NextResponse.json({ error: "Set APP_LOGIN_EMAIL, APP_LOGIN_PASSWORD, and AUTH_SECRET in the deployment environment." }, { status: 503 });
  let body: { email?: unknown; password?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter your email and password." }, { status: 400 }); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!matches(email, configuredEmail.toLowerCase()) || !matches(password, configuredPassword)) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  const response = NextResponse.json({ signedIn: true });
  response.cookies.set(SESSION_COOKIE, createSessionToken(email), sessionCookieOptions());
  return response;
}
