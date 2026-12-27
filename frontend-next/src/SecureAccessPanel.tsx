import { useEffect, useState } from "react";
import { enrollOwnerPasskey, getPasskeySession, recoverOwnerPasskey, signInWithPasskey, signOutPasskey } from "./auth/passkey-api";

type Mode = "idle" | "enroll" | "recover";
export default function SecureAccessPanel() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [service, setService] = useState<"checking" | "ready" | "unavailable">("checking");
  const [mode, setMode] = useState<Mode>("idle");
  const [secret, setSecret] = useState("");
  const [recovery, setRecovery] = useState("");
  const [replacementCode, setReplacementCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function refresh() {
    setService("checking");
    try {
      setAuthenticated(await getPasskeySession());
      setService("ready");
      setMessage("");
    } catch (error) {
      setAuthenticated(null);
      setService("unavailable");
      setMessage(error instanceof Error ? error.message : "Secure access service is unavailable.");
    }
  }
  useEffect(() => { void refresh(); }, []);
  async function run(action: "sign-in" | "enroll" | "recover" | "sign-out") {
    setBusy(true); setMessage(""); setReplacementCode("");
    try {
      if (action === "sign-in") { await signInWithPasskey(); setAuthenticated(true); setMessage("Passkey sign-in successful."); }
      if (action === "enroll") {
        const code = await enrollOwnerPasskey(secret.trim());
        setAuthenticated(true); setSecret(""); setMode("idle"); setReplacementCode(code);
        setMessage("Passkey enrolled. Save the recovery code below now; it will not be shown again.");
      }
      if (action === "recover") {
        const code = await recoverOwnerPasskey(recovery.trim());
        setAuthenticated(true); setRecovery(""); setMode("idle"); setReplacementCode(code);
        setMessage("Recovery completed. Save your replacement recovery code now.");
      }
      if (action === "sign-out") { await signOutPasskey(); setAuthenticated(false); setMessage("Signed out."); }
      window.dispatchEvent(new Event("mymoney:passkey-session-changed"));
    } catch (error) { setMessage(error instanceof Error ? error.message : "The requested security action failed."); }
    finally { setBusy(false); }
  }
  return <section className="settings-card" aria-labelledby="secure-access-title">
    <div className="settings-card-heading"><span className="settings-card-icon" aria-hidden="true">⌑</span><div><h2 id="secure-access-title">Secure access</h2><p>Single-owner Face ID / Touch ID passkey for this staging workspace.</p></div></div>
    <p role="status" aria-live="polite">{service === "checking" ? "Checking secure access…" : service === "unavailable" ? "Secure access service is not available yet. Local data remains on this device; no sync is active." : authenticated ? "Passkey session is active on this device." : "No active passkey session."}</p>
    {service === "unavailable" && <button type="button" className="ds-button ds-button--ghost" onClick={() => void refresh()} disabled={busy}>Retry connection</button>}
    {service === "ready" && !authenticated && <>
      <button type="button" className="ds-button ds-button--primary" onClick={() => void run("sign-in")} disabled={busy}>{busy ? "Please wait…" : "Sign in with passkey"}</button>
      <div className="settings-inline-actions">
        <button type="button" className="ds-button ds-button--ghost" onClick={() => { setMode(mode === "enroll" ? "idle" : "enroll"); setMessage(""); }}>First-time owner setup</button>
        <button type="button" className="ds-button ds-button--ghost" onClick={() => { setMode(mode === "recover" ? "idle" : "recover"); setMessage(""); }}>Recover passkey</button>
      </div>
      {mode === "enroll" && <div className="settings-subpanel"><label htmlFor="owner-bootstrap-secret">One-time owner setup secret</label><input id="owner-bootstrap-secret" type="password" autoComplete="off" value={secret} onChange={event => setSecret(event.target.value)} /><button type="button" className="ds-button ds-button--primary" disabled={busy || !secret.trim()} onClick={() => void run("enroll")}>Register this iPhone</button><p className="settings-footnote">Use only the one-time secret provided for this staging environment. Never share it or save it in the app.</p></div>}
      {mode === "recover" && <div className="settings-subpanel"><label htmlFor="owner-recovery-code">One-time recovery code</label><input id="owner-recovery-code" type="password" autoComplete="off" value={recovery} onChange={event => setRecovery(event.target.value)} /><button type="button" className="ds-button ds-button--primary" disabled={busy || !recovery.trim()} onClick={() => void run("recover")}>Recover and register new passkey</button></div>}
    </>}
    {service === "ready" && authenticated && <button type="button" className="ds-button ds-button--ghost" onClick={() => void run("sign-out")} disabled={busy}>Sign out</button>}
    {replacementCode && <div className="settings-subpanel"><strong>Save this recovery code securely</strong><code style={{ display: "block", overflowWrap: "anywhere", userSelect: "all" }}>{replacementCode}</code><button type="button" className="ds-button ds-button--ghost" onClick={() => { void navigator.clipboard?.writeText(replacementCode); }}>Copy recovery code</button><p className="settings-footnote">This code is shown once. Store it in a secure password manager, not in My Money.</p></div>}
    {message && <p className="settings-footnote" role="status">{message}</p>}
    <p className="settings-footnote">Passkey sign-in is not yet connected to financial workspace sync. Until that separate integration is completed and tested, this app continues using its existing local workspace and recovery points.</p>
  </section>;
}
