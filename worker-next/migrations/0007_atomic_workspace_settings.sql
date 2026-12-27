-- Source-only D1 migration v7. Extend atomic workspace mutations to workspace settings.
-- Settings share the same idempotency key, optimistic workspace revision,
-- audit log and transaction as record changes.
CREATE TABLE workspace_mutation_settings (
  workspace_id TEXT NOT NULL,
  principal_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  setting_key TEXT NOT NULL CHECK (setting_key IN ('brokerCashAccountIds','lendingPoolOpeningBalance')),
  operation TEXT NOT NULL CHECK (operation IN ('upsert','delete')),
  expected_present INTEGER NOT NULL CHECK (expected_present IN (0,1)),
  expected_value_json TEXT,
  value_json TEXT,
  event_id TEXT NOT NULL,
  applied INTEGER NOT NULL DEFAULT 0 CHECK (applied IN (0,1)),
  PRIMARY KEY (workspace_id,principal_id,idempotency_key,setting_key),
  UNIQUE (workspace_id,event_id),
  FOREIGN KEY (workspace_id,principal_id,idempotency_key)
    REFERENCES workspace_mutation_guards(workspace_id,principal_id,idempotency_key) ON DELETE CASCADE,
  CHECK ((expected_present=0 AND expected_value_json IS NULL) OR
         (expected_present=1 AND expected_value_json IS NOT NULL AND json_valid(expected_value_json))),
  CHECK ((operation='upsert' AND value_json IS NOT NULL AND json_valid(value_json)) OR
         (operation='delete' AND value_json IS NULL))
) STRICT;

CREATE TRIGGER workspace_mutation_settings_validate_insert
BEFORE INSERT ON workspace_mutation_settings
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_mutation_guards g
  JOIN workspace_memberships m ON m.workspace_id=g.workspace_id AND m.principal_id=g.principal_id
  WHERE g.workspace_id=NEW.workspace_id AND g.principal_id=NEW.principal_id
    AND g.idempotency_key=NEW.idempotency_key AND g.valid=1
    AND m.role IN ('owner','editor')
    AND g.expected_workspace_revision=(SELECT revision FROM workspaces WHERE id=NEW.workspace_id)
)
OR (NEW.expected_present=0 AND EXISTS (
  SELECT 1 FROM workspace_settings s WHERE s.workspace_id=NEW.workspace_id AND s.setting_key=NEW.setting_key
))
OR (NEW.expected_present=1 AND NOT EXISTS (
  SELECT 1 FROM workspace_settings s WHERE s.workspace_id=NEW.workspace_id
    AND s.setting_key=NEW.setting_key AND s.value_json=NEW.expected_value_json
))
OR (NEW.setting_key='brokerCashAccountIds' AND NEW.operation='upsert' AND json_type(NEW.value_json)!='array')
OR (NEW.setting_key='lendingPoolOpeningBalance' AND NEW.operation='upsert' AND json_type(NEW.value_json) NOT IN ('object','null'))
BEGIN SELECT RAISE(ABORT,'workspace setting mutation precondition failed'); END;

CREATE TRIGGER workspace_settings_guarded_insert
BEFORE INSERT ON workspace_settings
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_mutation_settings s
  JOIN workspace_mutation_guards g USING (workspace_id,principal_id,idempotency_key)
  WHERE s.workspace_id=NEW.workspace_id AND s.setting_key=NEW.setting_key
    AND s.operation='upsert' AND s.value_json=NEW.value_json AND s.applied=0
    AND g.expected_workspace_revision=(SELECT revision FROM workspaces WHERE id=NEW.workspace_id)
)
BEGIN SELECT RAISE(ABORT,'workspace setting insert requires a matching mutation guard'); END;

CREATE TRIGGER workspace_settings_guarded_update
BEFORE UPDATE ON workspace_settings
WHEN NEW.workspace_id!=OLD.workspace_id OR NEW.setting_key!=OLD.setting_key
OR NOT EXISTS (
  SELECT 1 FROM workspace_mutation_settings s
  JOIN workspace_mutation_guards g USING (workspace_id,principal_id,idempotency_key)
  WHERE s.workspace_id=OLD.workspace_id AND s.setting_key=OLD.setting_key
    AND s.operation='upsert' AND s.value_json=NEW.value_json AND s.applied=0
    AND g.expected_workspace_revision=(SELECT revision FROM workspaces WHERE id=OLD.workspace_id)
)
BEGIN SELECT RAISE(ABORT,'workspace setting update requires a matching mutation guard'); END;

CREATE TRIGGER workspace_settings_guarded_delete
BEFORE DELETE ON workspace_settings
WHEN NOT EXISTS (
  SELECT 1 FROM workspace_mutation_settings s
  JOIN workspace_mutation_guards g USING (workspace_id,principal_id,idempotency_key)
  WHERE s.workspace_id=OLD.workspace_id AND s.setting_key=OLD.setting_key
    AND s.operation='delete' AND s.applied=0
    AND g.expected_workspace_revision=(SELECT revision FROM workspaces WHERE id=OLD.workspace_id)
)
BEGIN SELECT RAISE(ABORT,'workspace setting delete requires a matching mutation guard'); END;

