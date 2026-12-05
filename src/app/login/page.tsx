"use client";

import { FormEvent, useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not sign in.");
      const target = new URLSearchParams(window.location.search).get("next") || "/";
      window.location.assign(target.startsWith("/") && !target.startsWith("//") ? target : "/");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not sign in."); }
    finally { setBusy(false); }
  }

  return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f1f4f7", padding: 24, fontFamily: "Arial, sans-serif" }}>
    <form onSubmit={submit} style={{ width: "min(100%, 420px)", background: "white", padding: 36, border: "1px solid #d7e0e7", borderRadius: 8, boxShadow: "0 12px 36px #19364a12" }}>
      <div style={{ color: "#278ab5", fontWeight: 700, letterSpacing: 1, fontSize: 13 }}>PROJECTCOURIER</div>
      <h1 style={{ color: "#243a4b", fontSize: 25, margin: "28px 0 8px" }}>Sign in</h1>
      <p style={{ color: "#66798a", fontSize: 14, marginBottom: 24 }}>Use the operations account configured for this deployment.</p>
      <label style={{ display: "block", color: "#42596b", fontSize: 14, marginBottom: 16 }}>Email address<input required type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} style={inputStyle}/></label>
      <label style={{ display: "block", color: "#42596b", fontSize: 14, marginBottom: 18 }}>Password<input required type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} style={inputStyle}/></label>
      {error && <div role="alert" style={{ background: "#fff0ed", color: "#a83322", padding: 12, marginBottom: 16, fontSize: 13, borderRadius: 4 }}>{error}</div>}
      <button disabled={busy} style={{ width: "100%", border: 0, borderRadius: 4, padding: 13, color: "white", background: busy ? "#8bb9cc" : "#278ab5", cursor: busy ? "wait" : "pointer", fontWeight: 700 }}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  </main>;
}

const inputStyle: React.CSSProperties = { display: "block", width: "100%", boxSizing: "border-box", marginTop: 7, padding: 12, border: "1px solid #cbd7e0", borderRadius: 4, fontSize: 15 };
