-- Source-only D1 migration v2. Adds guarded atomic record updates and immutable audit history.
CREATE TABLE workspace_write_guards (
  workspace_id TEXT NOT NULL,
  principal_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  request_hash TEXT NOT NULL CHECK (length(request_hash) = 64),
  collection TEXT NOT NULL,
  record_id TEXT NOT NULL,
  expected_revision INTEGER NOT NULL CHECK (expected_revision > 0),
  event_id TEXT NOT NULL,
  valid INTEGER NOT NULL CHECK (valid = 1),
  created_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, principal_id, idempotency_key),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) STRICT;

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
BEGIN
  SELECT RAISE(ABORT, 'workspace write precondition failed');
END;

CREATE TRIGGER workspace_records_guarded_update
BEFORE UPDATE ON workspace_records
WHEN NEW.workspace_id != OLD.workspace_id
  OR NEW.collection != OLD.collection
  OR NEW.record_id != OLD.record_id
  OR NEW.revision != OLD.revision + 1
  OR NOT EXISTS (
    SELECT 1 FROM workspace_write_guards g
    JOIN workspace_memberships m
      ON m.workspace_id = g.workspace_id AND m.principal_id = g.principal_id
    WHERE g.workspace_id = OLD.workspace_id
      AND g.collection = OLD.collection
      AND g.record_id = OLD.record_id
      AND g.expected_revision = OLD.revision
      AND m.role IN ('owner', 'editor')
  )
BEGIN
  SELECT RAISE(ABORT, 'workspace record update requires a matching write guard');
END;

CREATE TRIGGER workspace_audit_events_guarded_insert
BEFORE INSERT ON workspace_audit_events
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_write_guards g
  JOIN workspace_records r
    ON r.workspace_id = g.workspace_id
   AND r.collection = g.collection
   AND r.record_id = g.record_id
  WHERE g.workspace_id = NEW.workspace_id
    AND g.event_id = NEW.event_id
    AND g.principal_id = NEW.actor_principal_id
    AND r.revision = g.expected_revision + 1
)
BEGIN
  SELECT RAISE(ABORT, 'audit event requires a completed guarded record update');
END;

CREATE TRIGGER workspace_audit_events_append_only_update
BEFORE UPDATE ON workspace_audit_events
BEGIN
  SELECT RAISE(ABORT, 'workspace audit events are append-only');
END;

CREATE TRIGGER workspace_audit_events_append_only_delete
BEFORE DELETE ON workspace_audit_events
BEGIN
  SELECT RAISE(ABORT, 'workspace audit events are append-only');
END;

CREATE TRIGGER idempotency_keys_guarded_completion
BEFORE UPDATE ON idempotency_keys
WHEN NOT (
  OLD.state = 'processing'
  AND NEW.state = 'completed'
  AND NEW.workspace_id = OLD.workspace_id
  AND NEW.principal_id = OLD.principal_id
  AND NEW.idempotency_key = OLD.idempotency_key
  AND NEW.operation = OLD.operation
  AND NEW.request_hash = OLD.request_hash
  AND NEW.created_at = OLD.created_at
  AND NEW.expires_at = OLD.expires_at
  AND NEW.response_json IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM workspace_write_guards g
    JOIN workspace_audit_events e
      ON e.workspace_id = g.workspace_id AND e.event_id = g.event_id
    WHERE g.workspace_id = OLD.workspace_id
      AND g.principal_id = OLD.principal_id
      AND g.idempotency_key = OLD.idempotency_key
  )
)
BEGIN
  SELECT RAISE(ABORT, 'idempotency completion requires a guarded audit event');
END;

CREATE TRIGGER workspace_write_guards_guarded_delete
BEFORE DELETE ON workspace_write_guards
WHEN NOT EXISTS (
  SELECT 1 FROM idempotency_keys k
  JOIN workspace_audit_events e
    ON e.workspace_id = k.workspace_id
  WHERE k.workspace_id = OLD.workspace_id
    AND k.principal_id = OLD.principal_id
    AND k.idempotency_key = OLD.idempotency_key
    AND k.state = 'completed'
    AND e.event_id = OLD.event_id
)
BEGIN
  SELECT RAISE(ABORT, 'write guard can only be cleared after audit and idempotency completion');
END;
