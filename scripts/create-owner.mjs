import { createHash, randomBytes, randomUUID } from "node:crypto";
import { sqlValue, wranglerRun } from "./cloud-cli.mjs";

const [mode, operation, email, ...rest] = process.argv.slice(2);
if (!["--local", "--remote"].includes(mode) || rest.length ||
    ![undefined, "--create", "--reset", "--totp"].includes(operation) ||
    (operation === "--create" ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || "") : email !== undefined)) {
  throw new Error("Usage: npm run db:owner -- --local|--remote [--create owner@example.com | --reset | --totp]");
}
if (mode === "--remote" && !process.stdout.isTTY) {
  throw new Error("Run this command in a private interactive terminal. Do not redirect the enrollment code.");
}

function execute(sql) {
  return JSON.parse(wranglerRun(["d1", "execute", "DB", mode, "--json", "--command", sql], false));
}

if (operation === "--create") {
  const created = execute(`INSERT INTO users (id,email,name,role,created_at)
    SELECT ${sqlValue(randomUUID())},${sqlValue(email.toLowerCase())},'Owner','owner',datetime('now')
    WHERE NOT EXISTS (SELECT 1 FROM users) RETURNING id`);
  if (!created[0]?.results?.length) throw new Error("Already initialized. Omit --create.");
}
const users = execute("SELECT id FROM users WHERE role='owner'")[0].results;
if (users.length !== 1) throw new Error("Expected one owner. Use --create owner@example.com only for an empty database.");
const id = sqlValue(users[0].id);
const code = randomBytes(32).toString("base64url");
const hash = sqlValue(createHash("sha256").update(code).digest("hex"));
if (operation === "--totp") {
  const [issued] = execute(`INSERT OR REPLACE INTO owner_mfa_setup(user_id,invite_hash,expires_at)
    VALUES (${id},${hash},(unixepoch()+600)*1000) RETURNING user_id`);
  if (issued?.results?.length !== 1) throw new Error("No setup code issued.");
  console.log("Private password + 2FAS setup code (10 minutes, one use):");
  console.log(code);
  process.exit(0);
}
const reset = operation === "--reset"
  ? `DELETE FROM passkey_invites WHERE user_id=${id};
     DELETE FROM sessions WHERE user_id=${id};
     DELETE FROM passkeys WHERE user_id=${id};`
  : "";
const result = execute(`${reset}
  INSERT INTO passkey_invites(user_id,token_hash,expires_at)
  VALUES (${id},${hash},(unixepoch()+600)*1000)
  ON CONFLICT(user_id) DO UPDATE SET token_hash=excluded.token_hash,expires_at=excluded.expires_at
  RETURNING user_id`);
if (!result.at(-1)?.results?.length) throw new Error("No invite issued.");
console.log("Private one-time registration code (10 minutes). Use only on your own /admin/login page:");
console.log(code);
