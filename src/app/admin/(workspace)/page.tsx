import { requireUser } from "@/lib/auth";
import Link from "next/link";
import { ArrowUpRight, Plus, Upload } from "lucide-react";

import { StatTile, StatusPill } from "@/components/admin/bits";
import { ActivityFeed } from "@/components/home/activity-feed";
import {
  getSiteStats,
  listMedia,
  listPostsForAdmin,
  listProjects,
  listRecentActivity,
} from "@/lib/db/queries";
import { formatDate, relativeTime } from "@/lib/utils";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const t = await getTranslations();
  return { title: t("Dashboard") };
}

export default async function AdminDashboard() {
  await requireUser();
  const t = await getTranslations();
  const stats = await getSiteStats();
  const recent = (await listPostsForAdmin({ perPage: 6, status: "all" })).items;
  const projects = await listProjects();
  const media = await listMedia();
  const activity = await listRecentActivity(6, true);

  const storageBytes = media.reduce((sum, item) => sum + item.size, 0);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="admin-title">
            {t("Dashboard")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {t("Last published update:")} {stats.lastUpdated ? relativeTime(stats.lastUpdated, t.language) : t("none yet")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/media" className="btn btn-ghost h-8 text-[11.5px]">
            <Upload className="h-3.5 w-3.5" />
            {t("Upload media")}
          </Link>
          <Link href="/admin/posts/new" className="btn btn-primary min-h-10">
            <Plus className="h-3.5 w-3.5" />
            {t("New article")}
          </Link>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line/[0.09] bg-line/[0.09] md:grid-cols-4">
        <StatTile label={t("Published")} value={stats.posts} hint={t.count(stats.drafts, "draft")} />
        <StatTile label={t("Projects")} value={stats.projects} hint={t("{count} active", { count: projects.filter((p) => p.status !== "archived").length })} />
        <StatTile label={t("Fields")} value={stats.categories} hint={t.count(stats.tags, "tag")} />
        <StatTile
          label={t("Media")}
          value={media.length}
          hint={t("{size} MB stored", { size: (storageBytes / 1024 / 1024).toFixed(1) })}
        />
      </div>

      <div className="mt-9 grid gap-7 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="min-w-0">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-fg">
              {t("Latest articles")}
            </h2>
            <Link
              href="/admin/posts"
              className="group inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.14em] text-faint transition-colors hover:text-fg"
            >
              {t("All articles")}
              <ArrowUpRight className="h-2.5 w-2.5" />
            </Link>
          </div>

          <div className="admin-table-wrap mt-3 overflow-hidden rounded-lg border border-line/[0.08]">
            <table className="admin-table admin-recent w-full table-fixed border-collapse text-left">
              <thead>
                <tr className="border-b border-line/[0.08] bg-elev/40">
                  <th className="label px-3 py-2.5 font-normal">{t("Title")}</th>
                  <th className="label admin-state w-[7.75rem] px-3 py-2.5 font-normal">
                    {t("Status")}
                  </th>
                  <th className="label admin-field w-[7.5rem] px-3 py-2.5 font-normal">
                    {t("Field")}
                  </th>
                  <th className="label admin-date w-[7.75rem] px-3 py-2.5 text-right font-normal">
                    {t("Updated")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {recent.map((post) => (
                  <tr
                    key={post.id}
                    className="group border-b border-line/[0.06] last:border-0 hover:bg-line/[0.02]"
                  >
                    <td className="overflow-hidden px-3 py-2.5">
                      <Link
                        href={`/admin/posts/${post.id}`}
                        className="block break-words text-sm text-fg/90 transition-colors group-hover:text-accent"
                      >
                        {post.title}
                      </Link>
                      <div className="admin-inline-state mt-1.5"><StatusPill status={post.status} /></div>
                    </td>
                    <td className="admin-state px-3 py-2.5">
                      <StatusPill status={post.status} />
                    </td>
                    <td className="admin-field truncate px-3 py-2.5 font-mono text-[9.5px] uppercase tracking-[0.1em] text-faint">
                      {post.category ? t(post.category.name) : "—"}
                    </td>
                    <td className="admin-date whitespace-nowrap px-3 py-2.5 text-right font-mono text-[9.5px] uppercase tracking-[0.1em] text-faint">
                      {formatDate(post.updated_at, t.language)}
                    </td>
                  </tr>
                ))}
                {recent.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-8 text-center text-[12px] text-muted">
                      {t("No articles yet.")}{" "}
                      <Link href="/admin/posts/new" className="text-accent">
                        {t("Write the first one")}
                      </Link>
                      .
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="min-w-0">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-fg">
              {t("Activity")}
            </h2>
            <Link
              href="/admin/posts"
              className="font-mono text-[9px] uppercase tracking-[0.14em] text-faint hover:text-fg"
            >
              {t("Log")}
            </Link>
          </div>
          <div className="mt-3 rounded-lg border border-line/[0.08] p-4">
            <ActivityFeed entries={activity} />
          </div>
        </section>
      </div>
    </div>
  );
}
