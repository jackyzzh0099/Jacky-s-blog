import { requireUser } from "@/lib/auth";
import type { Metadata } from "next";

import { SettingsForm } from "@/components/admin/settings-form";
import { getSiteStats } from "@/lib/db/queries";
import { getSiteSettings } from "@/lib/site";
import { getMaxUploadBytes } from "@/lib/storage";
import { formatBytes } from "@/lib/utils";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Settings") };
}

export default async function AdminSettingsPage() {
  await requireUser();
  const t = await getTranslations();
  const [site, stats] = await Promise.all([getSiteSettings(), getSiteStats()]);

  return (
    <div>
      <div>
        <h1 className="admin-title">
          {t("Settings")}
        </h1>
        <p className="mt-1.5 max-w-[62ch] text-[12.5px] leading-relaxed text-muted">
          {t("Identity, contact details and article appearance live in the database, so they can change without a deploy. Database and media bindings are configured in Cloudflare.")}
        </p>
      </div>

      <div className="mt-7">
        <SettingsForm settings={site} />
      </div>

      <div className="mt-9 grid gap-5 xl:grid-cols-2">
        <div className="min-w-0 rounded-lg border border-line/[0.09] bg-card p-4 sm:p-5">
          <h2 className="border-b border-line/10 pb-3 text-sm font-medium">{t("Sign-in methods")}</h2>
          <p className="mt-3 text-xs leading-relaxed text-muted">{t("Use a password with an authenticator code, or a passkey. To replace your password and authenticator, run npm run db:owner -- --remote --totp in a signed-out browser.")}</p>
        </div>

        <div className="min-w-0 rounded-lg border border-line/[0.09] bg-card p-4 sm:p-5">
          <h2 className="border-b border-line/[0.08] pb-2.5 text-[13px] font-medium text-fg">
            {t("Runtime")}
          </h2>
          <dl className="mt-4 space-y-2.5 text-[11.5px]">
            {[
              { k: "Database", v: "Cloudflare D1" },
              { k: "Media storage", v: "Workers KV" },
              { k: "Upload limit", v: formatBytes(getMaxUploadBytes()) },
              { k: "Published articles", v: String(stats.posts) },
              { k: "Drafts", v: String(stats.drafts) },
              { k: "Projects", v: String(stats.projects) },
            ].map((row) => (
              <div
                key={row.k}
                className="flex items-baseline justify-between gap-4 border-b border-line/[0.06] pb-2"
              >
                <dt className="shrink-0 text-muted">{t(row.k)}</dt>
                <dd className="min-w-0 break-words text-right font-mono text-[10px] text-fg" title={row.v}>
                  {row.v}
                </dd>
              </div>
            ))}
          </dl>

        </div>
      </div>
    </div>
  );
}
