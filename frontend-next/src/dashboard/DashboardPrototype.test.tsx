import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import DashboardPrototype from "./DashboardPrototype";

describe("DashboardPrototype", () => {
  afterEach(() => cleanup());
  it("renders the five dashboard layers with illustrative-data labelling", () => {
    render(<DashboardPrototype />);
    expect(screen.getByText("FINANCIAL POSITION")).toBeInTheDocument();
    expect(screen.getByText("MONEY IN MOTION")).toBeInTheDocument();
    expect(screen.getByText("ON YOUR RADAR")).toBeInTheDocument();
    expect(screen.getByText("INTENTIONAL MONEY")).toBeInTheDocument();
    expect(screen.getByText("THE PAPER TRAIL")).toBeInTheDocument();
    expect(screen.getByText(/Illustrative data only/)).toBeInTheDocument();
  });

  it("updates all flow metrics when the selected period changes", () => {
    render(<DashboardPrototype />);
    const select = screen.getByLabelText("Period");
    expect(screen.getByText("₹1,00,000")).toBeInTheDocument();
    fireEvent.change(select, { target: { value: "Previous month" } });
    expect(screen.getByText("₹92,000")).toBeInTheDocument();
    expect(screen.getByText("₹43,800")).toBeInTheDocument();
  });

  it("masks and restores displayed currency values", () => {
    render(<DashboardPrototype />);
    fireEvent.click(screen.getByRole("button", { name: "Hide balances" }));
    expect(screen.getAllByText("••••••").length).toBeGreaterThan(1);
    fireEvent.click(screen.getByRole("button", { name: "Show balances" }));
    expect(screen.getByText("₹5,83,550")).toBeInTheDocument();
  });

  it("shows a transparent, calculation-based money insight", () => {
    render(<DashboardPrototype />);
    expect(screen.getByText("33.7% stayed available")).toBeInTheDocument();
    expect(screen.getByText(/surplus ÷ income/)).toBeInTheDocument();
  });

  it("allows dashboard sections to be customised and reset", () => {
    render(<DashboardPrototype />);
    fireEvent.click(screen.getByRole("button", { name: "Customise view" }));
    expect(screen.getByLabelText("Goals & progress")).toBeChecked();
    fireEvent.click(screen.getByLabelText("Goals & progress"));
    expect(screen.queryByText("Progress with a purpose.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset layout" }));
    expect(screen.getByText("Progress with a purpose.")).toBeInTheDocument();
  });

  it("opens and closes the non-functional Quick Add concept sheet", () => {
    render(<DashboardPrototype />);
    fireEvent.click(screen.getByRole("button", { name: /Add a record/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/No transaction will be created or saved/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Expense/ }));
    expect(screen.getByText("Expense selected")).toBeInTheDocument();
    expect(screen.getByText(/no data is entered or saved/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("switches between intentionally styled light and dark themes", () => {
    render(<DashboardPrototype />);
    const dashboard = screen.getByRole("main");
    expect(dashboard).toHaveAttribute("data-theme", "light");
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(dashboard).toHaveAttribute("data-theme", "dark");
    expect(screen.getByRole("button", { name: "Switch to light mode" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Switch to light mode" }));
    expect(dashboard).toHaveAttribute("data-theme", "light");
  });
});
