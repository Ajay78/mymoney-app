import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import "./components.css";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ variant = "primary", size = "md", className = "", type = "button", ...props }: ButtonProps) {
  return <button className={["ds-button", `ds-button--${variant}`, `ds-button--${size}`, className].filter(Boolean).join(" ")} type={type} {...props} />;
}

export interface CardProps {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function Card({ title, description, children, className = "" }: CardProps) {
  const headingId = useId();
  return (
    <section className={["ds-card", className].filter(Boolean).join(" ")} aria-labelledby={title ? headingId : undefined}>
      {(title || description) && <header className="ds-card__header">
        {title && <h2 id={headingId} className="ds-card__title">{title}</h2>}
        {description && <p className="ds-card__description">{description}</p>}
      </header>}
      <div className="ds-card__body">{children}</div>
    </section>
  );
}

export type BadgeTone = "neutral" | "positive" | "warning" | "danger" | "info";

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`ds-badge ds-badge--${tone}`}>{children}</span>;
}

export function NavItem({ label, href, active = false, disabled = false, icon }: {
  label: string;
  href: string;
  active?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
}) {
  const className = ["ds-nav-item", active ? "ds-nav-item--active" : "", disabled ? "ds-nav-item--disabled" : ""].filter(Boolean).join(" ");
  const content = <>{icon && <span className="ds-nav-item__icon" aria-hidden="true">{icon}</span>}<span>{label}</span></>;
  if (disabled) return <span className={className} aria-disabled="true">{content}</span>;
  return <a className={className} href={href} aria-current={active ? "page" : undefined}>{content}</a>;
}

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
}

export function TextField({ id, label, hint, error, className = "", "aria-describedby": externalDescribedBy, "aria-invalid": externalInvalid, ...props }: TextFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [externalDescribedBy, hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="ds-field">
      <label className="ds-field__label" htmlFor={id}>{label}</label>
      <input
        {...props}
        id={id}
        className={["ds-input", error ? "ds-input--error" : "", className].filter(Boolean).join(" ")}
        aria-invalid={error ? true : externalInvalid}
        aria-describedby={describedBy}
      />
      {hint && <p className="ds-field__hint" id={hintId}>{hint}</p>}
      {error && <p className="ds-field__error" id={errorId}>{error}</p>}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="ds-state ds-empty-state">
      <span className="ds-state__symbol" aria-hidden="true">◇</span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="ds-state__action">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return <div className="ds-inline-state" role="status" aria-live="polite"><span className="ds-spinner" aria-hidden="true" />{label}</div>;
}

export function ErrorState({ title = "Something went wrong", description, action }: { title?: string; description: string; action?: ReactNode }) {
  return (
    <div className="ds-state ds-error-state" role="alert">
      <span className="ds-state__symbol" aria-hidden="true">!</span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="ds-state__action">{action}</div>}
    </div>
  );
}

export function Dialog({ open, title, description, onClose, children }: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="ds-dialog"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      onCancel={(event) => { event.preventDefault(); dialogRef.current?.close(); }}
    >
      <div className="ds-dialog__header">
        <div>
          <h2 id={titleId}>{title}</h2>
          {description && <p id={descriptionId}>{description}</p>}
        </div>
        <Button variant="ghost" size="sm" aria-label="Close dialog" onClick={() => dialogRef.current?.close()}>×</Button>
      </div>
      <div className="ds-dialog__body">{children}</div>
    </dialog>
  );
}
