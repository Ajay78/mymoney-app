import { afterEach, describe, expect, it } from "vitest";
import { acquireWorkspaceWriteLock, assertWorkspaceWritable, getWorkspaceWriteLock, subscribeWorkspaceWriteLock, withTrustedWorkspaceWrite } from "./workspace-write-gate";

describe("exclusive workspace write lock", () => {
  afterEach(() => {
    const lock = getWorkspaceWriteLock();
    if (lock) throw new Error("A test leaked the exclusive workspace write lock: " + lock.reason);
  });

  it("publishes read-only state and blocks writes until the owning operation releases it", () => {
    const observed: string[] = [];
    const unsubscribe = subscribeWorkspaceWriteLock(lock => observed.push(lock?.reason ?? "released"));
    const release = acquireWorkspaceWriteLock("Synthetic import verification");
    expect(getWorkspaceWriteLock()?.reason).toBe("Synthetic import verification");
    expect(() => assertWorkspaceWritable()).toThrow(/temporarily read-only/);
    expect(() => acquireWorkspaceWriteLock("Another operation")).toThrow(/already holds/);
    release();
    release();
    expect(getWorkspaceWriteLock()).toBeNull();
    expect(observed).toEqual(["released", "Synthetic import verification", "released"]);
    expect(() => assertWorkspaceWritable()).not.toThrow();
    unsubscribe();
  });

  it("rejects a blank lock reason", () => {
    expect(() => acquireWorkspaceWriteLock("   ")).toThrow(/reason is required/);
    expect(getWorkspaceWriteLock()).toBeNull();
  });
  it("allows only explicitly scoped trusted sync hydration while user writes remain blocked", () => {
    const release = acquireWorkspaceWriteLock("Synthetic import verification");
    try {
      expect(() => assertWorkspaceWritable()).toThrow(/temporarily read-only/);
      expect(() => withTrustedWorkspaceWrite(() => assertWorkspaceWritable())).not.toThrow();
      expect(() => assertWorkspaceWritable()).toThrow(/temporarily read-only/);
    } finally {
      release();
    }
  });

});
