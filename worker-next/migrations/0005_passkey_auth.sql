-- Source-only D1 migration v5. Single-owner WebAuthn persistence.
-- Authentication routes are wired in worker-next/src/index.js; these tables are required before deployment.
CREATE TABLE auth_owner (
  owner_id TEXT PRIMARY KEY NOT NULL CHECK (length(trim(owner_id)) BETWEEN 1 AND 200),
  bootstrap_verifier_hash TEXT CHECK (bootstrap_verifier_hash IS NULL OR length(bootstrap_verifier_hash)=64),
  bootstrap_expires_at TEXT,
  bootstrap_consumed_at TEXT,
  created_at TEXT NOT NULL,
  CHECK ((bootstrap_verifier_hash IS NULL AND bootstrap_expires_at IS NULL)
      OR (bootstrap_verifier_hash IS NOT NULL AND bootstrap_expires_at IS NOT NULL)),
  CHECK (bootstrap_consumed_at IS NULL OR bootstrap_verifier_hash IS NULL)
) STRICT;

CREATE TABLE passkey_credentials (
  credential_id TEXT PRIMARY KEY NOT NULL CHECK (length(credential_id) BETWEEN 1 AND 1024),
  owner_id TEXT NOT NULL,
  public_key BLOB NOT NULL CHECK (length(public_key) BETWEEN 1 AND 8192),
  sign_count INTEGER NOT NULL DEFAULT 0 CHECK (sign_count >= 0),
  transports_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(transports_json) AND json_type(transports_json)='array'),
  device_type TEXT CHECK (device_type IS NULL OR device_type IN ('singleDevice','multiDevice')),
  backed_up INTEGER NOT NULL DEFAULT 0 CHECK (backed_up IN (0,1)),
  created_at TEXT NOT NULL,
  last_used_at TEXT,
  revoked_at TEXT,
  FOREIGN KEY (owner_id) REFERENCES auth_owner(owner_id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX passkey_credentials_owner_idx ON passkey_credentials(owner_id, revoked_at, created_at);

CREATE TABLE auth_challenges (
  challenge_id TEXT PRIMARY KEY NOT NULL,
  challenge_hash TEXT NOT NULL CHECK (length(challenge_hash)=64),
  ceremony TEXT NOT NULL CHECK (ceremony IN ('registration','authentication','recovery')),
  rp_id TEXT NOT NULL CHECK (length(trim(rp_id)) BETWEEN 1 AND 253),
  origin TEXT NOT NULL CHECK (length(trim(origin)) BETWEEN 8 AND 512),
  credential_id TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  CHECK (expires_at > created_at),
  FOREIGN KEY (credential_id) REFERENCES passkey_credentials(credential_id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX auth_challenges_expiry_idx ON auth_challenges(expires_at, consumed_at);

CREATE TABLE auth_sessions (
  session_hash TEXT PRIMARY KEY NOT NULL CHECK (length(session_hash)=64),
  owner_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  idle_expires_at TEXT NOT NULL,
  absolute_expires_at TEXT NOT NULL,
  revoked_at TEXT,
  CHECK (idle_expires_at <= absolute_expires_at),
  FOREIGN KEY (owner_id) REFERENCES auth_owner(owner_id) ON DELETE RESTRICT
) STRICT;
CREATE INDEX auth_sessions_owner_idx ON auth_sessions(owner_id, revoked_at, absolute_expires_at);

CREATE TABLE auth_recovery_verifiers (
  verifier_id TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT NOT NULL,
  verifier_hash TEXT NOT NULL UNIQUE CHECK (length(verifier_hash)=64),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  FOREIGN KEY (owner_id) REFERENCES auth_owner(owner_id) ON DELETE RESTRICT,
  CHECK (expires_at > created_at)
) STRICT;
CREATE INDEX auth_recovery_owner_idx ON auth_recovery_verifiers(owner_id, used_at, expires_at);

-- Enforce exactly one immutable owner row and immutable credential public keys.
CREATE TRIGGER auth_owner_singleton_insert
BEFORE INSERT ON auth_owner
WHEN EXISTS (SELECT 1 FROM auth_owner)
BEGIN SELECT RAISE(ABORT, 'only one My Money owner is permitted'); END;
CREATE TRIGGER auth_owner_identity_immutable
BEFORE UPDATE OF owner_id ON auth_owner
BEGIN SELECT RAISE(ABORT, 'owner identity is immutable'); END;
CREATE TRIGGER passkey_credential_key_immutable
BEFORE UPDATE OF credential_id, owner_id, public_key ON passkey_credentials
BEGIN SELECT RAISE(ABORT, 'passkey identity and public key are immutable'); END;
CREATE TRIGGER passkey_credential_no_hard_delete
BEFORE DELETE ON passkey_credentials
BEGIN SELECT RAISE(ABORT, 'passkeys must be revoked, not deleted'); END;
CREATE TRIGGER auth_challenge_no_reopen
BEFORE UPDATE ON auth_challenges
WHEN OLD.consumed_at IS NOT NULL
  OR NEW.challenge_id != OLD.challenge_id
  OR NEW.challenge_hash != OLD.challenge_hash
  OR NEW.ceremony != OLD.ceremony
  OR NEW.rp_id != OLD.rp_id
  OR NEW.origin != OLD.origin
  OR NEW.created_at != OLD.created_at
  OR NEW.expires_at != OLD.expires_at
  OR (NEW.consumed_at IS NULL AND OLD.consumed_at IS NOT NULL)
BEGIN SELECT RAISE(ABORT, 'authentication challenge is immutable or already consumed'); END;
CREATE TRIGGER auth_session_identity_immutable
BEFORE UPDATE OF session_hash, owner_id, created_at, absolute_expires_at ON auth_sessions
BEGIN SELECT RAISE(ABORT, 'session identity and absolute expiry are immutable'); END;
CREATE TRIGGER auth_session_no_hard_delete
BEFORE DELETE ON auth_sessions
BEGIN SELECT RAISE(ABORT, 'sessions must be revoked, not deleted'); END;
