import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "./App";

describe("My Money Next dashboard", () => {
  afterEach(() => cleanup());
  it("shows the monthly dashboard with sample-only status", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Your money, in focus." })).toBeInTheDocument();
    expect(screen.getByText("Sample data only · No account connected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Monthly" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("₹1,00,000")).toBeInTheDocument();
    expect(screen.getByText("CURRENT BALANCES")).toBeInTheDocument();
    expect(screen.getByText("Cash wallet")).toBeInTheDocument();
    expect(screen.getByText("Investments value")).toBeInTheDocument();
  });

  it("switches the summary from monthly to overall totals", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Overall" }));
    expect(screen.getByRole("button", { name: "Overall" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("region", { name: "Overall financial summary" })).toBeInTheDocument();
    expect(screen.getByText("₹8,45,000")).toBeInTheDocument();
    expect(screen.getByText("₹2,97,500")).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Select month" })).not.toBeInTheDocument();
  });

  it("changes the selected month without leaving the monthly view", () => {
    render(<App />);
    fireEvent.change(screen.getByRole("combobox", { name: "Select month" }), { target: { value: "Nov 2026" } });
    expect(screen.getByText("₹92,000")).toBeInTheDocument();
    expect(screen.getByText("Expense breakdown · Nov 2026")).toBeInTheDocument();
  });

  it("expands and collapses Financial Health", () => {
    render(<App />);
    const toggle = screen.getByRole("button", { name: /Financial health/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("33.7%")).toBeInTheDocument();
  });
});
