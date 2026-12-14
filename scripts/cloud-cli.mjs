import { spawnSync } from "node:child_process";
import { mkdtempSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const wrangler = fileURLToPath(new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url));

export function sqlValue(value) {
  if (value === null) return "NULL";
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value !== "string" || value.includes("\0")) {
    throw new Error("Unsupported value in the SQLite snapshot.");
  }
  return "'" + value.replaceAll("'", "''") + "'";
}

export function wranglerRun(args, inheritOutput = true) {
  const result = spawnSync(process.execPath, [wrangler, ...args], {
    encoding: "utf8",
    stdio: inheritOutput ? "inherit" : ["ignore", "pipe", "pipe"],
    env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Wrangler command failed: " + args.slice(0, 2).join(" "));
  return result.stdout;
}

export function runSqlFile(sql, mode, inheritOutput = true) {
  const dir = mkdtempSync(join(tmpdir(), "notes-blog-"));
  const file = join(dir, "import.sql");
  try {
    writeFileSync(file, sql, { mode: 0o600 });
    wranglerRun(["d1", "execute", "DB", mode, "--file", file, "--yes"], inheritOutput);
  } finally {
    rmSync(file, { force: true });
    rmdirSync(dir);
  }
}
