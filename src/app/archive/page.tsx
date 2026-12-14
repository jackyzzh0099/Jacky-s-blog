import type { Metadata } from "next";
import Link from "next/link";
import { FileText, FolderGit2 } from "lucide-react";

import { EmptyState } from "@/components/site/empty-state";
import { PageHeader } from "@/components/site/page-header";
import { getArchive, type ArchiveMonth } from "@/lib/db/queries";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("Archive"),
    description: t("Published articles and projects in reverse chronological order."),
    alternates: { canonical: "/archive" },
  };
}

const day = new Intl.DateTimeFormat("en-US", { day: "2-digit", timeZone: "Asia/Shanghai" });

function monthEntries(month: ArchiveMonth) {
  return [
    ...month.posts.map((post) => ({
      href: "/blog/" + post.slug,
      title: post.title,
      date: post.published_at ?? post.created_at,
      field: post.field ?? "Article",
      Icon: FileText,
    })),
    ...month.projects.map((project) => ({
      href: "/projects/" + project.slug,
      title: project.title,
      date: project.updated_at ?? project.created_at,
      field: "Project",
      Icon: FolderGit2,
    })),
  ].sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || a.title.localeCompare(b.title));
}

export default async function ArchivePage() {
  const t = await getTranslations();
  const archive = await getArchive();
  const total = archive.reduce((sum, year) => sum + year.count, 0);

  return (
    <div className="container-page page-shell">
      <PageHeader
        eyebrow={t("Chronology")}
        title={t("Archive")}
        description={t("Published articles and projects, grouped by month and ordered newest first.")}
        meta={t.count(total, "entry", "entries")}
      />
      {archive.length === 0 && <EmptyState title={t("No entries yet")} />}
      {archive.map((year) => (
        <section
          key={year.year}
          className="grid min-w-0 gap-6 border-b border-line/[0.09] py-8 sm:py-10 lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-12"
        >
          <div className="self-start lg:sticky lg:top-[calc(var(--header-h)_+_1.5rem)]">
            <h2 className="text-[clamp(2.25rem,4vw,3.75rem)] font-semibold leading-none tracking-tight tabular-nums">
              {year.year}
            </h2>
            <p className="label mt-2">{t.count(year.count, "entry", "entries")}</p>
          </div>
          <div className="min-w-0 space-y-7 lg:space-y-9">
            {year.months.map((month) => (
              <div key={month.key} className="grid min-w-0 gap-2 md:grid-cols-[7rem_minmax(0,1fr)] md:gap-5">
                <h3 className="label pt-2 text-muted">
                  {t.language === "zh" ? `${Number(month.key.slice(-2))}月` : month.label}
                </h3>
                <ol className="archive-entries min-w-0 divide-y divide-line/[0.08]">
                  {monthEntries(month).map(({ href, title, date, field, Icon }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        className="index-row group grid min-w-0 grid-cols-[2ch_1rem_minmax(0,1fr)] items-baseline gap-x-2 gap-y-1 px-2 py-3 sm:grid-cols-[2ch_1rem_minmax(0,1fr)_minmax(0,9rem)] sm:gap-x-3 sm:px-3"
                      >
                        <time dateTime={date} className="font-mono text-xs tabular-nums text-faint">
                          {day.format(new Date(date))}
                        </time>
                        <Icon className="relative top-0.5 h-3.5 w-3.5 text-faint" aria-hidden="true" />
                        <span className="min-w-0 break-words text-sm font-medium group-hover:text-accent">{title}</span>
                        <span className="col-start-3 break-words text-xs text-faint sm:col-start-4 sm:text-right">
                          {t(field)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
