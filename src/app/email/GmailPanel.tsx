"use client";
import { useCallback, useEffect, useState } from "react";
import { Mail, RefreshCw, Unplug, Sparkles, RotateCcw } from "lucide-react";

type Mailbox = { connected: boolean; mailbox: string | null; error?: string; automationReady?: boolean; automationMessage?: string };
type Message = { id: string; from: string; senderName: string; subject: string; receivedAt: string; bodyText: string; status?: string; processingError?: string; analysis: { extraction?: Record<string, unknown>; missingFields?: string[]; ambiguities?: string[] } | null; pickup?: { reference: string; status: string; courier?: { name?: string; code?: string } | null } | null };

export default function GmailPanel() {
  const [mailbox, setMailbox] = useState<Mailbox>({ connected: false, mailbox: null });
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const statusResponse = await fetch("/api/gmail/connection");
      const status = await statusResponse.json() as Mailbox;
      if (!statusResponse.ok) throw new Error(status.error || "Could not read Gmail status.");
      if (status.connected) {
        const automationResponse = await fetch("/api/gmail/automation");
        const automation = await automationResponse.json() as { ready?: boolean; message?: string };
        setMailbox({ ...status, automationReady: Boolean(automation.ready), automationMessage: automation.message });
        const response = await fetch("/api/gmail/messages");
        const rows = await response.json();
        if (!response.ok) throw new Error(rows.error || "Could not load inbox.");
        setMessages(rows as Message[]);
      } else { setMailbox(status); setMessages([]); }
    } catch (e) { setError(e instanceof Error ? e.message : "Could not reach the app server."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => { void refresh(); }, 0); return () => window.clearTimeout(timer); }, [refresh]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [refresh]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (mailbox.connected && !busy && document.visibilityState === "visible") void sync();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [mailbox.connected, busy]);
  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get("gmail");
    if (status) {
      const labels: Record<string, string> = { connected: "Gmail connected successfully.", "account-error": "Google returned a different account than the allowed mailbox.", "state-error": "Gmail authorization state did not match. Try connecting again.", cancelled: "Gmail connection was cancelled.", "token-error": "Google did not return a refresh token. Revoke app access in Google and reconnect.", "code-error": "Google did not return an authorization code.", "connection-error": "Could not save the Gmail connection. Check MongoDB availability." };
      window.history.replaceState({}, "", window.location.pathname);
      const timer = window.setTimeout(() => { setError(labels[status] || "Gmail connection failed."); void refresh(); }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [refresh]);

  async function sync() {
    setBusy("sync"); setError("");
    try {
      const response = await fetch("/api/gmail/sync", { method: "POST" }); const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Gmail sync failed.");
      await refresh();
      if (result.automation?.ready === false) setError(result.automation.message);
      else setError(`Inbox checked. ${result.added} new email${result.added === 1 ? "" : "s"} imported; automatic processing is active.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Gmail sync failed."); }
    finally { setBusy(""); }
  }

  async function disconnect() {
    setBusy("disconnect"); setError("");
    try { const response = await fetch("/api/gmail/connection", { method: "DELETE" }); const result = await response.json(); if (!response.ok) throw new Error(result.error || "Disconnect failed."); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "Disconnect failed."); }
    finally { setBusy(""); }
  }

  async function retryMessage(id: string) {
    setBusy(`retry:${id}`); setError("");
    try {
      const response = await fetch(`/api/gmail/messages/${id}/retry`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not retry email processing.");
      await refresh();
      setError(result.message || "Email retry finished.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not retry email processing."); }
    finally { setBusy(""); }
  }

  function explainProcessingError(message: string) {
    if (/503|UNAVAILABLE|high demand|temporarily busy/i.test(message)) return "Gemini is temporarily busy. ProjectCourier will retry automatically; you can also retry now.";
    return message;
  }

  return <section className="placeholder-page settings-page" style={{ maxWidth: 1100, margin: "0 auto", textAlign: "left" }}>
    <div className="page-title-row"><div><h1><Mail size={21} style={{ verticalAlign: "-4px", marginRight: 8 }} /> Gmail & AI Inbox</h1><p>While this page is open, ProjectCourier checks for mail every minute. GitHub Actions checks about every 30 minutes in the background on the free plan.</p></div>{mailbox.connected && <div className="title-actions"><button className="outline-btn" onClick={() => void sync()} disabled={Boolean(busy)}><RefreshCw size={14}/> {busy === "sync" ? "Checking inbox…" : "Check inbox now"}</button><button className="outline-btn" onClick={() => void disconnect()} disabled={Boolean(busy)}><Unplug size={14}/> Disconnect</button></div>}</div>
    <div className="form-notice"><span>i</span><div><b>{mailbox.connected ? `Connected: ${mailbox.mailbox}` : "Gmail is not connected"}</b><small>{mailbox.connected && mailbox.automationReady === false ? mailbox.automationMessage : "The open inbox page checks every minute. Background checks run about every 30 minutes through GitHub Actions, plus Vercel's daily backup check. A pickup is scheduled only when its location, time, facility, courier route, and capacity match."}</small></div><span className="demo-label">{mailbox.connected ? mailbox.automationReady === false ? "RECONNECT" : "CONNECTED" : "SETUP"}</span></div>
    {!mailbox.connected && <div style={{ margin: "18px 0" }}><a className="primary-btn" href="/api/gmail/connect"><Mail size={14}/> Connect Gmail</a><p style={{ color: "#64748b", fontSize: 12 }}>The Google OAuth client ID and secret must be configured in .env.local first.</p></div>}
    {error && <p className="connection-error" role="status">{error}</p>}
    {loading && <p>Loading mailbox…</p>}
    {mailbox.connected && !messages.length && !loading && <div className="empty-state"><Mail size={24}/><b>No imported messages</b><span>Use Sync inbox to check: {process.env.NEXT_PUBLIC_GMAIL_SYNC_QUERY || "the configured Gmail query"}.</span></div>}
    {messages.map(message => <article key={message.id} className="form-panel" style={{ textAlign: "left", margin: "14px 0", padding: 18 }}>
      <h3 style={{ margin: 0 }}>{message.subject || "(no subject)"}</h3><p style={{ color: "#64748b", margin: "5px 0 12px", fontSize: 13 }}>{message.senderName ? `${message.senderName} · ` : ""}{message.from} · {new Date(message.receivedAt).toLocaleString()}</p>
      <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: 13, maxHeight: 180, overflow: "auto", background: "#f8fafc", padding: 12 }}>{message.bodyText || "(No readable message text)"}</pre>
      <div style={{ marginTop: 12, padding: 12, borderRadius: 6, background: message.status === "replied" ? "#f0fdf4" : message.status === "failed" || message.status === "needs_review" ? "#fff7ed" : "#f8fafc" }}><b><Sparkles size={14} style={{ verticalAlign: "-2px" }}/> Automation: {message.status || "waiting"}</b>{message.pickup && <p style={{ margin: "6px 0" }}>Pickup <b>{message.pickup.reference}</b> · {message.pickup.status}{message.pickup.courier?.name ? ` · Courier ${message.pickup.courier.name}` : ""}</p>}{message.processingError && <p style={{ margin: "6px 0" }}>{explainProcessingError(message.processingError)}</p>}{message.status === "failed" && <button className="outline-btn" onClick={() => void retryMessage(message.id)} disabled={Boolean(busy)}><RotateCcw size={14}/> {busy === `retry:${message.id}` ? "Retrying…" : "Retry AI processing"}</button>}{message.analysis?.extraction && <details style={{ marginTop: 8 }}><summary>AI extracted details</summary><pre style={{ whiteSpace: "pre-wrap", fontSize: 12 }}>{JSON.stringify(message.analysis.extraction, null, 2)}</pre></details>}</div>
    </article>)}
  </section>;
}
