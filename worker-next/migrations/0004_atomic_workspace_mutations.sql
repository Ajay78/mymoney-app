-- Source-only D1 migration v4. Atomic multi-record workspace mutations.
-- One mutation guard covers a complete candidate state, all record changes,
-- per-record audit events, idempotency completion and one workspace revision bump.
CREATE TABLE workspace_mutation_guards (
  workspace_id TEXT NOT NULL,
  principal_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  request_hash TEXT NOT NULL CHECK (length(request_hash) = 64),
  expected_workspace_revision INTEGER NOT NULL CHECK (expected_workspace_revision > 0),
  valid INTEGER NOT NULL CHECK (valid = 1),
  created_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, principal_id, idempotency_key),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) STRICT;

CREATE TABLE workspace_mutation_items (
  workspace_id TEXT NOT NULL,
  principal_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  collection TEXT NOT NULL,
  record_id TEXT NOT NULL,
  operation TEXT NOT NULL CHECK (operation IN ('insert','update','delete')),
  expected_revision INTEGER NOT NULL CHECK (expected_revision >= 0),
  event_id TEXT NOT NULL,
  applied INTEGER NOT NULL DEFAULT 0 CHECK (applied IN (0,1)),
  PRIMARY KEY (workspace_id, principal_id, idempotency_key, collection, record_id),
  UNIQUE (workspace_id, event_id),
  FOREIGN KEY (workspace_id, principal_id, idempotency_key)
    REFERENCES workspace_mutation_guards(workspace_id, principal_id, idempotency_key) ON DELETE CASCADE
) STRICT;

CREATE TRIGGER workspace_mutation_guards_validate_insert
BEFORE INSERT ON workspace_mutation_guards
WHEN NEW.valid != 1
  OR NOT EXISTS (
    SELECT 1 FROM workspace_memberships m
    WHERE m.workspace_id=NEW.workspace_id AND m.principal_id=NEW.principal_id
      AND m.role IN ('owner','editor')
  )
  OR NOT EXISTS (
    SELECT 1 FROM idempotency_keys k
    WHERE k.workspace_id=NEW.workspace_id AND k.principal_id=NEW.principal_id
      AND k.idempotency_key=NEW.idempotency_key AND k.request_hash=NEW.request_hash
      AND k.operation='workspace.mutate' AND k.state='processing'
  )
  OR NOT EXISTS (
    SELECT 1 FROM workspaces w
    WHERE w.id=NEW.workspace_id AND w.revision=NEW.expected_workspace_revision
  )
BEGIN SELECT RAISE(ABORT, 'workspace mutation precondition failed'); END;

CREATE TRIGGER workspace_mutation_items_validate_insert
BEFORE INSERT ON workspace_mutation_items
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_mutation_guards g
  WHERE g.workspace_id=NEW.workspace_id AND g.principal_id=NEW.principal_id
    AND g.idempotency_key=NEW.idempotency_key AND g.valid=1
)
OR (NEW.operation='insert' AND (NEW.expected_revision != 0 OR EXISTS (
  SELECT 1 FROM workspace_records r WHERE r.workspace_id=NEW.workspace_id
    AND r.collection=NEW.collection AND r.record_id=NEW.record_id
)))
OR (NEW.operation IN ('update','delete') AND NOT EXISTS (
  SELECT 1 FROM workspace_records r WHERE r.workspace_id=NEW.workspace_id
    AND r.collection=NEW.collection AND r.record_id=NEW.record_id
    AND r.revision=NEW.expected_revision
))
BEGIN SELECT RAISE(ABORT, 'workspace mutation item precondition failed'); END;

CREATE TRIGGER workspace_records_mutation_update_guard
BEFORE UPDATE ON workspace_records
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_mutation_items i
  JOIN workspace_mutation_guards g USING (workspace_id,principal_id,idempotency_key)
  WHERE i.workspace_id=OLD.workspace_id AND i.collection=OLD.collection
    AND i.record_id=OLD.record_id AND i.operation='update'
    AND i.expected_revision=OLD.revision AND i.applied=0
    AND g.expected_workspace_revision=(SELECT revision FROM workspaces WHERE id=OLD.workspace_id)
)
BEGIN SELECT RAISE(ABORT, 'workspace record update requires a mutation guard'); END;

