import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import TransactionsWorkspace from "./TransactionsWorkspace";

describe("FM-01E accounts and activity workspace", () => {
  afterEach(() => cleanup());

  it("shows separate bank and Cash Wallet balances", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    expect(screen.getAllByText("₹2,34,500")).toHaveLength(2);
    expect(screen.getAllByText("₹8,650")).toHaveLength(2);
    expect(screen.getAllByText("Cash Wallet").length).toBeGreaterThanOrEqual(2);
  });

  it("adds a bank account with an opening balance", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    fireEvent.click(screen.getByRole("button", { name: /Add account/i }));
    fireEvent.change(screen.getByLabelText("Account name"), { target: { value: "Travel account" } });
    fireEvent.change(screen.getByLabelText("Bank / institution"), { target: { value: "Sample Credit Union" } });
    fireEvent.change(screen.getByLabelText("Opening balance (₹)"), { target: { value: "12000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save account" }));
    expect(screen.getByText("Travel account")).toBeInTheDocument();
    expect(screen.getAllByText("₹12,000")).toHaveLength(2);
  });

  it("creates a transfer without changing the combined account total", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getByLabelText("Type"), { target: { value: "Transfer" } });
    fireEvent.change(screen.getByLabelText("Amount (₹)"), { target: { value: "2500" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Move to wallet" } });
    fireEvent.click(screen.getByRole("button", { name: "Save transaction" }));
    expect(screen.getAllByText("₹2,32,000")).toHaveLength(2);
    expect(screen.getAllByText("₹11,150")).toHaveLength(2);
    expect(screen.getByText("₹2,43,150")).toBeInTheDocument();
  });

  it("filters activity by search text and transaction kind", () => {
    render(<TransactionsWorkspace mode="activity" />);
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "salary" } });
    expect(screen.getByText("Sample salary credit")).toBeInTheDocument();
    expect(screen.queryByText("Household expenses")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Type"), { target: { value: "Expense" } });
    expect(screen.getByText("Household expenses")).toBeInTheDocument();
    expect(screen.queryByText("Sample salary credit")).not.toBeInTheDocument();
  });

  it("shows account details without hiding the account balance", () => {
    render(<TransactionsWorkspace mode="accounts" />);
    const bankCard = screen.getByText("Primary savings").closest("article");
    expect(bankCard).toBeTruthy();
    fireEvent.click(within(bankCard as HTMLElement).getByRole("button", { name: "Details" }));
    expect(screen.getByText("Purpose: Salary and household")).toBeInTheDocument();
    expect(screen.getByText("2 linked transactions")).toBeInTheDocument();
  });
});
