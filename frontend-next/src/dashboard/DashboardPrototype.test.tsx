import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import DashboardPrototype from "./DashboardPrototype";

describe("DashboardPrototype", () => {
  it("renders the five dashboard layers with illustrative-data labelling", () => {
    render(<DashboardPrototype />);
    expect(screen.getByText("YOUR FINANCIAL POSITION")).toBeInTheDocument();
    expect(screen.getByText("MONTHLY MONEY FLOW")).toBeInTheDocument();
    expect(screen.getByText("ATTENTION CENTRE")).toBeInTheDocument();
    expect(screen.getByText("GOALS & PROGRESS")).toBeInTheDocument();
    expect(screen.getByText("RECENT ACTIVITY")).toBeInTheDocument();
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

  it("opens and closes the non-functional Quick Add concept sheet", () => {
    render(<DashboardPrototype />);
    fireEvent.click(screen.getByRole("button", { name: /Quick add/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/These actions do not open forms/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