CREATE TRIGGER workspace_records_mutation_insert_guard
BEFORE INSERT ON workspace_records
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_mutation_items i
  JOIN workspace_mutation_guards g USING (workspace_id,principal_id,idempotency_key)
  WHERE i.workspace_id=NEW.workspace_id AND i.collection=NEW.collection
    AND i.record_id=NEW.record_id AND i.operation='insert'
    AND i.expected_revision=0 AND i.applied=0
    AND g.expected_workspace_revision=(SELECT revision FROM workspaces WHERE id=NEW.workspace_id)
)
BEGIN SELECT RAISE(ABORT, 'workspace record insert requires a mutation guard'); END;

CREATE TRIGGER workspace_records_mutation_delete_guard
BEFORE DELETE ON workspace_records
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_mutation_items i
  JOIN workspace_mutation_guards g USING (workspace_id,principal_id,idempotency_key)
  WHERE i.workspace_id=OLD.workspace_id AND i.collection=OLD.collection
    AND i.record_id=OLD.record_id AND i.operation='delete'
    AND i.expected_revision=OLD.revision AND i.applied=0
    AND g.expected_workspace_revision=(SELECT revision FROM workspaces WHERE id=OLD.workspace_id)
)
BEGIN SELECT RAISE(ABORT, 'workspace record delete requires a mutation guard'); END;

CREATE TRIGGER workspace_mutation_items_mark_update
AFTER UPDATE ON workspace_records
BEGIN
  UPDATE workspace_mutation_items SET applied=1
  WHERE workspace_id=NEW.workspace_id AND collection=NEW.collection AND record_id=NEW.record_id
    AND operation='update' AND applied=0;
END;
CREATE TRIGGER workspace_mutation_items_mark_insert
AFTER INSERT ON workspace_records
BEGIN
  UPDATE workspace_mutation_items SET applied=1
  WHERE workspace_id=NEW.workspace_id AND collection=NEW.collection AND record_id=NEW.record_id
    AND operation='insert' AND applied=0;
END;
CREATE TRIGGER workspace_mutation_items_mark_delete
AFTER DELETE ON workspace_records
BEGIN
  UPDATE workspace_mutation_items SET applied=1
  WHERE workspace_id=OLD.workspace_id AND collection=OLD.collection AND record_id=OLD.record_id
    AND operation='delete' AND applied=0;
END;

DROP TRIGGER workspace_audit_events_guarded_insert;
CREATE TRIGGER workspace_audit_events_guarded_insert
BEFORE INSERT ON workspace_audit_events
WHEN NOT (
  EXISTS (
    SELECT 1 FROM workspace_write_guards g
    JOIN workspace_records r ON r.workspace_id=g.workspace_id
      AND r.collection=g.collection AND r.record_id=g.record_id
    WHERE g.workspace_id=NEW.workspace_id AND g.event_id=NEW.event_id
      AND g.principal_id=NEW.actor_principal_id AND r.revision=g.expected_revision+1
  )
  OR EXISTS (
    SELECT 1 FROM workspace_mutation_items i
    WHERE i.workspace_id=NEW.workspace_id AND i.event_id=NEW.event_id
      AND i.principal_id=NEW.actor_principal_id AND i.applied=1
  )
)
BEGIN SELECT RAISE(ABORT, 'audit event requires an applied guarded mutation'); END;

DROP TRIGGER idempotency_keys_guarded_completion;
CREATE TRIGGER idempotency_keys_guarded_completion
BEFORE UPDATE ON idempotency_keys
WHEN NOT (
  OLD.state='processing' AND NEW.state='completed'
  AND NEW.workspace_id=OLD.workspace_id AND NEW.principal_id=OLD.principal_id
  AND NEW.idempotency_key=OLD.idempotency_key AND NEW.operation=OLD.operation
  AND NEW.request_hash=OLD.request_hash AND NEW.created_at=OLD.created_at
  AND NEW.expires_at=OLD.expires_at AND NEW.response_json IS NOT NULL
  AND (
    EXISTS (
      SELECT 1 FROM workspace_write_guards g
      JOIN workspace_audit_events e ON e.workspace_id=g.workspace_id AND e.event_id=g.event_id
      WHERE g.workspace_id=OLD.workspace_id AND g.principal_id=OLD.principal_id
        AND g.idempotency_key=OLD.idempotency_key
    )
    OR EXISTS (
      SELECT 1 FROM workspace_mutation_guards g
      WHERE g.workspace_id=OLD.workspace_id AND g.principal_id=OLD.principal_id
        AND g.idempotency_key=OLD.idempotency_key
        AND (SELECT count(*) FROM workspace_mutation_items i
             WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id
               AND i.idempotency_key=g.idempotency_key AND i.applied=1)
            = (SELECT count(*) FROM workspace_mutation_items i
               WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id
                 AND i.idempotency_key=g.idempotency_key)
        AND (SELECT count(*) FROM workspace_audit_events e
             JOIN workspace_mutation_items i ON i.workspace_id=e.workspace_id AND i.event_id=e.event_id
             WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id
               AND i.idempotency_key=g.idempotency_key)
            = (SELECT count(*) FROM workspace_mutation_items i
               WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id
                 AND i.idempotency_key=g.idempotency_key)
        AND EXISTS (SELECT 1 FROM workspaces w
                    WHERE w.id=g.workspace_id AND w.revision=g.expected_workspace_revision+1)
    )
  )
)
BEGIN SELECT RAISE(ABORT, 'idempotency completion requires all guarded mutation effects'); END;

