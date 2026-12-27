-- My Money Next D1 schema v1. Source-only; not yet applied to Cloudflare D1.
CREATE TABLE workspaces (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  schema_version INTEGER NOT NULL DEFAULT 1 CHECK (schema_version > 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE workspace_memberships (
  workspace_id TEXT NOT NULL,
  principal_id TEXT NOT NULL CHECK (length(trim(principal_id)) BETWEEN 1 AND 200),
  role TEXT NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')),
  created_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, principal_id),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) STRICT;

CREATE TABLE workspace_records (
  workspace_id TEXT NOT NULL,
  collection TEXT NOT NULL CHECK (collection IN (
    'accounts', 'transactions', 'cashAdjustments', 'reconciliations',
    'cashLegacyReviews', 'dataHealthReviews', 'duplicateReviews',
    'lendingLoans', 'lendingPoolFunds', 'lendingPoolAdjustments',
    'lendingPoolReconciliations', 'budgets', 'goals', 'goalEntries',
    'recurringTemplates', 'recurringOccurrences', 'paymentCommitments',
    'investmentHoldings', 'investmentValuations', 'investmentContributions',
    'investmentBasisAdjustments', 'liabilities', 'manualAssets'
  )),
  record_id TEXT NOT NULL CHECK (length(trim(record_id)) BETWEEN 1 AND 200),
  payload_json TEXT NOT NULL CHECK (
    json_valid(payload_json) AND json_type(payload_json) = 'object'
    AND coalesce(json_extract(payload_json, '$.id'), json_extract(payload_json, '$.key')) = record_id
  ),
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, collection, record_id),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) STRICT;

CREATE INDEX workspace_records_updated_idx
  ON workspace_records(workspace_id, collection, updated_at DESC, record_id);

CREATE TABLE workspace_settings (
  workspace_id TEXT NOT NULL,
  setting_key TEXT NOT NULL CHECK (setting_key IN ('brokerCashAccountIds', 'lendingPoolOpeningBalance')),
  value_json TEXT NOT NULL CHECK (json_valid(value_json)),
  CHECK (
    (setting_key = 'brokerCashAccountIds' AND json_type(value_json) = 'array') OR
    (setting_key = 'lendingPoolOpeningBalance' AND json_type(value_json) IN ('object', 'null'))
  ),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, setting_key),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) STRICT;

CREATE TABLE workspace_audit_events (
  workspace_id TEXT NOT NULL,
  event_id TEXT NOT NULL CHECK (length(trim(event_id)) BETWEEN 1 AND 200),
  actor_principal_id TEXT,
  event_json TEXT NOT NULL CHECK (json_valid(event_json) AND json_type(event_json) = 'object'),
  created_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, event_id),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
) STRICT;

CREATE INDEX workspace_audit_events_created_idx
  ON workspace_audit_events(workspace_id, created_at DESC, event_id);

CREATE TABLE idempotency_keys (
  workspace_id TEXT NOT NULL,
  principal_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL CHECK (length(trim(idempotency_key)) BETWEEN 1 AND 200),
  operation TEXT NOT NULL CHECK (length(trim(operation)) BETWEEN 1 AND 120),
  request_hash TEXT NOT NULL CHECK (length(request_hash) = 64),
  state TEXT NOT NULL CHECK (state IN ('processing', 'completed')),
  response_json TEXT CHECK (response_json IS NULL OR json_valid(response_json)),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, principal_id, idempotency_key),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
  CHECK ((state = 'processing' AND response_json IS NULL) OR (state = 'completed' AND response_json IS NOT NULL))
) STRICT;

CREATE INDEX idempotency_keys_expiry_idx ON idempotency_keys(expires_at);
