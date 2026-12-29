import type { D1Database, KVNamespace } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    MEDIA: KVNamespace;
    SITE_URL?: string;
    ADMIN_ORIGIN: string;
    BLOG_AUTH_KEY?: string;
    MAX_UPLOAD_MB?: string;
  }
}