CREATE TRIGGER workspace_mutation_settings_mark_insert
AFTER INSERT ON workspace_settings
BEGIN
  UPDATE workspace_mutation_settings SET applied=1
  WHERE workspace_id=NEW.workspace_id AND setting_key=NEW.setting_key AND operation='upsert' AND applied=0;
END;
CREATE TRIGGER workspace_mutation_settings_mark_update
AFTER UPDATE ON workspace_settings
BEGIN
  UPDATE workspace_mutation_settings SET applied=1
  WHERE workspace_id=NEW.workspace_id AND setting_key=NEW.setting_key AND operation='upsert' AND applied=0;
END;
CREATE TRIGGER workspace_mutation_settings_mark_delete
AFTER DELETE ON workspace_settings
BEGIN
  UPDATE workspace_mutation_settings SET applied=1
  WHERE workspace_id=OLD.workspace_id AND setting_key=OLD.setting_key AND operation='delete' AND applied=0;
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
  OR EXISTS (
    SELECT 1 FROM workspace_mutation_settings s
    WHERE s.workspace_id=NEW.workspace_id AND s.event_id=NEW.event_id
      AND s.principal_id=NEW.actor_principal_id AND s.applied=1
  )
)
BEGIN SELECT RAISE(ABORT,'audit event requires an applied guarded mutation'); END;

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
             WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id AND i.idempotency_key=g.idempotency_key AND i.applied=1)
          + (SELECT count(*) FROM workspace_mutation_settings s
             WHERE s.workspace_id=g.workspace_id AND s.principal_id=g.principal_id AND s.idempotency_key=g.idempotency_key AND s.applied=1)
          = (SELECT count(*) FROM workspace_mutation_items i
             WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id AND i.idempotency_key=g.idempotency_key)
          + (SELECT count(*) FROM workspace_mutation_settings s
             WHERE s.workspace_id=g.workspace_id AND s.principal_id=g.principal_id AND s.idempotency_key=g.idempotency_key)
        AND (SELECT count(*) FROM workspace_audit_events e
             WHERE e.workspace_id=g.workspace_id AND e.actor_principal_id=g.principal_id
               AND e.event_id IN (
                 SELECT event_id FROM workspace_mutation_items i WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id AND i.idempotency_key=g.idempotency_key
                 UNION ALL
                 SELECT event_id FROM workspace_mutation_settings s WHERE s.workspace_id=g.workspace_id AND s.principal_id=g.principal_id AND s.idempotency_key=g.idempotency_key
               ))
          = (SELECT count(*) FROM workspace_mutation_items i WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id AND i.idempotency_key=g.idempotency_key)
          + (SELECT count(*) FROM workspace_mutation_settings s WHERE s.workspace_id=g.workspace_id AND s.principal_id=g.principal_id AND s.idempotency_key=g.idempotency_key)
        AND EXISTS (SELECT 1 FROM workspaces w WHERE w.id=g.workspace_id AND w.revision=g.expected_workspace_revision+1)
    )
  )
)
BEGIN SELECT RAISE(ABORT,'idempotency completion requires all guarded mutation effects'); END;

DROP TRIGGER workspace_revision_mutation_guard;
CREATE TRIGGER workspace_revision_mutation_guard
BEFORE UPDATE OF revision ON workspaces
WHEN NEW.revision!=OLD.revision+1
OR NOT (
  EXISTS (
    SELECT 1 FROM workspace_mutation_guards g
    WHERE g.workspace_id=OLD.id AND g.expected_workspace_revision=OLD.revision AND g.valid=1
      AND (SELECT count(*) FROM workspace_mutation_items i
           WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id AND i.idempotency_key=g.idempotency_key AND i.applied=1)
        + (SELECT count(*) FROM workspace_mutation_settings s
           WHERE s.workspace_id=g.workspace_id AND s.principal_id=g.principal_id AND s.idempotency_key=g.idempotency_key AND s.applied=1)
        = (SELECT count(*) FROM workspace_mutation_items i
           WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id AND i.idempotency_key=g.idempotency_key)
        + (SELECT count(*) FROM workspace_mutation_settings s
           WHERE s.workspace_id=g.workspace_id AND s.principal_id=g.principal_id AND s.idempotency_key=g.idempotency_key)
      AND (SELECT count(*) FROM workspace_audit_events e
           WHERE e.workspace_id=g.workspace_id AND e.actor_principal_id=g.principal_id
             AND e.event_id IN (
               SELECT event_id FROM workspace_mutation_items i WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id AND i.idempotency_key=g.idempotency_key
               UNION ALL
               SELECT event_id FROM workspace_mutation_settings s WHERE s.workspace_id=g.workspace_id AND s.principal_id=g.principal_id AND s.idempotency_key=g.idempotency_key
             ))
        = (SELECT count(*) FROM workspace_mutation_items i WHERE i.workspace_id=g.workspace_id AND i.principal_id=g.principal_id AND i.idempotency_key=g.idempotency_key)
        + (SELECT count(*) FROM workspace_mutation_settings s WHERE s.workspace_id=g.workspace_id AND s.principal_id=g.principal_id AND s.idempotency_key=g.idempotency_key)
  )
  OR EXISTS (
    SELECT 1 FROM workspace_write_guards g
    WHERE g.workspace_id=OLD.id AND g.expected_workspace_revision=OLD.revision
  )
)
BEGIN SELECT RAISE(ABORT,'workspace revision requires a complete guarded mutation'); END;
