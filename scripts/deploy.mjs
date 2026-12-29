import { readFileSync } from "node:fs";
import { wranglerRun } from "./cloud-cli.mjs";

const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8"));
const origin = new URL(config.vars.ADMIN_ORIGIN);
if (origin.protocol !== "https:" || origin.origin !== config.vars.ADMIN_ORIGIN || origin.hostname.endsWith(".example.com")) {
  throw new Error("Set vars.ADMIN_ORIGIN to your exact HTTPS origin without a trailing slash.");
}
const d1 = config.d1_databases.find(({ binding }) => binding === "DB");
const kv = config.kv_namespaces.find(({ binding }) => binding === "MEDIA");
if (!d1?.database_id || /^0{8}-0{4}-0{4}-0{4}-0{11}1$/.test(d1.database_id) ||
    !kv?.id || /^0{31}1$/.test(kv.id)) {
  throw new Error("Set the real D1 and KV binding IDs in wrangler.jsonc before deploying.");
}
// The Worker is already built. Keep Wrangler from redetecting OpenNext and invoking a package manager.
process.env.OPEN_NEXT_DEPLOY = "true";
wranglerRun(["deploy", "--keep-vars"]);
