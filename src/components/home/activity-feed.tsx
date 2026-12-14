import Link from "next/link";
import { ArrowUpRight, FileText, FolderGit2 } from "lucide-react";

import type { ActivityEntry } from "@/lib/db/types";
import { formatDateUpper } from "@/lib/utils";
import { getTranslations } from "@/lib/i18n/server";

export async function ActivityFeed({ entries }: { entries: ActivityEntry[] }) {
  const t = await getTranslations();
  if (entries.length === 0) {
    return (
      <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-faint">
        {t("No activity recorded yet.")}
      </p>
    );
  }

  return (
    <ol className="activity-list relative before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-line/[0.09]">
      {entries.map((entry) => (
        <li key={`${entry.kind}-${entry.id}`} className="group relative pl-8">
          <span
            aria-hidden="true"
            className="absolute left-[3px] top-[9px] h-[9px] w-[9px] rounded-full border border-line/20 bg-bg transition-colors duration-300 group-hover:border-accent group-hover:bg-accent/30"
          />
          <Link
            href={entry.href}
            className="index-row flex flex-col gap-1 border-b border-line/[0.06] py-3"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="shrink-0 text-faint">
                {entry.kind === "post" ? (
                  <FileText className="h-3 w-3" strokeWidth={1.6} />
                ) : (
                  <FolderGit2 className="h-3 w-3" strokeWidth={1.6} />
                )}
              </span>
              <span className="min-w-0 break-words text-sm text-fg/90 transition-colors group-hover:text-accent">
                {entry.title}
              </span>
              {entry.status === "draft" && (
                <span className="shrink-0 rounded-[2px] border border-signal/30 px-1 font-mono text-[8.5px] uppercase tracking-[0.1em] text-signal">
                  {t("draft")}
                </span>
              )}
            </span>
            <span className="activity-details flex flex-wrap items-center gap-2 pl-[22px] font-mono text-[9.5px] uppercase tracking-[0.12em] text-faint">
              <span>{t(entry.meta)}</span>
              <span className="h-2.5 w-px bg-line/15" />
              <time className="whitespace-nowrap" dateTime={entry.date}>{formatDateUpper(entry.date, t.language)}</time>
              <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-60" />
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
