import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import PaymentsWorkspace from "./PaymentsWorkspace";
import { getWorkspaceSnapshot, resetTransactionWorkspaceStore } from "./store";

describe("FM-01F Payments & Recurring workspace", () => {
  beforeEach(() => { resetTransactionWorkspaceStore(); });
  afterEach(() => { cleanup(); resetTransactionWorkspaceStore(); });

  it("keeps both planning tabs inside the scoped workspace in dark mode", () => {
    const { container } = render(
      <div className="app-shell" data-theme="dark">
        <PaymentsWorkspace />
      </div>,
    );
    expect(container.querySelector(".payments-workspace")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "One-time payments" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("tab", { name: "Recurring reminders" }));
    expect(screen.getByRole("tab", { name: "Recurring reminders" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Generate next 12 months" })).toBeInTheDocument();
  });

  it("opens the recurring form without posting a transaction", () => {
    const transactionsBefore = JSON.stringify(getWorkspaceSnapshot().transactions);
    render(<PaymentsWorkspace />);
    fireEvent.click(screen.getByRole("tab", { name: "Recurring reminders" }));
    fireEvent.click(screen.getByRole("button", { name: /Add recurring reminder/ }));
    expect(screen.getByRole("heading", { name: "Create recurring reminder" })).toBeInTheDocument();
    expect(screen.getByLabelText("Description")).toBeInTheDocument();
    expect(JSON.stringify(getWorkspaceSnapshot().transactions)).toBe(transactionsBefore);
  });
});
