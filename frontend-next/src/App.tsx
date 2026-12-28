import { useEffect, useState } from "react";
import TransactionsWorkspace from "./transactions/TransactionsWorkspace";
import AuditHistory from "./transactions/AuditHistory";
import CashLegacyReview from "./transactions/CashLegacyReview";
import DataHealth from "./transactions/DataHealth";
import LendingWorkspace from "./transactions/LendingWorkspace";
import PlanningWorkspace from "./transactions/PlanningWorkspace";
import PaymentsWorkspace from "./transactions/PaymentsWorkspace";
import CalendarWorkspace from "./transactions/CalendarWorkspace";
import DashboardPrototype from "./dashboard/DashboardPrototype";
import InvestmentsWorkspace from "./transactions/InvestmentsWorkspace";
import WealthWorkspace from "./transactions/WealthWorkspace";
import ReportsWorkspace from "./transactions/ReportsWorkspace";
import SecureAccessPanel from "./SecureAccessPanel";
import WorkspaceSyncPanel from "./WorkspaceSyncPanel";
import { connectWorkspaceSync, readWorkspaceImportPreflightState, resolveWorkspaceConflict, stopWorkspaceSync } from "./auth/workspace-sync-runtime";
import { getWorkspaceSnapshot, hydrateWorkspaceFromRemote, setWorkspaceSyncBootstrapPending } from "./transactions/store";
import { isTestWorkspaceEnabled, loadTestWorkspaceSnapshot, resetTestWorkspaceSnapshot, serializeWorkspaceBackup, previewWorkspaceImport, restoreWorkspaceBackup, WORKSPACE_STORAGE_KEY, type WorkspaceImportPreview } from "./transactions/store";
import { convertLegacyBackup, type LegacyMigrationResult } from "./transactions/legacy-migration";
import { buildLegacyMigrationManifest, verifyMigrationSourceFingerprint, type MigrationDryRunManifest } from "./transactions/legacy-migration-safety";
import { buildLegacyImportPreflight, type LegacyImportPreflight } from "./transactions/legacy-import-preflight";
import { runProductionLegacyImport, runSyntheticStagingLegacyImport } from "./transactions/legacy-import-settings-runner";
import { createSyntheticLegacyBackupFixture, isApprovedSyntheticLegacyFixture } from "./transactions/synthetic-legacy-fixture";
import { createLocalCheckpointNow, getLocalBackupStatus, listLocalCheckpoints, readLocalCheckpoint, subscribeLocalBackupStatus, type BackupStatus, type LocalCheckpoint } from "./backup/backup-manager";
import { getWorkspaceWriteLock, subscribeWorkspaceWriteLock } from "./auth/workspace-write-gate";
import { inspectLegacyImportRecoveryAtStartup } from "./transactions/legacy-import-startup-recovery";
import LegacyImportRecoveryPanel from "./transactions/LegacyImportRecoveryPanel";

type SectionId = "dashboard" | "activity" | "accounts" | "more" | "investments" | "lending" | "recurring" | "reports" | "budgets" | "goals" | "calendar" | "wealth" | "datahealth" | "settings";

function NavIcon({ section }: { section: SectionId }) {
  const paths: Record<SectionId, string> = {
    dashboard: "M3.5 10.5 12 3.5l8.5 7v10h-6v-6h-5v6h-6z",
    activity: "M4 19V5m0 14h16M8 15l3-4 3 2 5-7",
    accounts: "M3.5 5h17v14h-17z M3.5 9h17 M7 15h4",
    more: "M5 12h.01 M12 12h.01 M19 12h.01",
    investments: "M4 18V6 M4 18h16 M7 15l4-4 3 2 5-7",
    lending: "M4 8h14m-4-4 4 4-4 4 M20 16H6m4-4-4 4 4 4",
    recurring: "M20 7v5h-5 M4 17v-5h5 M5.5 9A7 7 0 0 1 18 6l2 6 M4 12l2 6a7 7 0 0 0 12.5-3",
    reports: "M5 19V9h3v10 M10.5 19V5h3v14 M16 19v-7h3v7",
    budgets: "M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12z M12 3.5v8.5h8.5",
    goals: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 12h.01",
    calendar: "M4 6h16v14H4z M8 3.5v5 M16 3.5v5 M4 10h16 M8 13h.01 M12 13h.01 M16 13h.01",
    wealth: "M12 3.5 20 9 12 20.5 4 9z M4 9h16 M12 3.5 9 9l3 11.5L15 9",
    datahealth: "M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6z M8 12l2.5 2.5L16 9",
    settings: "M12 8.25a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5Z M19.2 13.9a7.6 7.6 0 0 0 0-3.8l1.35-1.05-1.5-2.6-1.65.55a7.8 7.8 0 0 0-3.3-1.9L13.8 3.4h-3.6l-.3 1.7a7.8 7.8 0 0 0-3.3 1.9l-1.65-.55-1.5 2.6L4.8 10.1a7.6 7.6 0 0 0 0 3.8l-1.35 1.05 1.5 2.6 1.65-.55a7.8 7.8 0 0 0 3.3 1.9l.3 1.7h3.6l.3-1.7a7.8 7.8 0 0 0 3.3-1.9l1.65.55 1.5-2.6z",
  };
  return <span className="nav-icon" aria-hidden="true"><svg className="tab-icon" viewBox="0 0 24 24"><path d={paths[section]} /></svg></span>;
}

