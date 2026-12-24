import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import LendingWorkspace from "./LendingWorkspace";
import { getWorkspaceSnapshot, resetTransactionWorkspaceStore } from "./store";

describe("Personal Lending workspace presentation", () => {
  afterEach(() => {
    cleanup();
    resetTransactionWorkspaceStore();
  });

  it("shows the new overview hierarchy without changing the workspace data", () => {
    const before = getWorkspaceSnapshot();
    render(<LendingWorkspace />);
    expect(screen.getByRole("heading", { name: "Personal Lending" })).toBeInTheDocument();
    expect(screen.getByText("TOTAL PRINCIPAL OUTSTANDING")).toBeInTheDocument();
    expect(screen.getByText("AVAILABLE LENDING POOL")).toBeInTheDocument();
    expect(screen.getByText("PRINCIPAL LENT")).toBeInTheDocument();
    expect(screen.getByText("PRINCIPAL RECOVERED")).toBeInTheDocument();
    expect(screen.getByText("INTEREST RECEIVED")).toBeInTheDocument();
    expect(screen.getByText("ACTIVE LOANS")).toBeInTheDocument();
    expect(getWorkspaceSnapshot()).toEqual(before);
  });

  it("explains empty Pool activity and reconciliation history", () => {
    render(<LendingWorkspace />);
    fireEvent.click(screen.getByRole("button", { name: "Lending Pool" }));
    expect(screen.getByText(/No Pool activity yet/)).toBeInTheDocument();
    expect(screen.getByText(/No reconciliation snapshots yet/)).toBeInTheDocument();
  });
});
