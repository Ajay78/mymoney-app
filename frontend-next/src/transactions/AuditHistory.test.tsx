import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AuditHistory from "./AuditHistory";
import { getSharedAccounts, resetTransactionWorkspaceStore, setSharedAccounts } from "./store";

describe("AuditHistory", () => {
  beforeEach(() => resetTransactionWorkspaceStore());

  it("shows readable audit changes and expandable snapshots", () => {
    const [account] = getSharedAccounts();
    setSharedAccounts(getSharedAccounts().map((item) => item.id === account.id ? { ...item, name: "Renamed sample account" } : item));
    render(<AuditHistory onBack={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Audit history" })).toBeInTheDocument();
    expect(screen.getAllByText("Renamed sample account").length).toBeGreaterThan(0);
    expect(screen.getByText("Account name")).toBeInTheDocument();
    fireEvent.click(screen.getByText("View before / after snapshots"));
    expect(screen.getByText(/Primary savings/)).toBeInTheDocument();
    expect(screen.getAllByText(/Renamed sample account/).length).toBeGreaterThan(0);
  });

  it("offers an export of retained events and returns to More", () => {
    const [account] = getSharedAccounts();
    setSharedAccounts(getSharedAccounts().map((item) => item.id === account.id ? { ...item, name: "CSV test account" } : item));
    const createObjectURL = vi.fn(() => "blob:audit");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    const onBack = vi.fn();
    render(<AuditHistory onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:audit");
    fireEvent.click(screen.getByRole("button", { name: /Back to More/ }));
    expect(onBack).toHaveBeenCalledOnce();
    click.mockRestore();
  });

  it("shows an empty state when there are no retained events", () => {
    render(<AuditHistory onBack={vi.fn()} />);
    expect(screen.getByText("No audit events yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export CSV" })).toBeDisabled();
  });
});