const primaryNav: { id: SectionId; label: string; icon: string }[] = [
  { id: "dashboard", label: "Home", icon: "⌂" },
  { id: "activity", label: "Activity", icon: "↕" },
  { id: "accounts", label: "Accounts", icon: "▤" },
  { id: "more", label: "More", icon: "•••" },
];
const moreNav = [{"id":"investments","label":"Investments","icon":"₹","description":"Portfolio value and returns"},{"id":"lending","label":"Personal Lending","icon":"↔","description":"Money lent, repayments and interest"},{"id":"recurring","label":"Payments & Recurring","icon":"↻","description":"One-time payments and regular reminders"},{"id":"reports","label":"Reports","icon":"▥","description":"Cash flow, spending and monthly trends"},{"id":"budgets","label":"Budgets","icon":"◷","description":"Monthly limits and alerts"},{"id":"goals","label":"Savings Goals","icon":"◎","description":"Targets and progress"},{"id":"calendar","label":"Calendar","icon":"▦","description":"Daily transaction timeline"},{"id":"wealth","label":"Wealth","icon":"◈","description":"Assets and liabilities"},{"id":"datahealth","label":"Data Health","icon":"✓","description":"Review possible record inconsistencies"},{"id":"settings","label":"Settings & Backups","icon":"⚙","description":"Appearance and local data tools"}];
const sectionDescriptions: Record<string, string> = {
  activity: "Income, expenses, investments and transfers in one clear timeline.",
  accounts: "Your bank accounts and separate cash wallet, together in one place.",
  investments: "Review your manually maintained investment portfolio and valuations.",
  lending: "Track borrowers, principal, repayments, interest and the lending pool.",
  recurring: "Keep one-time commitments and recurring payment reminders organised.",
  reports: "Understand cash flow, spending patterns and monthly trends.",
  budgets: "Set monthly spending limits and keep an eye on progress.",
  goals: "Set savings targets and review progress towards each goal.",
  calendar: "Explore money movements by day and month.",
  wealth: "See assets, liabilities and your estimated overall financial position.",
  datahealth: "Review data-quality checks and possible record inconsistencies.",
  settings: "Manage local data files and app preferences.",
};
function StagingTestDataTools() {
  const [notice, setNotice] = useState("");
  if (!isTestWorkspaceEnabled()) return null;
  function run(action: "load" | "reset") {
    const message = action === "load"
      ? "Load the synthetic test dataset into this isolated test workspace? Your normal staging workspace is stored separately and will not be changed."
      : "Reset this isolated test workspace to the original synthetic test dataset? Changes made in test mode will be replaced.";
    if (!window.confirm(message)) return;
    try {
      if (action === "load") loadTestWorkspaceSnapshot();
      else resetTestWorkspaceSnapshot();
      setNotice(action === "load" ? "Synthetic test data loaded." : "Test workspace restored to its baseline dataset.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not update the test workspace.");
    }
  }
  return <section className="panel" style={{ marginBottom: 24, padding: 18, border: "1px solid #d8e3c7", background: "#fbfdf6", borderRadius: 16 }}>
    <p className="eyebrow" style={{ margin: "0 0 6px", color: "#536b32" }}>STAGING ONLY · SYNTHETIC DATA</p>
    <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>Test workspace</h2>
    <p style={{ margin: "0 0 14px", lineHeight: 1.5 }}>This workspace uses a separate browser-storage key from the normal preview. Load a realistic synthetic dataset for Accounts, Activity, Investments, Cash, Lending and the Lending Pool. No production records or normal staging data are changed.</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
      <button type="button" onClick={() => run("load")} style={{ padding: "11px 16px", border: 0, borderRadius: 10, background: "#C7F36B", color: "#172B36", fontWeight: 700 }}>Load sample data</button>
      <button type="button" onClick={() => run("reset")} style={{ padding: "11px 16px", border: "1px solid #cbd5c0", borderRadius: 10, background: "#fff", color: "#172B36", fontWeight: 700 }}>Reset sample data</button>
    </div>
    {notice && <p role="status" style={{ margin: "12px 0 0", fontWeight: 600 }}>{notice}</p>}
  </section>;
}

type AppearancePreference = "light" | "dark" | "system";

