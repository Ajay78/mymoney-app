import { useId, useState, type ReactNode } from "react";
import { Badge, type BadgeTone } from "./components";
import "./financial-patterns.css";

export function FinancialMetric({ label, value, context, status, statusTone = "neutral" }: {
  label: string;
  value: string;
  context?: string;
  status?: string;
  statusTone?: BadgeTone;
}) {
  return (
    <section className="ds-financial-metric" aria-label={label}>
      <span className="ds-financial-metric__label">{label}</span>
      <strong className="ds-financial-metric__value">{value}</strong>
      <div className="ds-financial-metric__meta">
        {context && <span>{context}</span>}
        {status && <Badge tone={statusTone}>{status}</Badge>}
      </div>
    </section>
  );
}

export function InlineAlert({ tone = "info", title, children }: {
  tone?: Exclude<BadgeTone, "neutral">;
  title: string;
  children: ReactNode;
}) {
  const role = tone === "danger" || tone === "warning" ? "alert" : "status";
  return (
    <div className={`ds-inline-alert ds-inline-alert--${tone}`} role={role}>
      <span className="ds-inline-alert__mark" aria-hidden="true">{tone === "positive" ? "✓" : tone === "warning" ? "!" : tone === "danger" ? "×" : "i"}</span>
      <div><strong>{title}</strong><div className="ds-inline-alert__copy">{children}</div></div>
    </div>
  );
}

export function ProgressBar({ label, value, max, valueLabel, tone = "primary" }: {
  label: string;
  value: number;
  max: number;
  valueLabel?: string;
  tone?: "primary" | "positive" | "warning" | "danger";
}) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 1;
  const safeValue = Number.isFinite(value) ? Math.max(0, value) : 0;
  const percent = Math.min(100, safeValue / safeMax * 100);
  return (
    <div className="ds-progress">
      <div className="ds-progress__heading"><span>{label}</span><strong>{valueLabel ?? `${Math.round(percent)}%`}</strong></div>
      <div className="ds-progress__track" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={safeMax} aria-valuenow={Math.min(safeValue, safeMax)} aria-valuetext={valueLabel ?? `${Math.round(percent)}%`}>
        <span className={`ds-progress__fill ds-progress__fill--${tone}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export function CollapsibleSection({ title, description, defaultOpen = false, children }: {
  title: string;
  description?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  return (
    <section className="ds-collapsible">
      <h3 className="ds-collapsible__heading">
        <button className="ds-collapsible__trigger" type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((current) => !current)}>
          <span><strong>{title}</strong>{description && <small>{description}</small>}</span>
          <span className="ds-collapsible__chevron" aria-hidden="true">{open ? "−" : "+"}</span>
        </button>
      </h3>
      <div className="ds-collapsible__content" id={panelId} hidden={!open}>{children}</div>
    </section>
  );
}

export function TransactionRow({ title, detail, date, amount, amountTone = "neutral" }: {
  title: string;
  detail: string;
  date: string;
  amount: string;
  amountTone?: "positive" | "negative" | "neutral";
}) {
  return (
    <div className="ds-transaction-row">
      <div className="ds-transaction-row__main">
        <strong>{title}</strong>
        <span>{detail}</span>
      </div>
      <time className="ds-transaction-row__date">{date}</time>
      <strong className={`ds-transaction-row__amount ds-transaction-row__amount--${amountTone}`}>{amount}</strong>
    </div>
  );
}
