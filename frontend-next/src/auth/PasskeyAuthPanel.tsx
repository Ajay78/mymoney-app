import { useEffect, useState } from "react";
import { enrollOwnerPasskey, getPasskeySession, recoverOwnerPasskey, signInWithPasskey, signOutPasskey } from "./passkey-api";

type Mode = "login" | "enroll" | "recover" | "save-code";
const inputStyle = { width: "100%", boxSizing: "border-box" as const, padding: "13px 14px", border: "1px solid #cbd5e1", borderRadius: 12, fontSize: 16, background: "#fff", color: "#172b36" };
const buttonStyle = { padding: "13px 16px", border: 0, borderRadius: 12, background: "#c7f36b", color: "#172b36", fontWeight: 750, fontSize: 15, cursor: "pointer" };
export default function PasskeyAuthPanel() {
  const [mode, setMode] = useState<Mode>("login");
  const [authenticated, setAuthenticated] = useState(false);
  const [bootstrap, setBootstrap] = useState("");
  const [recovery, setRecovery] = useState("");
  const [newRecovery, setNewRecovery] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => { let active = true; getPasskeySession().then(value => { if (active) setAuthenticated(value); }).catch(() => { if (active) setError("The secure sign-in service is not reachable on this preview."); }); return () => { active = false; }; }, []);
  async function run(action: () => Promise<void>) {
    setBusy(true); setError(""); setNotice("");
    try { await action(); } catch (reason) { setError(reason instanceof Error ? reason.message : "The passkey operation could not be completed."); }
    finally { setBusy(false); }
  }
  async function login() {
    await signInWithPasskey();
    setAuthenticated(true);
    setNotice("You are signed in with your passkey.");
  }
  async function enroll() {
    const code = await enrollOwnerPasskey(bootstrap.trim());
    setNewRecovery(code); setConfirmed(false); setMode("save-code"); setAuthenticated(true); setBootstrap("");
  }
  async function recover() {
    const code = await recoverOwnerPasskey(recovery.trim());
    setNewRecovery(code); setConfirmed(false); setMode("save-code"); setAuthenticated(true); setRecovery("");
  }
  async function copyCode() {
    try { await navigator.clipboard.writeText(newRecovery); setNotice("Recovery code copied. Save it somewhere offline and private."); }
    catch { setError("Clipboard access was unavailable. Select and copy the recovery code manually."); }
  }
  const card = { maxWidth: 460, margin: "5vh auto", padding: 24, borderRadius: 22, background: "#fff", color: "#172b36", boxShadow: "0 18px 60px rgba(20,40,50,.10)", fontFamily: "system-ui, sans-serif" };
  if (mode === "save-code") return <main style={card} aria-labelledby="recovery-title">
    <p style={{ color: "#536b32", fontWeight: 800, letterSpacing: 1, fontSize: 12 }}>MY MONEY · ACCOUNT RECOVERY</p>
    <h1 id="recovery-title" style={{ fontSize: 26, marginBottom: 8 }}>Save your recovery code</h1>
    <p>This code is shown only once. Store it offline in a private, secure place separate from this iPhone. Anyone with the code can start account recovery, so keep it secret.</p>
    <div style={{ padding: 16, border: "1px dashed #8b9a70", borderRadius: 14, background: "#f7faef", overflowWrap: "anywhere", fontFamily: "monospace", fontSize: 17, letterSpacing: .4 }} aria-label="One-time recovery code">{newRecovery}</div>
    <button type="button" style={{ ...buttonStyle, width: "100%", marginTop: 12 }} onClick={copyCode}>Copy recovery code</button>
    {notice && <p role="status">{notice}</p>}
    <label style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: "18px 0", lineHeight: 1.45 }}>
      <input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} />
      I have saved this code offline and understand it will not be shown again.
    </label>
    <button type="button" style={{ ...buttonStyle, width: "100%", opacity: confirmed ? 1 : .5 }} disabled={!confirmed || busy} onClick={() => { setNewRecovery(""); setMode("login"); setNotice("Recovery code saved confirmation complete. Keep it private."); }}>Continue to My Money</button>
    <p style={{ fontSize: 12, color: "#64748b" }}>Do not close or refresh this screen until you have saved the code.</p>
  </main>;
  return <main style={card} aria-labelledby="passkey-title">
    <p style={{ color: "#536b32", fontWeight: 800, letterSpacing: 1, fontSize: 12 }}>MY MONEY · SECURE ACCESS</p>
    <h1 id="passkey-title" style={{ fontSize: 28, margin: "8px 0" }}>Your money, protected.</h1>
    <p style={{ color: "#52616b", lineHeight: 1.5 }}>Use your iPhone passkey with Face ID or Touch ID. My Money does not use a password for sign-in.</p>
    {authenticated && <p role="status">A passkey session is active.</p>}
    {mode === "login" && <>
      <button type="button" style={{ ...buttonStyle, width: "100%", margin: "12px 0" }} disabled={busy} onClick={() => void run(login)}>{busy ? "Waiting for passkey…" : "Continue with Face ID / passkey"}</button>
      <button type="button" style={{ ...buttonStyle, width: "100%", background: "#eef2f5" }} disabled={busy} onClick={() => setMode("recover")}>Recover access with offline code</button>
      <button type="button" style={{ ...buttonStyle, width: "100%", background: "transparent", color: "#52616b" }} disabled={busy} onClick={() => setMode("enroll")}>Initial owner setup</button>
      {authenticated && <button type="button" style={{ ...buttonStyle, width: "100%", background: "#eef2f5", marginTop: 8 }} disabled={busy} onClick={() => void run(async () => { await signOutPasskey(); setAuthenticated(false); setNotice("You have been signed out."); })}>Sign out</button>}
    </>}
    {mode === "enroll" && <>
      <p>Initial setup requires the one-time staging owner bootstrap secret supplied by the administrator. This is not your sign-in password.</p>
      <input aria-label="One-time setup secret" type="password" autoComplete="off" value={bootstrap} onChange={event => setBootstrap(event.target.value)} placeholder="One-time setup secret" style={inputStyle}/>
      <button type="button" style={{ ...buttonStyle, width: "100%", marginTop: 12 }} disabled={busy || bootstrap.trim().length < 32} onClick={() => void run(enroll)}>{busy ? "Starting secure setup…" : "Create my iPhone passkey"}</button>
      <button type="button" style={{ ...buttonStyle, background: "#eef2f5", width: "100%", marginTop: 8 }} onClick={() => setMode("login")}>Back</button>
    </>}
    {mode === "recover" && <>
      <p>Enter your offline recovery code. You will then create a replacement iPhone passkey. Your previous passkeys and sessions will be revoked.</p>
      <input aria-label="Offline recovery code" autoComplete="off" value={recovery} onChange={event => setRecovery(event.target.value)} placeholder="Paste recovery code" style={inputStyle}/>
      <button type="button" style={{ ...buttonStyle, width: "100%", marginTop: 12 }} disabled={busy || recovery.trim().length < 30} onClick={() => void run(recover)}>{busy ? "Verifying recovery…" : "Verify code and create passkey"}</button>
      <button type="button" style={{ ...buttonStyle, background: "#eef2f5", width: "100%", marginTop: 8 }} onClick={() => setMode("login")}>Back</button>
    </>}
    {error && <p role="alert" style={{ color: "#a12b2b", background: "#fff1f0", padding: 12, borderRadius: 10 }}>{error}</p>}
    {notice && <p role="status">{notice}</p>}
    <p style={{ marginTop: 22, fontSize: 12, color: "#64748b" }}>This screen only works when the same-origin authentication service is configured and enabled. The current staging Worker remains intentionally disabled.</p>
  </main>;
}
