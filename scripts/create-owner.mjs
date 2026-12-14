import { randomBytes, randomUUID, pbkdf2Sync, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { runSqlFile, sqlValue } from "./cloud-cli.mjs";

const [mode, address, passwordFile, operation] = process.argv.slice(2);
const email = address?.trim().toLowerCase();
if (!["--local","--remote"].includes(mode) || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !passwordFile || (operation && operation !== "--reset")) {
  throw new Error("Usage: npm run db:owner -- --local owner@example.com path-to-password-file [--reset]");
}
const password = readFileSync(passwordFile, "utf8").replace(/^\uFEFF/, "").replace(/\r?\n$/, "");
if (password.length < 12 || password.length > 256 || /[\r\n\0\uFFFD]/.test(password)) {
  throw new Error("Use a single UTF-8 line, 12–256 characters.");
}
// Mirror derivePassword and passwordVerifier. Neither input nor derived password goes into SQL.
const proof = pbkdf2Sync(password, "field-notes:owner:v1:" + email, 600000, 32, "sha256").toString("hex");
const salt = randomBytes(16).toString("hex");
const hash = "pbkdf2-v1:" + salt + ":" + createHash("sha256").update(salt + ":" + proof).digest("hex");
const values = [randomUUID(), email, "Owner", hash, "owner", new Date().toISOString()];
const sql = operation === "--reset"
  ? "UPDATE users SET password_hash=" + sqlValue(hash) + " WHERE role='owner' AND email=" + sqlValue(email) +
    "; DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE password_hash=" + sqlValue(hash) + ");"
  : "INSERT INTO users (id,email,name,password_hash,role,created_at) VALUES (" + values.map(sqlValue).join(", ") + ");";
runSqlFile(sql, mode, false);
console.log("Owner command finished. Verify sign-in before deleting the password file.");
