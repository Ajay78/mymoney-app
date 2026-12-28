import { describe, expect, it } from "vitest";
import { getExpiredCheckpointIds } from "./backup-manager";

describe("local checkpoint retention", () => {
  it("retains migration rollback checkpoints even when older than the normal backup window", () => {
    const checkpoints = [
      { id: "migration-rollback:owner:workspace:2026-01-01", createdAt: "2026-01-01T00:00:00.000Z" },
      ...Array.from({ length: 7 }, (_, index) => ({
        id: `workspace:${index}`,
        createdAt: `2026-01-${String(index + 2).padStart(2, "0")}T00:00:00.000Z`
      }))
    ];

    expect(getExpiredCheckpointIds(checkpoints)).toEqual(["workspace:1", "workspace:0"]);
  });

  it("keeps the five newest ordinary checkpoints", () => {
    const checkpoints = Array.from({ length: 7 }, (_, index) => ({
      id: `workspace:${index}`,
      createdAt: `2026-01-${String(index + 1).padStart(2, "0")}T00:00:00.000Z`
    }));

    expect(getExpiredCheckpointIds(checkpoints)).toEqual(["workspace:1", "workspace:0"]);
  });
});
