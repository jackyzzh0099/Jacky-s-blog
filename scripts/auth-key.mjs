// Provision once, never rotate an existing key. Do not print key material or put it on argv.
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { wranglerRun } from "./cloud-cli.mjs";

const mode = process.argv[2];
const name = "BLOG_AUTH_KEY";
if (mode === "--local") {
  const file = ".dev.vars";
  const vars = existsSync(file) ? readFileSync(file, "utf8") : "";
  if (!/^\s*ADMIN_ORIGIN\s*=/m.test(vars)) appendFileSync(file, "\nADMIN_ORIGIN=http://localhost:3000\n", {mode: 0o600});
  if (!/^\s*BLOG_AUTH_KEY\s*=/m.test(vars)) {
    appendFileSync(file, "\n" + name + "=" + randomBytes(32).toString("hex") + "\n", {mode: 0o600});
  }
} else if (mode === "--remote") {
  const secrets = JSON.parse(wranglerRun(["secret", "list", "--format", "json"], false));
  if (!Array.isArray(secrets)) throw new Error("Unable to verify current secrets");
  if (!secrets.some(s => s.name === name)) {
    const wrangler = fileURLToPath(new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url));
    const result = spawnSync(process.execPath, [wrangler, "secret", "put", name], {
      input: randomBytes(32).toString("hex"), stdio: ["pipe","pipe","pipe"],
      env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
    });
    if (result.status !== 0) throw new Error("Failed to provision Worker secret");
    const after = JSON.parse(wranglerRun(["secret", "list", "--format", "json"], false));
    if (!after.some(s=>s.name === name)) throw new Error("Worker secret missing");
  }
} else throw new Error("Specify --local or --remote");
console.log(name, "configured", mode);
