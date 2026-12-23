import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("My Money Next dashboard", () => {
  it("shows the monthly dashboard with sample-only status", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Your money, in focus." })).toBeInTheDocument();
    expect(screen.getByText("Sample data only · No account connected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Monthly" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("₹1,00,000")).toBeInTheDocument();
  });

  it("switches the summary from monthly to overall totals", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Overall" }));
    expect(screen.getByRole("button", { name: "Overall" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("region", { name: "Overall financial summary" })).toBeInTheDocument();
    expect(screen.getByText("₹8,45,000")).toBeInTheDocument();
    expect(screen.getByText("₹2,97,500")).toBeInTheDocument();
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
