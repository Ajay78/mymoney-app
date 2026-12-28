-- Source-only D1 migration v6. Hashed fixed-window auth rate-limit buckets.
-- Raw client IPs, credential identifiers and bootstrap secrets are never stored.
CREATE TABLE auth_rate_limits (
  bucket_hash TEXT PRIMARY KEY NOT NULL CHECK (length(bucket_hash) = 64),
  window_started_at TEXT NOT NULL,
  attempt_count INTEGER NOT NULL CHECK (attempt_count BETWEEN 1 AND 1000000),
  expires_at TEXT NOT NULL,
  CHECK (expires_at > window_started_at)
) STRICT;
CREATE INDEX auth_rate_limits_expiry_idx ON auth_rate_limits(expires_at);
