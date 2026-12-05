import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { google } from "googleapis";
import { connectDatabase } from "@/lib/mongodb";
import { Email, GmailConnection, GmailSyncState } from "@/models";
import { isAuthenticatedRequest } from "@/lib/session";

export const GMAIL_SCOPES = ["openid", "email", "https://www.googleapis.com/auth/gmail.readonly", "https://www.googleapis.com/auth/gmail.send"];

export function assertLocalMailControl(request: Request) {
  new URL(request.url);
  if (process.env.NODE_ENV === "production" && (!process.env.AUTH_SECRET || !process.env.APP_LOGIN_EMAIL || !process.env.APP_LOGIN_PASSWORD)) {
    throw new Error("Configure the ProjectCourier sign-in variables before using live Gmail controls.");
  }
  if (!isAuthenticatedRequest(request)) throw new Error("Sign in to use ProjectCourier operations.");
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) throw new Error("Cross-origin request rejected.");
}

export function requireGoogleOAuth() {
  const { GMAIL_CLIENT_ID: clientId, GMAIL_CLIENT_SECRET: clientSecret, GMAIL_REDIRECT_URI: redirectUri } = process.env;
  if (!clientId || !clientSecret || !redirectUri) throw new Error("Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, and GMAIL_REDIRECT_URI in .env.local.");
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

function encryptionKey() {
  const key = Buffer.from(process.env.GMAIL_TOKEN_ENCRYPTION_KEY || "", "base64");
  if (key.length !== 32) throw new Error("GMAIL_TOKEN_ENCRYPTION_KEY must be a base64 encoded 32-byte key.");
  return key;
}

export function encryptRefreshToken(token: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return { encryptedRefreshToken: ciphertext.toString("base64"), nonce: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64") };
}

function decryptRefreshToken(record: { encryptedRefreshToken: string; nonce: string; tag: string }) {
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(record.nonce, "base64"));
  decipher.setAuthTag(Buffer.from(record.tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(record.encryptedRefreshToken, "base64")), decipher.final()]).toString("utf8");
}

export async function connectedMailbox() {
  await connectDatabase();
  const record = await GmailConnection.findOne({ revokedAt: { $exists: false } }).select("mailbox connectedAt").lean() as unknown as { mailbox: string; connectedAt: Date } | null;
  return record ? { connected: true, mailbox: record.mailbox, connectedAt: record.connectedAt } : { connected: false, mailbox: null, connectedAt: null };
}

export async function authenticatedGmail() {
  await connectDatabase();
  const record = await GmailConnection.findOne({ revokedAt: { $exists: false } });
  if (!record) throw new Error("Gmail is not connected. Connect the allowed mailbox first.");
  const oauth = requireGoogleOAuth();
  oauth.setCredentials({ refresh_token: decryptRefreshToken(record) });
  return { oauth, gmail: google.gmail({ version: "v1", auth: oauth }), mailbox: record.mailbox };
}

export async function automationScopesReady() {
  const { oauth } = await authenticatedGmail();
  const { token } = await oauth.getAccessToken();
  if (!token) return false;
  const info = await oauth.getTokenInfo(token);
  const scopes = info.scopes || [];
  return scopes.includes("https://www.googleapis.com/auth/gmail.readonly") && scopes.includes("https://www.googleapis.com/auth/gmail.send");
}

function header(headers: { name?: string | null; value?: string | null }[] | undefined, key: string) {
  return headers?.find((h) => h.name?.toLowerCase() === key.toLowerCase())?.value || "";
}

function decodeBody(encoded?: string | null) {
  return encoded ? Buffer.from(encoded, "base64url").toString("utf8") : "";
}

function collectBody(part: { mimeType?: string | null; filename?: string | null; body?: { data?: string | null }; parts?: unknown[] }, out: { plain: string[]; html: string[] }) {
  if (part.filename) return;
  const value = decodeBody(part.body?.data);
  if (value && part.mimeType === "text/plain") out.plain.push(value);
  if (value && part.mimeType === "text/html") out.html.push(value);
  for (const child of part.parts || []) collectBody(child as typeof part, out);
}

function htmlToText(html: string) {
  return html.replace(/<\s*(script|style)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, " ").replace(/<br\s*\/?>|<\/p\s*>|<\/div\s*>/gi, "\n").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&#39;|&apos;/gi, "'").replace(/&quot;/gi, '"').replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n\n").trim();
}

export async function syncInbox() {
  const { gmail } = await authenticatedGmail();
  const query = process.env.GMAIL_SYNC_QUERY || "in:inbox newer_than:2d";
  const listedMessages: { id?: string | null }[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < 10; page++) {
    const listed = await gmail.users.messages.list({ userId: "me", q: query, maxResults: 100, pageToken });
    listedMessages.push(...(listed.data.messages || []));
    pageToken = listed.data.nextPageToken || undefined;
    if (!pageToken) break;
  }
  let added = 0;
  for (const stub of listedMessages) {
    if (!stub.id || await Email.exists({ gmailMessageId: stub.id })) continue;
    const response = await gmail.users.messages.get({ userId: "me", id: stub.id, format: "full" });
    const message = response.data;
    const payload = message.payload;
    if (!payload) continue;
    const bodies = { plain: [] as string[], html: [] as string[] };
    collectBody(payload, bodies);
    const bodyText = (bodies.plain.join("\n") || htmlToText(bodies.html.join("\n"))).slice(0, 40000);
    const headers = payload.headers || undefined;
    const from = header(headers, "from");
    const parsedFrom = from.match(/^(.*?)\s*<([^<>]+)>$/);
    const autoSubmitted = header(headers, "auto-submitted").toLowerCase();
    const precedence = header(headers, "precedence").toLowerCase();
    const automated = (Boolean(autoSubmitted) && autoSubmitted !== "no") || Boolean(header(headers, "list-id")) || ["bulk", "list", "junk"].includes(precedence) || /(?:no[-_]?reply|mailer-daemon|postmaster)/i.test(from);
    await Email.create({ gmailMessageId: message.id, threadId: message.threadId, rfcMessageId: header(headers, "message-id"), from: parsedFrom?.[2] || from, senderName: parsedFrom?.[1]?.replace(/^"|"$/g, "") || "", subject: header(headers, "subject"), receivedAt: message.internalDate ? new Date(Number(message.internalDate)) : new Date(), bodyText, automated, status: automated ? "ignored" : "new", demo: false });
    added++;
  }
  await GmailSyncState.findOneAndUpdate({ query }, { $set: { query, lastSyncAt: new Date(), lastResult: `success:${added}` } }, { upsert: true });
  return { added, query };
}

export async function disconnectMailbox() {
  await connectDatabase();
  const record = await GmailConnection.findOne({ revokedAt: { $exists: false } });
  if (!record) return;
  try {
    const token = decryptRefreshToken(record);
    await requireGoogleOAuth().revokeToken(token);
  } finally {
    await GmailConnection.deleteMany({});
  }
}

export function randomOAuthState() { return randomBytes(32).toString("base64url"); }
