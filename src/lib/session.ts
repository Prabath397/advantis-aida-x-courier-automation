import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "projectcourier_session";
const SESSION_SECONDS = 60 * 60 * 12;

export function isAuthenticatedRequest(request: Request) {
  if (process.env.NODE_ENV !== "production" && (!process.env.APP_LOGIN_EMAIL || !process.env.APP_LOGIN_PASSWORD)) return true;
  const cookie = request.headers.get("cookie")?.split(";").map(part => part.trim()).find(part => part.startsWith(`${SESSION_COOKIE}=`));
  return verifySessionToken(cookie?.slice(SESSION_COOKIE.length + 1));
}

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("Set a random AUTH_SECRET of at least 32 characters.");
  return value;
}

function signature(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSessionToken(email: string) {
  const payload = Buffer.from(JSON.stringify({ email: email.toLowerCase(), exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS })).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export function verifySessionToken(token: string | undefined) {
  if (!token) return false;
  const [payload, supplied, extra] = token.split(".");
  if (!payload || !supplied || extra) return false;
  try {
    const expected = Buffer.from(signature(payload));
    const actual = Buffer.from(supplied);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false;
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { email?: string; exp?: number };
    return Boolean(session.email && session.email.toLowerCase() === process.env.APP_LOGIN_EMAIL?.toLowerCase() && typeof session.exp === "number" && session.exp > Date.now() / 1000);
  } catch {
    return false;
  }
}

export function sessionCookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: SESSION_SECONDS };
}
