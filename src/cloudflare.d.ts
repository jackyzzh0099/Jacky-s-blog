import type { D1Database, KVNamespace } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    MEDIA: KVNamespace;
    SITE_URL?: string;
    MAX_UPLOAD_MB?: string;
  }
}
