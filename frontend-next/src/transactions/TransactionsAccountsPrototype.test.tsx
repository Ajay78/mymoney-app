import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import TransactionsAccountsPrototype from "./TransactionsAccountsPrototype";

describe("TransactionsAccountsPrototype", () => {
  afterEach(cleanup);

  it("shows a unified Activity timeline with separate income, expenses and investment totals", () => {
    render(<TransactionsAccountsPrototype />);
    expect(screen.getByRole("heading", { name: /Activity/ })).toBeInTheDocument();
    expect(screen.getByText("₹50,350")).toBeInTheDocument();
    expect(screen.getByText("₹18,250")).toBeInTheDocument();
    expect(screen.getByText("₹12,000")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Show all activity/ }));
    expect(screen.getByText("Lent to Ravi")).toBeInTheDocument();
    expect(screen.getByText("Principal received from Ravi")).toBeInTheDocument();
  });

  it("searches across transaction titles, notes and linked Lending events", () => {
    render(<TransactionsAccountsPrototype />);
    fireEvent.change(screen.getByLabelText("Search activity"), { target: { value: "Ravi" } });
    expect(screen.getByText("Lent to Ravi")).toBeInTheDocument();
    expect(screen.getByText("Principal received from Ravi")).toBeInTheDocument();
    expect(screen.getByText("Interest from Ravi")).toBeInTheDocument();
    expect(screen.queryByText("Household groceries")).not.toBeInTheDocument();
  });

  it("filters by transaction kind and clears all filters", () => {
    render(<TransactionsAccountsPrototype />);
    fireEvent.click(screen.getByRole("button", { name: "Expense" }));
    expect(screen.getByText("Household groceries")).toBeInTheDocument();
    expect(screen.queryByText("Monthly salary")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("Monthly salary")).toBeInTheDocument();
  });

  it("opens advanced filters for account, category, amount and date range", () => {
    render(<TransactionsAccountsPrototype />);
    fireEvent.click(screen.getByRole("button", { name: /Filters/ }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Filters" })).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText("Account"), { target: { value: "cash" } });
    fireEvent.change(within(dialog).getByLabelText("From date"), { target: { value: "2026-12-01" } });
    fireEvent.change(within(dialog).getByLabelText("To date"), { target: { value: "2026-12-24" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /Show/ }));
    expect(screen.getByText("Coffee & snacks")).toBeInTheDocument();
    expect(screen.queryByText("Monthly salary")).not.toBeInTheDocument();
  });

  it("opens transaction detail with linked-event context", () => {
    render(<TransactionsAccountsPrototype />);
    fireEvent.change(screen.getByLabelText("Search activity"), { target: { value: "Interest from Ravi" } });
    fireEvent.click(screen.getByRole("button", { name: /Interest from Ravi/ }));
    expect(screen.getByRole("heading", { name: "Interest from Ravi" })).toBeInTheDocument();
    expect(screen.getByText("Linked interest income, represented once.")).toBeInTheDocument();
    expect(screen.getByText("Linked interest income")).toBeInTheDocument();
  });


  it("labels principal movements as linked Lending events, not transactions", () => {
    render(<TransactionsAccountsPrototype />);
    fireEvent.change(screen.getByLabelText("Search activity"), { target: { value: "Lent to Ravi" } });
    fireEvent.click(screen.getByRole("button", { name: /Lent to Ravi/ }));
    expect(screen.getByText("Linked Lending event")).toBeInTheDocument();
    expect(screen.getByText(/Principal movement; not an expense or income/)).toBeInTheDocument();
  });

  it("switches to Accounts and keeps Cash Wallet distinct", () => {
    const { container } = render(<TransactionsAccountsPrototype />);
    fireEvent.click(screen.getByRole("tab", { name: /Accounts/ }));
    expect(screen.getByRole("heading", { name: /Accounts/ })).toBeInTheDocument();
    expect(screen.getByText("₹2,43,150")).toBeInTheDocument();
    expect(screen.getAllByText("Cash Wallet").length).toBeGreaterThan(1);
    expect(screen.getByText(/Not a net-worth total/)).toBeInTheDocument();
    expect(container.querySelector(".ta-account-overview")?.nextElementSibling).toHaveClass("ta-account-add-row");
    expect(within(container.querySelector(".ta-account-add-row") as HTMLElement).getByRole("button", { name: /Add account/ })).toBeInTheDocument();
  });

  it("shows account details, a balance breakdown and linked activity handoff", () => {
    render(<TransactionsAccountsPrototype />);
    fireEvent.click(screen.getByRole("tab", { name: /Accounts/ }));
    fireEvent.click(screen.getByRole("button", { name: /Salary & Bills/ }));
    expect(screen.getByRole("heading", { name: "Salary & Bills" })).toBeInTheDocument();
    expect(screen.getByText("Principal lent")).toBeInTheDocument();
    expect(screen.getByText("Principal repaid")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View activity" }));
    expect(screen.getByRole("heading", { name: /Activity/ })).toBeInTheDocument();
  });


  it("opens a read-only edit-account preview from account details", () => {
    render(<TransactionsAccountsPrototype />);
    fireEvent.click(screen.getByRole("tab", { name: /Accounts/ }));
    fireEvent.click(screen.getByRole("button", { name: /Salary & Bills/ }));
    fireEvent.click(screen.getByRole("button", { name: "Edit details" }));
    expect(screen.getByRole("heading", { name: "Edit account details." })).toBeInTheDocument();
    expect(screen.getByLabelText("Account name")).toHaveValue("Salary & Bills");
    expect(screen.getByText(/This prototype does not save/)).toBeInTheDocument();
  });

  it("opens the Cash Wallet adjustment preview without saving", () => {
    render(<TransactionsAccountsPrototype />);
    fireEvent.click(screen.getByRole("tab", { name: /Accounts/ }));
    fireEvent.click(screen.getByRole("button", { name: /Cash Wallet/ }));
    fireEvent.click(screen.getByRole("button", { name: "Adjust physical cash" }));
    expect(screen.getByRole("heading", { name: "Adjust physical cash" })).toBeInTheDocument();
    expect(screen.getByText(/Nothing is saved in this prototype/)).toBeInTheDocument();
  });

  it("hands Quick Capture to the existing Activity workflow without a prototype save", () => {
    render(<TransactionsAccountsPrototype />);
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/ }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Investment/ }));
    expect(within(dialog).getByRole("link", { name: /Continue to Activity/ })).toHaveAttribute("href", "/?section=activity");
    expect(screen.getByText(/No record is saved in this concept prototype/)).toBeInTheDocument();
  });

  it("switches between light and dark appearance", () => {
    render(<TransactionsAccountsPrototype />);
    const root = screen.getByRole("main");
    expect(root).toHaveAttribute("data-theme", "light");
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(root).toHaveAttribute("data-theme", "dark");
    fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));
    expect(root).toHaveAttribute("data-theme", "light");
  });
});
