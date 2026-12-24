import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import DashboardPrototype from "./DashboardPrototype";

describe("DashboardPrototype", () => {\n  afterEach(() => cleanup());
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

  it("opens and closes the non-functional Quick Add concept sheet", () => {
    render(<DashboardPrototype />);
    fireEvent.click(screen.getByRole("button", { name: /Add a record/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/do not open forms or create records/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
