import { NextResponse } from "next/server";

import { cloudflareEnv, one } from "@/lib/db/client";

export const dynamic = "force-dynamic";

export async function GET() {
  const [database, media] = await Promise.allSettled([
    one<{ ready: number }>("SELECT 1 AS ready FROM settings LIMIT 1"),
    cloudflareEnv().MEDIA.get("__health_probe__"),
  ]);
  const checks = {
    database: database.status === "fulfilled",
    media: media.status === "fulfilled",
  };
  const ok = checks.database && checks.media;
  return NextResponse.json({ ok, checks }, {
    status: ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
