import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";

type Message = { id: number; role: "assistant" | "user"; content: string };

const suggestions = [
  "How do I add an expense?",
  "Where can I see my monthly spending?",
  "How do I create a savings goal?"
];

export default function AssistantChat({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([{
    id: 0,
    role: "assistant",
    content: "Hi! I can help you find your way around My Money and explain how its features work. I can’t see your financial records or make changes."
  }]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [inputFocused, setInputFocused] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const viewport = window.visualViewport;
    const updateViewport = () => {
      overlay.style.setProperty("--assistant-visual-top", `${viewport?.offsetTop ?? 0}px`);
      overlay.style.setProperty("--assistant-visual-height", `${viewport?.height ?? window.innerHeight}px`);
      setKeyboardOpen(Boolean(viewport && window.innerHeight - viewport.height > 120));
    };
    updateViewport();
    viewport?.addEventListener("resize", updateViewport);
    viewport?.addEventListener("scroll", updateViewport);
    window.addEventListener("resize", updateViewport);
    return () => {
      viewport?.removeEventListener("resize", updateViewport);
      viewport?.removeEventListener("scroll", updateViewport);
      window.removeEventListener("resize", updateViewport);
    };
  }, []);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    let touchStartY = 0;
    const onTouchStart = (event: TouchEvent) => {
      touchStartY = event.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (event: TouchEvent) => {
      const target = event.target;
      const transcript = target instanceof Element ? target.closest(".assistant-transcript") as HTMLDivElement | null : null;
      if (!transcript) {
        event.preventDefault();
        return;
      }
      const currentY = event.touches[0]?.clientY ?? touchStartY;
      const fingerDelta = currentY - touchStartY;
      const atTop = transcript.scrollTop <= 0;
      const atBottom = transcript.scrollTop + transcript.clientHeight >= transcript.scrollHeight - 1;
      const cannotScroll = transcript.scrollHeight <= transcript.clientHeight + 1;
      if (cannotScroll || (atTop && fingerDelta > 0) || (atBottom && fingerDelta < 0)) {
        event.preventDefault();
      }
    };
    overlay.addEventListener("touchstart", onTouchStart, { passive: true });
    overlay.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      overlay.removeEventListener("touchstart", onTouchStart);
      overlay.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const transcript = transcriptRef.current;
    if (!transcript) return;
    if (typeof transcript.scrollTo === "function") {
      transcript.scrollTo({ top: transcript.scrollHeight, behavior: "smooth" });
    } else {
      transcript.scrollTop = transcript.scrollHeight;
    }
  }, [messages, busy]);

  async function sendMessage(value: string) {
    const message = value.trim();
    if (!message || busy || message.length > 800) return;
    setDraft("");
    setError("");
    setMessages(current => [...current, { id: Date.now(), role: "user", content: message }]);
    setBusy(true);
    try {
      const response = await fetch("/api/assistant/chat", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message })
      });
      const payload = await response.json().catch(() => ({})) as { reply?: unknown; message?: unknown };
      if (!response.ok) {
        throw new Error(typeof payload.message === "string" ? payload.message : "The assistant is unavailable right now.");
      }
      if (typeof payload.reply !== "string" || !payload.reply.trim()) {
        throw new Error("The assistant returned an empty response. Please try again.");
      }
      setMessages(current => [...current, { id: Date.now() + 1, role: "assistant", content: payload.reply as string }]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send your message. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  return createPortal(
    <section ref={overlayRef} className="assistant-overlay" role="dialog" aria-modal="true" aria-labelledby="assistant-title">
      <div className="assistant-panel">
        <header className="assistant-header">
          <div className="assistant-heading">
            <span className="assistant-mark" aria-hidden="true">✦</span>
            <span><strong id="assistant-title">My Money assistant</strong><small>App help · Private session</small></span>
          </div>
          <button type="button" className="assistant-close" onClick={onClose} aria-label="Close assistant">×</button>
        </header>
        <div className="assistant-scope-note">I can explain app features and navigation. I can’t access balances, transactions or personal financial data.</div>
        <div ref={transcriptRef} className="assistant-transcript" aria-live="polite" aria-relevant="additions text">
          {messages.map(message => (
            <div className={`assistant-message assistant-message--${message.role}`} key={message.id}>
              <span>{message.content}</span>
            </div>
          ))}
          {busy && <div className="assistant-message assistant-message--assistant assistant-typing" role="status">Thinking…</div>}
        </div>
        {messages.length === 1 && !inputFocused && !keyboardOpen && <div className="assistant-suggestions" role="region" aria-label="Suggested questions">
          <p>Try asking</p>
          {suggestions.map(prompt => <button type="button" key={prompt} disabled={busy} onClick={() => void sendMessage(prompt)}>{prompt}<span aria-hidden="true">↗</span></button>)}
        </div>}
        {error && <p className="assistant-error" role="alert">{error}</p>}
        <form className="assistant-composer" onSubmit={submit}>
          <label className="assistant-input-label" htmlFor="assistant-message">Your message</label>
          <div className="assistant-input-row">
            <input
              id="assistant-message"
              value={draft}
              onChange={event => setDraft(event.target.value)}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
              placeholder="Ask about using My Money…"
              maxLength={800}
              autoComplete="off"
              disabled={busy}
            />
            <button type="submit" aria-label="Send message" disabled={busy || !draft.trim()}>↑</button>
          </div>
          <small>{draft.length}/800 · Messages aren’t saved in chat history.</small>
        </form>
      </div>
    </section>,
    document.body
  );
}