CREATE TRIGGER workspace_revision_mutation_guard
BEFORE UPDATE OF revision ON workspaces
WHEN NEW.revision != OLD.revision + 1
  OR NOT (
    EXISTS (
      SELECT 1 FROM workspace_mutation_guards g
      WHERE g.workspace_id=OLD.id AND g.expected_workspace_revision=OLD.revision
        AND g.valid=1
        AND (SELECT count(*) FROM workspace_mutation_items i
             WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id
               AND i.idempotency_key=g.idempotency_key AND i.applied=1)
            = (SELECT count(*) FROM workspace_mutation_items i
               WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id
                 AND i.idempotency_key=g.idempotency_key)
        AND (SELECT count(*) FROM workspace_audit_events e
             JOIN workspace_mutation_items i ON i.workspace_id=e.workspace_id AND i.event_id=e.event_id
             WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id
               AND i.idempotency_key=g.idempotency_key)
            = (SELECT count(*) FROM workspace_mutation_items i
               WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id
                 AND i.idempotency_key=g.idempotency_key)
    )
    OR EXISTS (
      SELECT 1 FROM workspace_write_guards g
      WHERE g.workspace_id=OLD.id AND g.expected_workspace_revision=OLD.revision
    )
  )
BEGIN SELECT RAISE(ABORT, 'workspace revision requires a complete guarded mutation'); END;

CREATE TRIGGER workspace_mutation_guards_guarded_delete
BEFORE DELETE ON workspace_mutation_guards
WHEN NOT EXISTS (
  SELECT 1 FROM idempotency_keys k JOIN workspaces w ON w.id=k.workspace_id
  WHERE k.workspace_id=OLD.workspace_id AND k.principal_id=OLD.principal_id
    AND k.idempotency_key=OLD.idempotency_key AND k.state='completed'
    AND w.revision=OLD.expected_workspace_revision+1
)
BEGIN SELECT RAISE(ABORT, 'mutation guard can only clear after successful completion'); END;

-- Replace the v2 update guard so either the legacy single-record coordinator
-- or this v4 multi-record coordinator can authorize an update.
DROP TRIGGER workspace_records_guarded_update;
CREATE TRIGGER workspace_records_guarded_update
BEFORE UPDATE ON workspace_records
WHEN NEW.workspace_id != OLD.workspace_id
  OR NEW.collection != OLD.collection
  OR NEW.record_id != OLD.record_id
  OR NEW.revision != OLD.revision + 1
  OR NOT (
    EXISTS (
      SELECT 1 FROM workspace_write_guards g
      JOIN workspace_memberships m
        ON m.workspace_id=g.workspace_id AND m.principal_id=g.principal_id
      WHERE g.workspace_id=OLD.workspace_id AND g.collection=OLD.collection
        AND g.record_id=OLD.record_id AND g.expected_revision=OLD.revision
        AND m.role IN ('owner','editor')
    )
    OR EXISTS (
      SELECT 1 FROM workspace_mutation_items i
      JOIN workspace_mutation_guards g USING (workspace_id,principal_id,idempotency_key)
      JOIN workspace_memberships m
        ON m.workspace_id=g.workspace_id AND m.principal_id=g.principal_id
      WHERE i.workspace_id=OLD.workspace_id AND i.collection=OLD.collection
        AND i.record_id=OLD.record_id AND i.operation='update'
        AND i.expected_revision=OLD.revision AND i.applied=0
        AND g.expected_workspace_revision=(SELECT revision FROM workspaces WHERE id=OLD.workspace_id)
        AND m.role IN ('owner','editor')
    )
  )
BEGIN SELECT RAISE(ABORT, 'workspace record update requires a matching mutation guard'); END;

