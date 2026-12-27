# FM-01K — Next Backup Foundation

**Status:** Initial local-only foundation proposed for staging review. Google Drive and remote providers are deliberately not connected.

## Product decision

Build the Next backup architecture independently of any cloud authentication or provider. Complete legacy migration and user acceptance before connecting a remote backup provider. The existing legacy application, Worker, D1, Google credentials and Drive backup remain unchanged.

## Architecture

- **Workspace source:** the current validated, versioned Next workspace envelope (schema version 1).
- **Provider contract:** `BackupProvider` exposes save, list and read operations. Provider-specific implementation stays behind this interface.
- **Initial provider:** IndexedDB on the current browser/device only.
- **Scheduling:** after a successful local workspace write, queue a debounced recovery snapshot. The latest five snapshots per workspace storage scope are retained.
- **Workspace isolation:** normal workspace and explicitly enabled staging test workspace use different scope keys; one cannot list or restore the other's snapshots.
- **Restore:** selected checkpoint is passed through the existing current-schema validator and whole-workspace restore path, including its audit event.
- **Portable backup:** existing manual JSON export/import remains available and unchanged.
- **Future provider:** a remote provider can later implement the same contract. No Google OAuth, Worker API, D1, Drive file, network request or cloud credential is part of this foundation.

## Safety and limitations

1. Main workspace writes remain synchronous in localStorage. Failure to create an IndexedDB checkpoint does not roll back or block the already-saved workspace.
2. Checkpoints are stored in browser-managed storage on the same device. They are not encrypted, not off-device and may be removed when website data is cleared or browser storage is evicted.
3. Browser timers are best-effort. A tab closed or suspended before the debounce fires may defer a checkpoint until the app is opened again.
4. Manual JSON export remains the portable recovery copy. Users should keep it somewhere private and separate from the device.
5. No automatic cloud backup, cross-device sync, Google connection, legacy format import, production Worker/D1 change or production deployment is included.
6. The provider contract is a foundation, not a promise of a future provider's availability or security. Remote connection requires a separate reviewed implementation and explicit approval.

## Acceptance checks

- Verify a local checkpoint is queued after a successful workspace save and saved after the debounce.
- Verify failed IndexedDB operations show a warning without losing or blocking the localStorage save.
- Verify five-checkpoint retention and independent normal/test scopes.
- Verify checkpoint restore uses current-schema validation and produces the existing restore audit event.
- Verify Settings clearly distinguishes same-device recovery points from portable export and remote backup.
- Verify no network request or Google authentication flow is introduced.

## Explicitly deferred

Google Drive connection and account/session handoff, remote backup history, remote restore, retry queues for cloud failures, background/scheduled cloud uploads, cross-device sync, encryption/key management, legacy migration and production cutover.
