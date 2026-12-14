import "server-only";

import { headers } from "next/headers";

import { cloudflareEnv } from "./db/client";

export async function getAbsoluteUrl() {
  const host = (await headers()).get("host") || "localhost:3000";
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const origin = cloudflareEnv().SITE_URL || (local ? "http://" : "https://") + host;
  return (path = "/") => new URL(path, origin).href;
}
