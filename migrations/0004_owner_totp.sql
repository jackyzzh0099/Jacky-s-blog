-- A password session is valid only for the specific MFA enrollment that created it.
CREATE TABLE owner_mfa (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  salt TEXT NOT NULL,
  verifier TEXT NOT NULL,
  sealed_secret TEXT NOT NULL,
  last_step INTEGER NOT NULL
);
ALTER TABLE sessions ADD COLUMN mfa_id TEXT REFERENCES owner_mfa(id) ON DELETE CASCADE;

-- Only the owner CLI can issue an invitation. The browser exchanges it for a short-lived cookie.
CREATE TABLE owner_mfa_setup (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  invite_hash TEXT UNIQUE,
  flow_hash TEXT UNIQUE,
  expires_at INTEGER NOT NULL,
  id TEXT,
  salt TEXT,
  sealed_secret TEXT
);
CREATE TRIGGER finish_owner_mfa AFTER INSERT ON owner_mfa
BEGIN
  DELETE FROM owner_mfa_setup WHERE user_id = NEW.user_id;
END;