function SettingsWorkspace({ appearance, onAppearanceChange }: { appearance: AppearancePreference; onAppearanceChange: (value: AppearancePreference) => void }) {
  const selectedChoice = appearance === "dark" ? "Dark" : appearance === "system" ? "System" : "Light";
  const choices: { value: AppearancePreference; label: string; description: string; icon: string }[] = [
    { value: "light", label: "Light", description: "A bright, clear workspace.", icon: "☀" },
    { value: "dark", label: "Dark", description: "A softer look for low-light use.", icon: "☾" },
    { value: "system", label: "System", description: "Follow your device appearance automatically.", icon: "◐" },
  ];
  const [importDraft, setImportDraft] = useState("");
  const [importPreview, setImportPreview] = useState<WorkspaceImportPreview | null>(null);
  const [legacyPreview, setLegacyPreview] = useState<LegacyMigrationResult | null>(null);
  const [legacyManifest, setLegacyManifest] = useState<MigrationDryRunManifest | null>(null);
  const [legacyPreflight, setLegacyPreflight] = useState<LegacyImportPreflight | null>(null);
  const [legacyPreflightMessage, setLegacyPreflightMessage] = useState("");
  const [legacyFileName, setLegacyFileName] = useState("");
  const [legacySourceBytes, setLegacySourceBytes] = useState<Uint8Array | null>(null);
  const [dataMessage, setDataMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [backupStatus, setBackupStatus] = useState<BackupStatus>(() => getLocalBackupStatus(WORKSPACE_STORAGE_KEY));
  const [checkpoints, setCheckpoints] = useState<Omit<LocalCheckpoint, "payload">[]>([]);
  useEffect(() => {
    let active = true;
    const refresh = () => {
      void listLocalCheckpoints(WORKSPACE_STORAGE_KEY).then(rows => {
        if (!active) return;
        setCheckpoints(rows);
        const current = getLocalBackupStatus(WORKSPACE_STORAGE_KEY);
        if (current.state === "idle" && rows.length) {
          setBackupStatus({ ...current, lastSuccessAt: rows[0].createdAt, checkpointCount: rows.length, message: "Local recovery points are available on this device." });
        } else {
          setBackupStatus({ ...current, checkpointCount: rows.length });
        }
      }).catch(() => { if (active) setCheckpoints([]); });
    };
    refresh();
    const unsubscribe = subscribeLocalBackupStatus((scope, status) => {
      if (scope === WORKSPACE_STORAGE_KEY && active) { setBackupStatus(status); refresh(); }
    });
    return () => { active = false; unsubscribe(); };
  }, []);
  async function createRecoveryPoint() {
    try {
      await createLocalCheckpointNow(serializeWorkspaceBackup(), WORKSPACE_STORAGE_KEY);
      setBackupStatus(getLocalBackupStatus(WORKSPACE_STORAGE_KEY));
      setCheckpoints(await listLocalCheckpoints(WORKSPACE_STORAGE_KEY));
    } catch (error) { setDataMessage(error instanceof Error ? error.message : "Could not create a local recovery point."); }
  }
  async function restoreRecoveryPoint(id: string) {
    if (!window.confirm("Restore this recovery point? It will replace the current workspace on this device. Export your current data first if you may need it.")) return;
    try {
      const checkpoint = await readLocalCheckpoint(id);
      if (!checkpoint) throw new Error("This recovery point is no longer available.");
      const result = restoreWorkspaceBackup(checkpoint.payload);
      setDataMessage(`Local recovery point restored. ${result.totalRecords} records loaded.`);
      setCheckpoints(await listLocalCheckpoints(WORKSPACE_STORAGE_KEY));
    } catch (error) { setDataMessage(error instanceof Error ? error.message : "Could not restore this recovery point."); }
  }
  function exportBackup() {
    try {
      const blob = new Blob([serializeWorkspaceBackup()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `my-money-local-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor); anchor.click(); anchor.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDataMessage("Local data file exported. Store it somewhere private and secure.");
    } catch (error) { setDataMessage(error instanceof Error ? error.message : "Could not export this workspace."); }
  }
  async function selectImport(file?: File) {
    setImportDraft(""); setImportPreview(null); setDataMessage("");
    if (!file) return;
    setBusy(true);
    try {
      const raw = await file.text();
      const preview = previewWorkspaceImport(raw);
      setImportDraft(raw); setImportPreview(preview);
      setDataMessage("File validated. Review the record counts before replacing this workspace.");
    } catch (error) { setDataMessage(error instanceof Error ? error.message : "Could not validate this file."); }
    finally { setBusy(false); }
  }
  async function previewLegacyFile(file?: File) {
    setLegacyPreview(null); setLegacyManifest(null); setLegacyPreflight(null); setLegacyPreflightMessage(""); setLegacyFileName(""); setLegacySourceBytes(null);
    if (!file) return;
    setBusy(true);
    try {
      const sourceBytes = new Uint8Array(await file.arrayBuffer());
      const sourceText = new TextDecoder("utf-8", { fatal: true }).decode(sourceBytes);
      setLegacySourceBytes(sourceBytes);
      const parsed: unknown = JSON.parse(sourceText);
      const result = convertLegacyBackup(parsed);
      const manifest = await buildLegacyMigrationManifest(sourceText, result, undefined, undefined, sourceBytes);
      setLegacyFileName(file.name);
      setLegacyPreview(result);
      setLegacyManifest(manifest);
      if (result.candidate) {
        try {
          const verified = await verifyMigrationSourceFingerprint(sourceBytes, manifest.source.sha256);
          const remote = await readWorkspaceImportPreflightState();
          const preflight = buildLegacyImportPreflight({
            ...remote,
            candidate: result.candidate,
            sourceFingerprintVerified: verified,
            mapperErrorCount: result.issues.filter(item => item.severity === "error").length,
            mutationInFlight: remote.mutationInFlight
          });
          setLegacyPreflight(preflight);
        } catch (error) {
          setLegacyPreflightMessage(error instanceof Error ? error.message : "The live workspace could not be safely checked.");
        }
      }
      const stagingOrigin = window.location.hostname === "staging-next.mymoney-next-staging.pages.dev";
      const approvedStagingFixture = isApprovedSyntheticLegacyFixture(sourceBytes);
      setDataMessage(stagingOrigin && !approvedStagingFixture
        ? "Rejected for staging import: this is not the exact approved v2 synthetic fixture. Download the v2 file (filename ends in -v2.json); no data was imported."
        : result.issues.some(item => item.severity === "error")
          ? "Dry run finished. Review the blocking issues below; nothing was imported."
          : "Dry run finished. The candidate is reviewable; nothing was imported.");
    } catch (error) {
      setDataMessage(error instanceof Error ? error.message : "Could not read this legacy backup file.");
    } finally { setBusy(false); }
  }
  async function downloadSyntheticLegacyFixture() {
    const fixture = createSyntheticLegacyBackupFixture();
    const sourceText = JSON.stringify(fixture, null, 2);
    const sourceBytes = new TextEncoder().encode(sourceText);
    const digest = await crypto.subtle.digest("SHA-256", sourceBytes);
    const sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    const blob = new Blob([sourceBytes], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "my-money-synthetic-legacy-staging-fixture-v2.json";
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDataMessage(`Downloaded v2 synthetic fixture · marker ${fixture.__fm01kSyntheticFixture} · SHA-256 ${sha256}. Select this exact v2 file with “Choose legacy backup”.`);
  }
  async function runSyntheticLegacyImport() {
    if (!legacyPreview?.candidate || !legacyManifest || !legacyPreflight?.eligible || !legacySourceBytes
      || !isApprovedSyntheticLegacyFixture(legacySourceBytes)) return;
    const confirmed = window.confirm(
      "This will replace the authenticated STAGING workspace with the selected converted backup. Continue only if this file contains synthetic test data and no personal financial information. Never select your real My Money backup."
    );
    if (!confirmed) return;
    setBusy(true);
    try {
      const result = await runSyntheticStagingLegacyImport({
        candidate: legacyPreview.candidate,
        sourceBytes: legacySourceBytes,
        sourceSha256: legacyManifest.source.sha256,
        mapperVersion: legacyManifest.mapperVersion,
        mapperErrorCount: legacyPreview.issues.filter(item => item.severity === "error").length
      });
      if (result.outcome === "committed") {
        setDataMessage("Synthetic staging migration committed. The server read-back, full collection reconciliation and audit evidence passed.");
        setLegacyPreview(null); setLegacyManifest(null); setLegacyPreflight(null); setLegacyPreflightMessage(""); setLegacyFileName(""); setLegacySourceBytes(null);
      } else if (result.outcome === "not_committed") {
        setDataMessage(result.reason ?? "The synthetic import was not committed. The original staging workspace is unchanged.");
      } else {
        setDataMessage("Migration is safely blocked and workspace editing/sync remain paused: " + (result.reason ?? "review recovery before continuing."));
      }
    } catch (error) {
      setDataMessage(error instanceof Error ? error.message : "Synthetic staging migration could not start. No import was confirmed.");
    } finally {
      setBusy(false);
    }
  }
  async function runProductionLegacyImportFromSettings() {
    if (!legacyPreview?.candidate || !legacyManifest || !legacyPreflight?.eligible || !legacySourceBytes || isApprovedSyntheticLegacyFixture(legacySourceBytes)) return;
    const confirmed = window.confirm("This will upload your selected personal financial backup to your authenticated PRODUCTION My Money workspace and replace its current records in one atomic operation. A verified local rollback checkpoint and recovery journal will be created first. Do not continue unless the dry-run preview is correct. Continue?");
    if (!confirmed) return;
    setBusy(true);
    try {
      const result = await runProductionLegacyImport({ candidate: legacyPreview.candidate, sourceBytes: legacySourceBytes, sourceSha256: legacyManifest.source.sha256, mapperVersion: legacyManifest.mapperVersion, mapperErrorCount: legacyPreview.issues.filter(item => item.severity === "error").length });
      if (result.outcome === "committed") {
        setDataMessage("Production migration committed. The server read-back, full collection reconciliation and audit evidence passed.");
        setLegacyPreview(null); setLegacyManifest(null); setLegacyPreflight(null); setLegacyPreflightMessage(""); setLegacyFileName(""); setLegacySourceBytes(null);
      } else if (result.outcome === "not_committed") setDataMessage(result.reason ?? "The production import was not committed. The original workspace is unchanged.");
      else setDataMessage("Migration is safely blocked and workspace editing/sync remain paused: " + (result.reason ?? "review recovery before continuing."));
    } catch (error) {
      setDataMessage(error instanceof Error ? error.message : "Production migration could not start. No import was confirmed.");
    } finally { setBusy(false); }
  }
  function confirmImport() {
    if (!importDraft || !importPreview) return;
    setBusy(true);
    try {
      const result = restoreWorkspaceBackup(importDraft);
      setImportDraft(""); setImportPreview(null);
      setDataMessage(`Workspace restored successfully. ${result.totalRecords} records loaded; a restore event was added to Audit History.`);
    } catch (error) { setDataMessage(error instanceof Error ? error.message : "Restore failed. Your current workspace remains active."); }
    finally { setBusy(false); }
  }
  return <section id="settings-workspace" className="section-workspace settings-workspace">
    <div className="section-heading"><p className="eyebrow">MAKE IT YOURS</p><h1>Settings</h1><p className="welcome-copy">Your app preferences and local data tools.</p></div>
    <SecureAccessPanel />
    <WorkspaceSyncPanel onRetry={() => { setWorkspaceSyncBootstrapPending(true); void inspectLegacyImportRecoveryAtStartup().then(recovery => recovery.status === "clear" ? connectWorkspaceSync(getWorkspaceSnapshot, hydrateWorkspaceFromRemote) : undefined).finally(() => setWorkspaceSyncBootstrapPending(false)); }} onResolveConflict={(preference) => { void resolveWorkspaceConflict(preference); }} />
    <section className="settings-card" aria-labelledby="settings-appearance-title">
      <details className="settings-appearance-disclosure">
        <summary className="settings-appearance-summary">
          <span className="settings-card-icon" aria-hidden="true">◐</span>
          <span className="settings-appearance-summary-copy"><strong id="settings-appearance-title">Appearance</strong><small>Choose how My Money looks on this device.</small></span>
          <span className="settings-current-choice">{selectedChoice}</span>
          <svg className="settings-disclosure-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5"/></svg>
        </summary>
        <div className="settings-appearance-options" role="group" aria-label="Appearance preference">
          {choices.map((choice) => <button type="button" key={choice.value} className={"settings-appearance-option" + (appearance === choice.value ? " selected" : "")} aria-pressed={appearance === choice.value} onClick={() => onAppearanceChange(choice.value)}><span className="settings-choice-icon" aria-hidden="true">{choice.icon}</span><span className="settings-choice-copy"><strong>{choice.label}</strong><small>{choice.description}</small></span><span className="settings-choice-check" aria-hidden="true">{appearance === choice.value ? "✓" : ""}</span></button>)}
        </div>
        <p className="settings-footnote">Your choice is saved on this device and applies across all pages.</p>
      </details>
    </section>
    <section className="settings-card" aria-labelledby="settings-recovery-title">
      <div className="settings-card-heading"><span className="settings-card-icon" aria-hidden="true">◷</span><span><h2 id="settings-recovery-title">Automatic local recovery</h2><p>Recent recovery points saved on this device.</p></span></div>
      <p className="settings-footnote">After a change is saved, My Money queues a recovery point and stores it in this browser. The latest five points are retained for this workspace. These copies stay on this device and are not uploaded anywhere.</p>
      <p className="settings-footnote" role="status" aria-live="polite"><strong>{backupStatus.state === "queued" ? "Queued" : backupStatus.state === "saving" ? "Saving" : backupStatus.state === "error" ? "Needs attention" : backupStatus.state === "saved" ? "Saved" : "Ready"}:</strong> {backupStatus.message}{backupStatus.lastSuccessAt ? ` Last saved ${new Date(backupStatus.lastSuccessAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}.` : ""}</p>
      <div className="settings-data-actions">
        <button type="button" className="ds-button ds-button--secondary" onClick={() => void createRecoveryPoint()}>Create recovery point now</button>
      </div>
      {checkpoints.length > 0 ? <ul className="settings-checkpoint-list">{checkpoints.map(item => <li key={item.id}>
        <span><strong>{new Date(item.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</strong><small>{item.recordCount} records · on this device</small></span>
        <button type="button" className="ds-button ds-button--ghost" onClick={() => void restoreRecoveryPoint(item.id)}>Restore</button>
      </li>)}</ul> : <p className="settings-footnote">No local recovery points have been created yet.</p>}
      <p className="settings-footnote">Important: browser recovery points are not an off-device backup. Clearing website data, losing this device or browser storage eviction can remove them. Keep using Export local data for a portable copy. Remote backup is not connected.</p>
    </section>
    <section className="settings-card" aria-labelledby="settings-legacy-title">
      <div className="settings-card-heading"><span className="settings-card-icon" aria-hidden="true">⌕</span><span><h2 id="settings-legacy-title">Legacy backup · dry run</h2><p>Check an older My Money backup before any migration decision.</p></span></div>
      <p className="settings-footnote">The file is read locally in this browser. Staging accepts only the exact synthetic fixture. Production has a separate owner-authenticated import action that appears only after a successful dry run and requires explicit confirmation.</p>
      {window.location.hostname === "staging-next.mymoney-next-staging.pages.dev" && !isTestWorkspaceEnabled() && <div className="settings-data-actions">
        <button type="button" className="ds-button ds-button--secondary" disabled={busy} onClick={downloadSyntheticLegacyFixture}>Download synthetic test backup</button>
      </div>}
      <div className="settings-data-actions">
        <label className="ds-button ds-button--secondary settings-import-label">Choose legacy backup<input type="file" accept="application/json,.json" disabled={busy} onChange={(event) => void previewLegacyFile(event.currentTarget.files?.[0])} /></label>
        {legacyPreview && <button type="button" className="ds-button ds-button--ghost" onClick={() => { setLegacyPreview(null); setLegacyManifest(null); setLegacyPreflight(null); setLegacyPreflightMessage(""); setLegacyFileName(""); setLegacySourceBytes(null); }}>Clear dry run</button>}
      </div>
      {legacyPreview && <div className="settings-import-preview" role="region" aria-label="Legacy migration dry-run results">
        <strong>{legacyFileName} · {legacyPreview.candidate ? "Candidate checks passed" : "Review required"}</strong>
        {legacyManifest && <p><strong>Source SHA-256:</strong> <code style={{ overflowWrap: "anywhere" }}>{legacyManifest.source.sha256}</code><br />{legacyManifest.source.byteLength.toLocaleString("en-IN")} bytes · mapper {legacyManifest.mapperVersion} · {legacyManifest.source.totalRecordCount} source records including {legacyManifest.source.nestedRepaymentCount} nested repayments.</p>}
        <p>{legacyPreview.candidate ? "A conversion candidate was built in memory. It has not changed this workspace." : "Blocking issues were found. No candidate can be used for import."} The manifest is a local dry-run summary only; no source file is uploaded or changed.</p>
        {legacyManifest && <p>{legacyManifest.diagnostics.blockingCount} blocking issues · {legacyManifest.diagnostics.warningCount} warnings · import eligible: {String(legacyManifest.importEligible)}.</p>}
        {legacyManifest?.target.collectionCounts && <p>{legacyManifest.target.totalRecordCount} remote records across {Object.keys(legacyManifest.target.collectionCounts).length} synced collections · {legacyManifest.target.settingsCount} non-default settings · {legacyManifest.target.retainedLocalAuditCount} local audit events retained separately.</p>}
        {legacyPreflight && <div className="settings-migration-preflight" role="region" aria-label="Read-only live workspace preflight">
          <p><strong>Live workspace comparison · revision {legacyPreflight.workspaceRevision}</strong></p>
          <p>{legacyPreflight.changes.inserts} inserts · {legacyPreflight.changes.updates} updates · {legacyPreflight.changes.deletes} deletes · {legacyPreflight.changes.settings} settings changes · {legacyPreflight.changes.total} total atomic changes.</p>
          <p>Exact request size: {legacyPreflight.requestByteLength === null ? "not calculated (change limit exceeded or revision unavailable)" : `${legacyPreflight.requestByteLength.toLocaleString("en-IN")} bytes`} · limits: {legacyPreflight.limits.maxChanges} changes / {legacyPreflight.limits.maxRequestBytes.toLocaleString("en-IN")} bytes.</p>
          <p><strong>{legacyPreflight.eligible ? "Preflight checks passed" : "Preflight blocked"}</strong></p>
          {legacyPreflight.blockers.length > 0 && <ul>{legacyPreflight.blockers.map((item, index) => <li key={index}>{item}</li>)}</ul>}
          {legacyPreflight.eligible && legacyPreview.candidate && legacySourceBytes
            && isApprovedSyntheticLegacyFixture(legacySourceBytes)
            && window.location.hostname === "staging-next.mymoney-next-staging.pages.dev"
            && !isTestWorkspaceEnabled() && <div className="settings-data-actions">
              <button type="button" className="ds-button ds-button--primary" disabled={busy} onClick={() => void runSyntheticLegacyImport()}>
                Run synthetic staging migration
              </button>
            </div>}
        </div>}
        {legacyPreflightMessage && <p role="status"><strong>Live workspace preflight unavailable:</strong> {legacyPreflightMessage}</p>}
        {window.location.hostname === "mymoney-next.pages.dev" && !isTestWorkspaceEnabled() && new URLSearchParams(window.location.search).get("testData") !== "1" && legacyPreview?.candidate && legacyManifest && legacyPreflight?.eligible && legacyPreflight.changes.total > 0 && legacySourceBytes && !isApprovedSyntheticLegacyFixture(legacySourceBytes) && <div className="settings-data-actions">
          <button type="button" className="ds-button ds-button--primary" disabled={busy} onClick={() => void runProductionLegacyImportFromSettings()}>Import into production</button>
        </div>}
        {legacyManifest?.diagnostics.unmappedSettings.length ? <p>Settings not mapped: {legacyManifest.diagnostics.unmappedSettings.join(", ")}.</p> : null}
        <ul>{Object.entries(legacyPreview.counts).map(([key, value]) => <li key={key}>{key.replace(/([A-Z])/g, " $1")}: {value}</li>)}</ul>
        {legacyPreview.financialProjection && <div className="settings-migration-projection">
          <p><strong>Projected balances through {legacyPreview.financialProjection.asOfDate}</strong></p>
          <p>{legacyPreview.financialProjection.accountPostingCount} account postings · {legacyPreview.financialProjection.poolPostingCount} Lending Pool postings</p>
          <ul>{legacyPreview.financialProjection.accountBalances.map(account => <li key={account.accountId}>{account.name}: {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(account.calculatedMinor / 100)}</li>)}</ul>
          {legacyPreview.financialProjection.poolBalanceMinor !== null && <p>Projected Lending Pool balance: {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(legacyPreview.financialProjection.poolBalanceMinor / 100)}</p>}
          <p>These are calculated projections, not lender or bank statement reconciliations.</p>
        </div>}
        <p><strong>{legacyPreview.issues.filter(item => item.severity === "error").length} blocking issues · {legacyPreview.issues.filter(item => item.severity === "warning").length} warnings</strong></p>
        {legacyPreview.issues.length > 0 && <ul>{legacyPreview.issues.slice(0, 30).map((item, index) => <li key={index}><strong>{item.collection}{item.field ? ` · ${item.field}` : ""}:</strong> {item.message}</li>)}</ul>}
        {legacyPreview.issues.length > 30 && <p>Showing the first 30 issues. The complete source file remains unchanged.</p>}
      </div>}
      <p className="settings-footnote">The dry run processes the selected file in this browser and does not upload it. The live comparison performs authenticated read-only workspace reads. Staging import is restricted to the synthetic fixture; production import requires a separate explicit confirmation after all checks pass.</p>
    </section>
    <LegacyImportRecoveryPanel preview={legacyPreview} manifest={legacyManifest} />
    <section className="settings-card" aria-labelledby="settings-data-title">
      <div className="settings-card-heading"><span className="settings-card-icon" aria-hidden="true">↗</span><span><h2 id="settings-data-title">Local data file</h2><p>Export a private copy or restore a validated file.</p></span></div>
      <p className="settings-footnote">This is a device-local JSON file, not cloud backup or sync. Files contain financial records: keep them private. The current public staging preview is for synthetic test data only—never import personal financial data here.</p>
      <div className="settings-data-actions">
        <button type="button" className="ds-button ds-button--primary" onClick={exportBackup}>Export local data</button>
        <label className="ds-button ds-button--secondary settings-import-label">Choose backup file<input type="file" accept="application/json,.json" disabled={busy} onChange={(event) => void selectImport(event.currentTarget.files?.[0])} /></label>
      </div>
      <p className="settings-footnote">To restore, tap <strong>Choose backup file</strong> and select a My Money JSON backup from the iPhone Files picker. The validation summary and Replace / Cancel actions appear only after a compatible file is selected. There is no in-app list of saved backup files.</p>
      {importPreview && <div className="settings-import-preview" role="region" aria-label="Import preview">
        <strong>Validated file · {importPreview.totalRecords} records</strong>
        <p>Restoring will replace all records in this local workspace. The current workspace will not be merged.</p>
        <ul>{Object.entries(importPreview.recordCounts).map(([key, value]) => <li key={key}>{key.replace(/([A-Z])/g, " $1")}: {value}</li>)}</ul>
        <button type="button" className="ds-button ds-button--primary" disabled={busy} onClick={confirmImport}>Replace local workspace</button>
        <button type="button" className="ds-button ds-button--ghost" disabled={busy} onClick={() => { setImportDraft(""); setImportPreview(null); }}>Cancel</button>
      </div>}
      {dataMessage && <p className="settings-footnote" role="status">{dataMessage}</p>}
      <p className="settings-footnote">Import accepts the current versioned format only. Invalid, incomplete or incompatible files are rejected without changing the current workspace. Google Drive sync and production backup integration remain unavailable in this preview.</p>
    </section>
  </section>;
}

type LoanFocus = { loanId: string; repaymentId?: string } | null;
function SectionWorkspace({ section, onNavigate, focusTransactionId, focusLoan, appearance, onAppearanceChange, onOpenTransaction, onOpenLoan, onTransactionFocusHandled, onLoanFocusHandled }: {
  section: SectionId; onNavigate: (section: SectionId) => void; focusTransactionId: string | null; focusLoan: LoanFocus; appearance: AppearancePreference; onAppearanceChange: (value: AppearancePreference) => void;
  onOpenTransaction: (id: string) => void; onOpenLoan: (loanId: string, repaymentId?: string) => void;
  onTransactionFocusHandled: () => void; onLoanFocusHandled: () => void;
}) {
  const selected = moreNav.find((item) => item.id === section);
  if (section === "settings") return <SettingsWorkspace appearance={appearance} onAppearanceChange={onAppearanceChange} />;
  if (section === "more") return <section className="section-workspace">
    <div className="section-heading"><p className="eyebrow">YOUR FINANCIAL TOOLKIT</p><h1>More</h1><p className="welcome-copy">Planning, reports and specialist tools, all easy to reach.</p></div>
    <StagingTestDataTools />
    <div className="more-menu-grid">{moreNav.map((item) => <button type="button" className="more-menu-card" key={item.id} onClick={() => onNavigate(item.id as SectionId)}><span className="more-menu-icon" aria-hidden="true"><NavIcon section={item.id as SectionId} /></span><span className="more-menu-copy"><strong>{item.label}</strong><small>{item.description}</small></span><span className="more-menu-arrow" aria-hidden="true">›</span></button>)}</div>
  </section>;
  if (section === "reports") return <ReportsWorkspace onOpenTransaction={onOpenTransaction} onBack={() => onNavigate("more")} />;
  if (section === "activity") return <TransactionsWorkspace mode="activity" focusTransactionId={focusTransactionId} onFocusHandled={onTransactionFocusHandled} />;
  if (section === "accounts") return <TransactionsWorkspace mode="accounts" />;
  if (section === "investments") return <><button type="button" className="workspace-back-link workspace-back-top" onClick={() => onNavigate("more")}>← Back to More</button><InvestmentsWorkspace /></>;
  if (section === "wealth") return <><button type="button" className="workspace-back-link workspace-back-top" onClick={() => onNavigate("more")}>← Back to More</button><WealthWorkspace onNavigate={onNavigate} /></>;
  if (section === "datahealth") return <><button type="button" className="workspace-back-link workspace-back-top" onClick={() => onNavigate("more")}>← Back to More</button><StagingTestDataTools /><DataHealth onOpenTransaction={onOpenTransaction} onOpenLoan={onOpenLoan} onNavigate={(section) => onNavigate(section as SectionId)} /><CashLegacyReview /><AuditHistory onBack={() => onNavigate("more")} /></>;
  if (section === "lending") return <><button type="button" className="workspace-back-link workspace-back-top" onClick={() => onNavigate("more")}>← Back to More</button><LendingWorkspace focusLoanId={focusLoan?.loanId ?? null} focusRepaymentId={focusLoan?.repaymentId ?? null} onFocusHandled={onLoanFocusHandled} /></>;
  if (section === "budgets" || section === "goals") return <><button type="button" className="workspace-back-link workspace-back-top" onClick={() => onNavigate("more")}>← Back to More</button><PlanningWorkspace mode={section} onOpenTransaction={onOpenTransaction} /></>;
  if (section === "recurring") return <><button type="button" className="workspace-back-link workspace-back-top" onClick={() => onNavigate("more")}>← Back to More</button><PaymentsWorkspace /></>;
  if (section === "calendar") return <><button type="button" className="workspace-back-link workspace-back-top" onClick={() => onNavigate("more")}>← Back to More</button><CalendarWorkspace onOpenTransaction={onOpenTransaction} onOpenPlanning={() => onNavigate("recurring")} /></>;
  return <section className="section-workspace">
    <button type="button" className="workspace-back-link workspace-back-top" onClick={() => onNavigate("more")}>← Back to More</button>
    <div className="section-heading"><p className="eyebrow">MY MONEY · WORKSPACE</p><h1>{selected?.label ?? "Section"}</h1><p className="welcome-copy">{sectionDescriptions[section] ?? selected?.description}</p></div>
    <div className="panel workspace-panel"><div className="workspace-empty-icon" aria-hidden="true">{selected ? <NavIcon section={selected.id as SectionId} /> : null}</div><h2>{selected?.label ?? "Section"} workspace</h2><p>This section is now part of the navigation. Its full functionality will be implemented and tested as a separate milestone.</p><span className="panel-context">Navigation ready · Module not implemented</span></div>
  </section>;
}

function App() {
  const [appearance, setAppearance] = useState<AppearancePreference>(() => { try { const saved = localStorage.getItem("mymoney-appearance"); return saved === "dark" || saved === "system" ? saved : "light"; } catch { return "light"; } });
  const [writeLock, setWriteLock] = useState(getWorkspaceWriteLock);
  useEffect(() => subscribeWorkspaceWriteLock(setWriteLock), []);
  const [systemDark, setSystemDark] = useState(() => typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)").matches : false);
  const theme: "light" | "dark" = appearance === "system" ? (systemDark ? "dark" : "light") : appearance;
  const [activeSection, setActiveSection] = useState<SectionId>(() => {
    const requested = new URLSearchParams(window.location.search).get("section");
    const allowed: SectionId[] = ["dashboard", "activity", "accounts", "more", "investments", "lending", "recurring", "reports", "budgets", "goals", "calendar", "wealth", "datahealth", "settings"];
    return requested && allowed.includes(requested as SectionId) ? requested as SectionId : "dashboard";
  });
  const [settingsReturnSection, setSettingsReturnSection] = useState<SectionId>("dashboard");
  const [focusTransactionId, setFocusTransactionId] = useState<string | null>(null);
  const [focusLoan, setFocusLoan] = useState<LoanFocus>(null);
  const [contextualSection, setContextualSection] = useState<SectionId | null>(() => {
    const requested = new URLSearchParams(window.location.search).get("section") as SectionId | null;
    return requested && requested !== "settings" && moreNav.some((item) => item.id === requested) ? requested : null;
  });
  useEffect(() => { try { localStorage.setItem("mymoney-appearance", appearance); } catch { /* Preference storage is optional. */ } }, [appearance]);
  useEffect(() => {
    if (import.meta.env.MODE === "test" || isTestWorkspaceEnabled()) { stopWorkspaceSync(); setWorkspaceSyncBootstrapPending(false); return; }
    let active = true;
    let pendingConnections = 0;
    const connect = async () => {
      pendingConnections += 1;
      setWorkspaceSyncBootstrapPending(true);
      try {
        const recovery = await inspectLegacyImportRecoveryAtStartup();
        if (recovery.status === "blocked") return;
        await connectWorkspaceSync(getWorkspaceSnapshot, hydrateWorkspaceFromRemote);
      } finally {
        pendingConnections -= 1;
        if (active && pendingConnections === 0) setWorkspaceSyncBootstrapPending(false);
      }
    };
    const sessionChanged = () => { void connect(); };
    const online = () => { void connect(); };
    void connect();
    window.addEventListener("mymoney:passkey-session-changed", sessionChanged);
    window.addEventListener("online", online);
    return () => {
      active = false;
      window.removeEventListener("mymoney:passkey-session-changed", sessionChanged);
      window.removeEventListener("online", online);
    };
  }, []);

  useEffect(() => {
    if (!window.matchMedia) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(media.matches);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);
  useEffect(() => {
    const syncRoute = () => {
      const requested = new URLSearchParams(window.location.search).get("section") as SectionId | null;
      const allowed: SectionId[] = ["dashboard", "activity", "accounts", "more", "investments", "lending", "recurring", "reports", "budgets", "goals", "calendar", "wealth", "datahealth", "settings"];
      const nextSection = requested && allowed.includes(requested) ? requested : "dashboard";
      setActiveSection(nextSection);
      if (nextSection !== "settings" && moreNav.some((item) => item.id === nextSection)) setContextualSection(nextSection);
    };
    window.addEventListener("popstate", syncRoute);
    return () => window.removeEventListener("popstate", syncRoute);
  }, []);
  function navigateTo(section: SectionId) {
    if (section === "settings" && activeSection !== "settings") setSettingsReturnSection(activeSection);
    const destination = section === "settings" && activeSection === "settings" ? settingsReturnSection : section;
    const url = new URL(window.location.href);
    if (destination === "dashboard") url.searchParams.delete("section");
    else url.searchParams.set("section", destination);
    window.history.pushState({ section: destination }, "", url);
    if (destination !== "settings" && moreNav.some((item) => item.id === destination)) setContextualSection(destination);
    setActiveSection(destination);
  }

  function openTransactionFromHealth(id: string) { setFocusTransactionId(id); setFocusLoan(null); navigateTo("activity"); }
  function openLoanFromHealth(loanId: string, repaymentId?: string) { setFocusLoan({ loanId, repaymentId }); setFocusTransactionId(null); navigateTo("lending"); }

  return (
    <main className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <a className="brand" href="#dashboard" aria-label="My Money dashboard"><span className="brand-symbol">m</span><span>my money<span className="brand-light">.</span></span></a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Workspace navigation">
          {primaryNav.filter((item) => item.id !== "more").map((item) => <button type="button" key={item.id} className={"nav-link" + (activeSection === item.id ? " active" : "")} onClick={() => navigateTo(item.id)} aria-current={activeSection === item.id ? "page" : undefined}><NavIcon section={item.id} />{item.label}</button>)}
          {contextualSection && <button type="button" className={"nav-link contextual-module-link" + (activeSection === contextualSection ? " active" : "")} onClick={() => navigateTo(contextualSection)} aria-current={activeSection === contextualSection ? "page" : undefined}><NavIcon section={contextualSection} />{moreNav.find((item) => item.id === contextualSection)?.label}</button>}
          <button type="button" key="more" className={"nav-link" + (activeSection === "more" ? " active" : "")} onClick={() => navigateTo("more")} aria-current={activeSection === "more" ? "page" : undefined}><NavIcon section="more" />More</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-note"><span className="demo-dot" />Mock environment</div>
          <div className="profile-row"><span className="avatar" aria-hidden="true">M</span><span><strong>Demo workspace</strong><small>Preview account</small></span></div>
        </div>
      </aside>

      <section className="main-area" id="dashboard">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-symbol">m</span><strong>my money<span className="brand-light">.</span></strong></div>
          <div className="breadcrumb">Workspace <span>/</span> <strong>{activeSection === "dashboard" ? "Home" : activeSection === "more" ? "More" : activeSection === "settings" ? "Settings" : moreNav.find((item) => item.id === activeSection)?.label ?? (activeSection === "activity" ? "Activity" : "Accounts")}</strong></div>
          <div className="top-actions">
            <button type="button" className={"settings-quick-action" + (activeSection === "settings" ? " active" : "")} onClick={() => navigateTo("settings")} aria-label={activeSection === "settings" ? "Close Settings" : "Open Settings"} title={activeSection === "settings" ? "Close Settings" : "Settings"} aria-expanded={activeSection === "settings"} aria-controls="settings-workspace"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8.25a3.75 3.75 0 1 0 0 7.5 3.75 3.75 0 0 0 0-7.5Z"/><path d="M19.2 13.9a7.6 7.6 0 0 0 0-3.8l1.35-1.05-1.5-2.6-1.65.55a7.8 7.8 0 0 0-3.3-1.9L13.8 3.4h-3.6l-.3 1.7a7.8 7.8 0 0 0-3.3 1.9l-1.65-.55-1.5 2.6L4.8 10.1a7.6 7.6 0 0 0 0 3.8l-1.35 1.05 1.5 2.6 1.65-.55a7.8 7.8 0 0 0 3.3 1.9l.3 1.7h3.6l.3-1.7a7.8 7.8 0 0 0 3.3-1.9l1.65.55 1.5-2.6z"/></svg></button>
            <span className="avatar top-avatar" aria-label="Demo workspace">M</span>
          </div>
        </header>

        {writeLock && <div className="workspace-write-lock-banner" role="status" aria-live="polite">
          <strong>Workspace temporarily read-only</strong>
          <span>{writeLock.reason}. Your existing records are protected; editing and restore actions are paused until this operation is safely released.</span>
        </div>}
        <div className="content">
          {activeSection === "dashboard" ? <DashboardPrototype onNavigate={navigateTo} theme={theme} onThemeChange={(nextTheme) => setAppearance(nextTheme)} /> : <SectionWorkspace section={activeSection} onNavigate={navigateTo} focusTransactionId={focusTransactionId} focusLoan={focusLoan} appearance={appearance} onAppearanceChange={setAppearance} onOpenTransaction={openTransactionFromHealth} onOpenLoan={openLoanFromHealth} onTransactionFocusHandled={() => setFocusTransactionId(null)} onLoanFocusHandled={() => setFocusLoan(null)} />}
        </div>
      </section>
      <nav className="mobile-tabs" aria-label="Main navigation">
        <button type="button" className={activeSection === "dashboard" ? "active" : ""} onClick={() => navigateTo("dashboard")} aria-current={activeSection === "dashboard" ? "page" : undefined}><NavIcon section="dashboard" /><b>Home</b></button>
        <button type="button" className={activeSection === "activity" ? "active" : ""} onClick={() => navigateTo("activity")} aria-current={activeSection === "activity" ? "page" : undefined}><NavIcon section="activity" /><b>Activity</b></button>
        <button type="button" className={activeSection === "accounts" ? "active" : ""} onClick={() => navigateTo("accounts")} aria-current={activeSection === "accounts" ? "page" : undefined}><NavIcon section="accounts" /><b>Accounts</b></button>
        {contextualSection && <button type="button" className={"contextual-tab" + (activeSection === contextualSection ? " active" : "")} onClick={() => navigateTo(contextualSection)} aria-current={activeSection === contextualSection ? "page" : undefined}><NavIcon section={contextualSection} /><b>{moreNav.find((item) => item.id === contextualSection)?.label}</b></button>}
        <button type="button" className={activeSection === "more" ? "active" : ""} onClick={() => navigateTo("more")} aria-current={activeSection === "more" ? "page" : undefined}><NavIcon section="more" /><b>More</b></button>
      </nav>
    </main>
  );
}
export default App;
