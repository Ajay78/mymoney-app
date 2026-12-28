export type LegacyImportMode = "staging-synthetic" | "production-personal";
export function assertLegacyImportPolicy(args: { mode: LegacyImportMode; hostname: string; testDataMode: boolean; testWorkspaceEnabled: boolean; sourceIsSyntheticFixture: boolean; }): void {
  if (args.testDataMode || args.testWorkspaceEnabled) throw new Error("Legacy migration is unavailable in the isolated browser-only test workspace.");
  if (args.mode === "staging-synthetic") {
    if (args.hostname !== "staging-next.mymoney-next-staging.pages.dev") throw new Error("Synthetic migration is restricted to the stable staging origin.");
    if (!args.sourceIsSyntheticFixture) throw new Error("Public staging accepts only the exact built-in synthetic test fixture. Personal backups and arbitrary files are blocked before any workspace access or write.");
    return;
  }
  if (args.hostname !== "mymoney-next.pages.dev") throw new Error("Personal financial data migration is restricted to the authenticated production origin.");
  if (args.sourceIsSyntheticFixture) throw new Error("The production migration action accepts a personal legacy backup, not the built-in synthetic fixture.");
}
