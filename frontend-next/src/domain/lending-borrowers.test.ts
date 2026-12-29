import { describe, expect, it } from "vitest";
import { borrowerIdentity, groupBorrowerLoans, suggestElapsedMonths } from "./lending-borrowers";

describe("borrower-first lending helpers", () => {
  it("groups repeat loans by normalized name and phone while keeping same-name people separate", () => {
    const groups = groupBorrowerLoans([
      { id: "a", borrower: " Ajay ", borrowerPhone: "+91 98765-43210" },
      { id: "b", borrower: "ajay", borrowerPhone: "9876543210" },
      { id: "c", borrower: "Ajay", borrowerPhone: "9000000000" },
    ]);
    expect(groups).toHaveLength(2);
    expect(groups.find(group => group.phone === "+91 98765-43210")?.loans).toHaveLength(2);
    expect(borrowerIdentity({ borrower: "Ajay", borrowerPhone: "+91 98765-43210" })).toBe("ajay|9876543210");
  });

  it("does not merge different people merely because their names match", () => {
    const groups = groupBorrowerLoans([
      { borrower: "Ravi", borrowerPhone: "111" },
      { borrower: "Ravi", borrowerPhone: "222" },
    ]);
    expect(groups).toHaveLength(2);
  });

  it("uses repayment-date calendar months as the default when no anniversary override is supplied", () => {
    expect(suggestElapsedMonths("2026-01-10", "2026-03-25")).toBe(2);
    expect(suggestElapsedMonths("2026-01-10", "2026-01-10")).toBe(0);
    expect(suggestElapsedMonths("2026-01-10", "2026-01-09")).toBeNull();
  });

  it("suggests calendar elapsed months without silently choosing an interest override", () => {
    expect(suggestElapsedMonths("2026-08-18", "2026-10-12")).toBe(2);
    expect(suggestElapsedMonths("2026-08-18", "2026-08-10")).toBeNull();
    expect(suggestElapsedMonths("2026-02-30", "2026-03-01")).toBeNull();
  });
});
