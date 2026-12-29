-- Old builds must never be able to authenticate a password or reuse a session.
DELETE FROM sessions;
ALTER TABLE users DROP COLUMN password_hash;

CREATE TABLE passkeys (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  public_key TEXT NOT NULL,
  counter INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX passkeys_user ON passkeys(user_id);
ALTER TABLE sessions ADD COLUMN passkey_id TEXT REFERENCES passkeys(id) ON DELETE CASCADE;

CREATE TABLE passkey_invites (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TRIGGER consume_passkey_invite AFTER INSERT ON passkeys
BEGIN
  DELETE FROM passkey_invites WHERE user_id = NEW.user_id;
END;

CREATE TABLE passkey_challenges (
  flow_hash TEXT PRIMARY KEY,
  challenge TEXT NOT NULL,
  invite_hash TEXT,
  expires_at INTEGER NOT NULL
);
CREATE INDEX challenge_expiry ON passkey_challenges(expires_at);
