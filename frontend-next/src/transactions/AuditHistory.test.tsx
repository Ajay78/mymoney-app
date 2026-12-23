import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AuditHistory from "./AuditHistory";
import { getSharedAccounts, resetTransactionWorkspaceStore, setSharedAccounts } from "./store";

const readBlob = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsText(blob);
});

describe("AuditHistory", () => {
  afterEach(() => cleanup());
  beforeEach(() => resetTransactionWorkspaceStore());

  it("shows readable audit changes and expandable snapshots", () => {
    const [account] = getSharedAccounts();
    setSharedAccounts(getSharedAccounts().map((item) => item.id === account.id ? { ...item, name: "Renamed sample account" } : item));
    render(<AuditHistory onBack={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Audit history" })).toBeInTheDocument();
    expect(screen.getAllByText("Renamed sample account").length).toBeGreaterThan(0);
    expect(screen.getByText("Account name")).toBeInTheDocument();
    fireEvent.click(screen.getByText("View before / after snapshots"));
    const snapshots = screen.getByText("View before / after snapshots").closest("details") as HTMLElement;
    expect(within(snapshots).getByText((_, element) => element?.tagName === "PRE" && Boolean(element.textContent?.includes('"name": "Primary savings"')))).toBeInTheDocument();
    expect(screen.getAllByText(/Renamed sample account/).length).toBeGreaterThan(0);
  });

  it("exports one summary row per event and groups detailed field rows without exposing internal IDs", async () => {
    const [template] = getSharedAccounts();
    const created = { ...template, id: "private-account-id", name: "CSV created account" };
    setSharedAccounts([...getSharedAccounts(), created]);
    setSharedAccounts(getSharedAccounts().map((item) => item.id === created.id ? { ...item, name: "CSV updated account" } : item));

    const blobs: Blob[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return "blob:audit";
    });
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    render(<AuditHistory onBack={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Export summary CSV" }));
    const summary = await readBlob(blobs[0]);
    const summaryRows = summary.replace(/^\uFEFF/, "").trim().split("\r\n");
    expect(summaryRows).toHaveLength(3);
    expect(summaryRows[0]).toContain("Event ID");
    expect(summaryRows[0]).toContain("Event summary");
    expect(summary).toContain("Created account");
    expect(summary).toContain("Updated account");
    expect(summary).not.toContain("private-account-id");

    fireEvent.click(screen.getByRole("button", { name: "Export detailed CSV" }));
    const detailed = await readBlob(blobs[1]);
    const detailedRows = detailed.replace(/^\uFEFF/, "").trim().split("\r\n");
    expect(detailedRows[0]).toContain("Record reference");
    expect(detailedRows.length).toBeGreaterThan(3);
    const createRows = detailedRows.filter((row) => row.includes(",\"create\",") && row.includes("CSV created account"));
    expect(createRows.length).toBeGreaterThan(1);
    const createEventIds = createRows.map((row) => row.split(",")[0]);
    const createRecordReferences = createRows.map((row) => row.split(",")[1]);
    expect(new Set(createEventIds).size).toBe(1);
    expect(new Set(createRecordReferences).size).toBe(1);
    expect(detailed).not.toContain("private-account-id");

    expect(createObjectURL).toHaveBeenCalledTimes(2);
    expect(revokeObjectURL).toHaveBeenCalledTimes(2);
    expect(click).toHaveBeenCalledTimes(2);
    click.mockRestore();
  });

  it("returns to More", () => {
    const onBack = vi.fn();
    render(<AuditHistory onBack={onBack} />);
    fireEvent.click(screen.getByRole("button", { name: /Back to More/ }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("shows an empty state and disables both exports when there are no retained events", () => {
    render(<AuditHistory onBack={vi.fn()} />);
    expect(screen.getByText("No audit events yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export summary CSV" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Export detailed CSV" })).toBeDisabled();
  });
});
