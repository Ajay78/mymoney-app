import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import "./assistant.css";

type Message = { id: number; role: "user" | "assistant"; content: string };
type AssistantSection = "dashboard" | "activity" | "accounts" | "more" | "investments" | "lending" | "recurring" | "reports" | "budgets" | "goals" | "calendar" | "wealth" | "datahealth" | "settings";
const SECTION_LABELS: Record<AssistantSection, string> = { dashboard: "Home", activity: "Activity", accounts: "Accounts", more: "More", investments: "Investments", lending: "Personal Lending", recurring: "Payments & Recurring", reports: "Reports", budgets: "Budgets", goals: "Savings Goals", calendar: "Calendar", wealth: "Wealth", datahealth: "Data Health", settings: "Settings" };

const suggestions = [
  "How do I export a backup?",
  "Where can I find my monthly spending?",
  "How do I switch to dark mode?"
];

export default function AssistantPanel({ section }: { section: AssistantSection }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [shareSection, setShareSection] = useState(false);
  const [allowMonthlySpending, setAllowMonthlySpending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 0);
      endRef.current?.scrollIntoView?.({ block: "end" });
    }
  }, [open, messages, busy]);

  async function sendMessage(value: string) {
    const message = value.trim();
    if (!message || busy) return;
    const oneTimeFinancialConsent = allowMonthlySpending;
    setAllowMonthlySpending(false);
    setDraft("");
    setError("");
    setMessages(current => [...current, { id: Date.now(), role: "user", content: message }]);
    setBusy(true);
    try {
      const response = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ message, ...(shareSection ? { screenContext: section } : {}), ...(oneTimeFinancialConsent ? { financialAccessConsent: true } : {}) })
      });
      const payload = await response.json().catch(() => ({})) as { reply?: string; message?: string };
      if (!response.ok || typeof payload.reply !== "string") {
        throw new Error(response.status === 401
          ? "Please sign in with your passkey and try again."
          : payload.message || "The assistant is temporarily unavailable. Please try again.");
      }
      setMessages(current => [...current, { id: Date.now() + 1, role: "assistant", content: payload.reply! }]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not reach the assistant. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  return (
    <div className="assistant-root">
      {open && <section className="assistant-panel" role="dialog" aria-modal="false" aria-labelledby="assistant-title">
        <header className="assistant-header">
          <div className="assistant-avatar" aria-hidden="true">✦</div>
          <div className="assistant-heading">
            <strong id="assistant-title">My Money assistant</strong>
            <span>App help · optional read-only spending</span>
          </div>
          <button type="button" className="assistant-close" onClick={() => setOpen(false)} aria-label="Close assistant">×</button>
        </header>
        <div className="assistant-privacy" role="note">
          By default, the assistant cannot see your financial records. For a current-month spending question only, you can allow one-time read access below. My Money calculates the total on its server; only the total, month, as-of date and any completeness note are sent to AI. Individual transactions are not shared, and nothing can be changed.
        </div>
        <div className="assistant-financial-consent">
          <label><input type="checkbox" checked={allowMonthlySpending} onChange={event => setAllowMonthlySpending(event.target.checked)} aria-describedby="assistant-financial-consent-description" /> <span>Allow one-time access to my current-month spending</span></label>
          <span id="assistant-financial-consent-description" className="assistant-context-description">{allowMonthlySpending ? "On for your next message only. It resets after sending." : "Off · No financial records will be read."}</span>
        </div>
        <div className="assistant-context-control">
          <label><input type="checkbox" checked={shareSection} onChange={event => setShareSection(event.target.checked)} aria-describedby="assistant-context-description" /> <span>Share current section</span></label>
          <span id="assistant-context-description" className="assistant-context-description">{shareSection ? `On · Sharing ${SECTION_LABELS[section]} with each message.` : "Off · No screen context is shared."} Only the section name is shared; no screen contents or financial data.</span>
        </div>
        <div className="assistant-messages" aria-live="polite" aria-relevant="additions text">
          {messages.length === 0 ? <div className="assistant-welcome">
            <span className="assistant-sparkle" aria-hidden="true">✦</span>
            <h2>How can I help?</h2>
            <p>Ask about My Money features, or opt in for a one-time current-month spending total.</p>
            <div className="assistant-suggestions">
              {suggestions.map(item => <button type="button" key={item} disabled={busy} onClick={() => void sendMessage(item)}>{item}<span aria-hidden="true">↗</span></button>)}
            </div>
          </div> : messages.map(item => <div className={`assistant-message assistant-message--${item.role}`} key={item.id}>
            <span className="assistant-message-label">{item.role === "user" ? "You" : "Assistant"}</span>
            <p>{item.content}</p>
          </div>)}
          {busy && <div className="assistant-typing" role="status"><span></span><span></span><span></span> Thinking…</div>}
          {error && <div className="assistant-error" role="alert">{error}<button type="button" onClick={() => void sendMessage(messages.filter(item => item.role === "user").at(-1)?.content ?? "")}>Retry</button></div>}
          <div ref={endRef} />
        </div>
        <form className="assistant-composer" onSubmit={submit}>
          <textarea ref={inputRef} value={draft} onChange={event => setDraft(event.target.value)} rows={2} maxLength={800} placeholder="Ask about using My Money…" aria-label="Message the assistant" disabled={busy} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} />
          <button type="submit" aria-label="Send message" disabled={busy || !draft.trim()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 16 8-16 8 3-8-3-8Zm3 8h13"/></svg></button>
        </form>
        <div className="assistant-footer">AI answers can be inaccurate. Verify important information in the app.</div>
      </section>}
      <button type="button" className="assistant-launcher" aria-expanded={open} aria-label={open ? "Close My Money assistant" : "Open My Money assistant"} onClick={() => setOpen(value => !value)}>
        {open ? <span aria-hidden="true">×</span> : <><span aria-hidden="true">✦</span><span className="assistant-launcher-label">Ask</span></>}
      </button>
    </div>
  );
}
