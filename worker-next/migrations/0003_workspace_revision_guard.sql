-- Source-only D1 migration v3. Adds a workspace-wide optimistic concurrency boundary.
-- Each successful record mutation advances the workspace revision. A write guard
-- is valid only for the exact workspace revision observed during preflight.
ALTER TABLE workspaces
  ADD COLUMN revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0);

ALTER TABLE workspace_write_guards
  ADD COLUMN expected_workspace_revision INTEGER NOT NULL DEFAULT 1 CHECK (expected_workspace_revision > 0);

DROP TRIGGER workspace_write_guards_validate_insert;
CREATE TRIGGER workspace_write_guards_validate_insert
BEFORE INSERT ON workspace_write_guards
WHEN NEW.valid != 1
  OR NOT EXISTS (
    SELECT 1 FROM workspace_memberships m
    WHERE m.workspace_id = NEW.workspace_id
      AND m.principal_id = NEW.principal_id
      AND m.role IN ('owner', 'editor')
  )
  OR NOT EXISTS (
    SELECT 1 FROM idempotency_keys k
    WHERE k.workspace_id = NEW.workspace_id
      AND k.principal_id = NEW.principal_id
      AND k.idempotency_key = NEW.idempotency_key
      AND k.request_hash = NEW.request_hash
      AND k.state = 'processing'
      AND k.operation = 'record.update'
  )
  OR NOT EXISTS (
    SELECT 1 FROM workspace_records r
    WHERE r.workspace_id = NEW.workspace_id
      AND r.collection = NEW.collection
      AND r.record_id = NEW.record_id
      AND r.revision = NEW.expected_revision
  )
  OR NOT EXISTS (
    SELECT 1 FROM workspaces w
    WHERE w.id = NEW.workspace_id
      AND w.revision = NEW.expected_workspace_revision
  )
BEGIN
  SELECT RAISE(ABORT, 'workspace write precondition failed');
END;

CREATE TRIGGER workspace_records_advance_workspace_revision
AFTER UPDATE ON workspace_records
WHEN EXISTS (
  SELECT 1 FROM workspace_write_guards g
  WHERE g.workspace_id = NEW.workspace_id
    AND g.collection = NEW.collection
    AND g.record_id = NEW.record_id
    AND g.expected_revision = OLD.revision
    AND g.expected_workspace_revision = (
      SELECT revision FROM workspaces WHERE id = NEW.workspace_id
    )
)
BEGIN
  UPDATE workspaces
  SET revision = revision + 1, updated_at = NEW.updated_at
  WHERE id = NEW.workspace_id
    AND revision = (
      SELECT expected_workspace_revision FROM workspace_write_guards g
      WHERE g.workspace_id = NEW.workspace_id
        AND g.collection = NEW.collection
        AND g.record_id = NEW.record_id
        AND g.expected_revision = OLD.revision
    );
END;
