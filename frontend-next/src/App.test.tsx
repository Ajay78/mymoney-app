import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "./App";

describe("My Money Next dashboard", () => {
  afterEach(() => cleanup());


  it("opens the existing Activity workflow from a Dashboard handoff URL", () => {
    window.history.pushState({}, "", "/?section=activity");
    render(<App />);
    expect(screen.getByRole("heading", { name: "Activity" })).toBeInTheDocument();
    window.history.pushState({}, "", "/");
  });

  it("opens the existing Accounts workflow from a Dashboard handoff URL", () => {
    window.history.pushState({}, "", "/?section=accounts");
    render(<App />);
    expect(screen.getByRole("heading", { name: "Accounts" })).toBeInTheDocument();
    window.history.pushState({}, "", "/");
  });

  it("shows the monthly dashboard with sample-only status and separated balances", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Your money, in focus." })).toBeInTheDocument();
    expect(screen.getByText("Sample data only · No account connected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Monthly" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("₹1,00,000")).toBeInTheDocument();
    expect(screen.getByText("CURRENT BALANCES")).toBeInTheDocument();
    expect(screen.getAllByText(/Cash wallet/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Investments value")).toBeInTheDocument();
    expect(screen.getByText("₹5,83,550")).toBeInTheDocument();
  });

  it("switches to overall totals and derives the savings rate from that scope", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Overall" }));
    expect(screen.getByRole("button", { name: "Overall" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("region", { name: "Overall financial summary" })).toBeInTheDocument();
    expect(screen.getByText("₹8,45,000")).toBeInTheDocument();
    expect(screen.getByText("₹2,97,500")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Select month" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Financial health/i }));
    expect(screen.getByText("35.2%")).toBeInTheDocument();
  });

  it("updates the monthly totals and expense breakdown together when the month changes", () => {
    render(<App />);
    fireEvent.change(screen.getByRole("combobox", { name: "Select month" }), { target: { value: "Nov 2026" } });
    expect(screen.getByText("₹92,000")).toBeInTheDocument();
    expect(screen.getByText("Expense breakdown · Nov 2026")).toBeInTheDocument();
    expect(screen.getAllByText("₹43,800").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("of ₹43,800 expenses")).toBeInTheDocument();
  });

  it("reconciles every category breakdown to the selected expense total", () => {
    render(<App />);
    const spending = screen.getByRole("heading", { name: "Where it goes" }).closest("section");
    expect(spending).toBeTruthy();
    expect(within(spending as HTMLElement).getByText("₹46,280")).toBeInTheDocument();
    expect(within(spending as HTMLElement).getByText("of ₹46,280 expenses")).toBeInTheDocument();
  });

  it("expands and collapses Financial Health accessibly", () => {
    render(<App />);
    const toggle = screen.getByRole("button", { name: /Financial health/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAttribute("aria-controls", "health-details");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("33.7%")).toBeInTheDocument();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("33.7%")).not.toBeInTheDocument();
  });

  it("provides the main-aligned mobile navigation and opens the More hub", () => {
    render(<App />);
    const navigation = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(navigation).getByRole("button", { name: /Home/ })).toBeInTheDocument();
    expect(within(navigation).getByRole("button", { name: /Activity/ })).toBeInTheDocument();
    expect(within(navigation).getByRole("button", { name: /Accounts/ })).toBeInTheDocument();
    fireEvent.click(within(navigation).getByRole("button", { name: /More/ }));
    expect(screen.getByRole("heading", { name: "More" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Personal Lending/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Settings & Backups/ })).toBeInTheDocument();
  });

  it("opens a More module in the contextual fifth tab and returns to the hub", () => {
    render(<App />);
    const navigation = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(navigation).getByRole("button", { name: /More/ }));
    fireEvent.click(screen.getByRole("button", { name: /Budgets/ }));
    expect(screen.getByRole("heading", { name: "Budgets" })).toBeInTheDocument();
    expect(within(navigation).getByRole("button", { name: /Budgets/ })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByRole("button", { name: /Back to More/ }));
    expect(screen.getByRole("heading", { name: "More" })).toBeInTheDocument();
  });

  it("keeps the last opened More module available while switching primary sections", () => {
    render(<App />);
    const navigation = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(navigation).getByRole("button", { name: /More/ }));
    fireEvent.click(screen.getByRole("button", { name: /Budgets/ }));
    fireEvent.click(within(navigation).getByRole("button", { name: /Home/ }));
    expect(screen.getByRole("heading", { name: "Your money, in focus." })).toBeInTheDocument();
    expect(within(navigation).getByRole("button", { name: /Budgets/ })).toBeInTheDocument();
    fireEvent.click(within(navigation).getByRole("button", { name: /Activity/ }));
    expect(screen.getByRole("heading", { name: "Activity" })).toBeInTheDocument();
    expect(within(navigation).getByRole("button", { name: /Budgets/ })).toBeInTheDocument();
    fireEvent.click(within(navigation).getByRole("button", { name: /Budgets/ }));
    expect(screen.getByRole("heading", { name: "Budgets" })).toBeInTheDocument();
  });

  it("shows Activity and Accounts as navigable primary sections", () => {
    render(<App />);
    const navigation = screen.getByRole("navigation", { name: "Main navigation" });
    fireEvent.click(within(navigation).getByRole("button", { name: /Activity/ }));
    expect(screen.getByRole("heading", { name: "Activity" })).toBeInTheDocument();
    fireEvent.click(within(navigation).getByRole("button", { name: /Accounts/ }));
    expect(screen.getByRole("heading", { name: "Accounts" })).toBeInTheDocument();
    expect(screen.getAllByText(/Cash wallet/i).length).toBeGreaterThan(0);
  });
});
