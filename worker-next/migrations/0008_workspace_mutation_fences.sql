-- Durable one-shot fences for ambiguous import mutations.
-- A fence is permanent: the same workspace/principal/idempotency key can never
-- be submitted after terminalization, even if the original HTTP request arrives late.
CREATE TABLE IF NOT EXISTS workspace_mutation_fences (
  workspace_id TEXT NOT NULL,
  principal_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL CHECK (length(trim(idempotency_key)) BETWEEN 1 AND 200),
  request_hash TEXT NOT NULL CHECK (length(request_hash) = 64),
  expected_workspace_revision INTEGER NOT NULL CHECK (expected_workspace_revision > 0),
  terminal_code TEXT NOT NULL CHECK (terminal_code = 'import_not_committed'),
  created_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, principal_id, idempotency_key),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) STRICT;

-- The trigger intentionally fences the key regardless of request hash. Once a
-- key is terminalized, no alternate body may reuse it either.
CREATE TRIGGER IF NOT EXISTS idempotency_keys_reject_terminal_fence
BEFORE INSERT ON idempotency_keys
WHEN EXISTS (
  SELECT 1 FROM workspace_mutation_fences f
  WHERE f.workspace_id=NEW.workspace_id
    AND f.principal_id=NEW.principal_id
    AND f.idempotency_key=NEW.idempotency_key
)
BEGIN
  SELECT RAISE(ABORT, 'workspace mutation key is terminally fenced');
END;

CREATE TRIGGER IF NOT EXISTS workspace_mutation_fences_immutable_update
BEFORE UPDATE ON workspace_mutation_fences
BEGIN
  SELECT RAISE(ABORT, 'workspace mutation fences are immutable');
END;

CREATE TRIGGER IF NOT EXISTS workspace_mutation_fences_immutable_delete
BEFORE DELETE ON workspace_mutation_fences
BEGIN
  SELECT RAISE(ABORT, 'workspace mutation fences are permanent');
END;
