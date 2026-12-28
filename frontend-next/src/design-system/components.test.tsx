import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Badge, Button, Card, Dialog, EmptyState, ErrorState, LoadingState, NavItem, TextField } from "./components";
import { CollapsibleSection, FinancialMetric, InlineAlert, ProgressBar, TransactionRow } from "./financial-patterns";

describe("My Money design system primitives", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
  });

  it("renders button variants, sizes and disabled state", () => {
    render(<><Button>Save</Button><Button variant="secondary" size="sm">Cancel</Button><Button disabled>Unavailable</Button></>);
    expect(screen.getByRole("button", { name: "Save" })).toHaveClass("ds-button--primary");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveClass("ds-button--secondary", "ds-button--sm");
    expect(screen.getByRole("button", { name: "Unavailable" })).toBeDisabled();
  });

  it("provides a labelled card and semantic status badge", () => {
    render(<Card title="Account summary" description="Sample account"><Badge tone="positive">Balanced</Badge></Card>);
    expect(screen.getByRole("region", { name: "Account summary" })).toBeInTheDocument();
    expect(screen.getByText("Balanced")).toHaveClass("ds-badge--positive");
  });

  it("marks the active navigation item and keeps disabled items non-interactive", () => {
    render(<nav aria-label="Preview navigation"><NavItem label="Overview" href="#overview" active icon="⌂" /><NavItem label="Coming soon" href="#later" disabled /></nav>);
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("Coming soon").closest("a")).toBeNull();
    expect(screen.getByText("Coming soon").closest("[aria-disabled='true']")).toBeInTheDocument();
  });

  it("associates field labels, hints and validation errors", () => {
    render(<TextField id="amount" label="Amount" hint="Enter rupees" error="Amount is required" />);
    const input = screen.getByRole("textbox", { name: "Amount" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter rupees Amount is required");
  });

  it("exposes empty, loading and error feedback with accessible semantics", () => {
    render(<><EmptyState title="No accounts" description="Add an account to begin." /><LoadingState label="Loading accounts" /><ErrorState description="Try again later." /></>);
    expect(screen.getByRole("heading", { name: "No accounts" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading accounts");
    expect(screen.getByRole("alert")).toHaveTextContent("Try again later.");
  });

  it("opens and closes the native dialog through its accessible controls", () => {
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
      configurable: true,
      value: function (this: HTMLDialogElement) { this.setAttribute("open", ""); },
    });
    Object.defineProperty(HTMLDialogElement.prototype, "close", {
      configurable: true,
      value: function (this: HTMLDialogElement) { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); },
    });
    const onClose = vi.fn();
    render(<Dialog open title="Confirm action" description="Review before continuing." onClose={onClose}>Dialog content</Dialog>);
    expect(screen.getByRole("dialog", { name: "Confirm action" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("renders financial metrics with an explicit status", () => {
    render(<FinancialMetric label="Available balance" value="₹1,24,500" context="As of today" status="Actual" statusTone="positive" />);
    expect(screen.getByRole("region", { name: "Available balance" })).toBeInTheDocument();
    expect(screen.getByText("₹1,24,500")).toBeInTheDocument();
    expect(screen.getByText("Actual")).toHaveClass("ds-badge--positive");
  });

  it("uses alert semantics for warning and danger feedback", () => {
    render(<><InlineAlert tone="warning" title="Review">Projected balance is negative.</InlineAlert><InlineAlert tone="info" title="Information">Sample only.</InlineAlert></>);
    expect(screen.getByRole("alert")).toHaveTextContent("Projected balance is negative.");
    expect(screen.getByRole("status")).toHaveTextContent("Sample only.");
  });

  it("bounds progress values, exposes formatted accessible text and supports semantic tones", () => {
    render(<ProgressBar label="Monthly budget" value={125} max={100} valueLabel="₹1,250 of ₹1,000 · ₹250 over" tone="danger" />);
    const progress = screen.getByRole("progressbar", { name: "Monthly budget" });
    expect(progress).toHaveAttribute("aria-valuenow", "100");
    expect(progress).toHaveAttribute("aria-valuetext", "₹1,250 of ₹1,000 · ₹250 over");
    expect(progress.querySelector(".ds-progress__fill")).toHaveClass("ds-progress__fill--danger");
  });

  it("supports keyboard-operable progressive disclosure", () => {
    render(<CollapsibleSection title="Breakdown">Opening balance and included entries.</CollapsibleSection>);
    const trigger = screen.getByRole("button", { name: /Breakdown/ });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("Opening balance and included entries.")).not.toBeVisible();
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Opening balance and included entries.")).toBeInTheDocument();
  });

  it("keeps transaction labels and amounts in separate readable fields", () => {
    render(<TransactionRow title="Groceries" detail="Household · UPI" date="22 Dec" amount="−₹2,840" amountTone="negative" />);
    expect(screen.getByText("Groceries")).toBeInTheDocument();
    expect(screen.getByText("22 Dec").tagName).toBe("TIME");
    expect(screen.getByText("−₹2,840")).toHaveClass("ds-transaction-row__amount--negative");
  });
});
