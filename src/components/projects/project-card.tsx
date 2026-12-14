import Link from "next/link";
import { ArrowUpRight, GitBranch } from "lucide-react";

import { CoverArtwork } from "@/components/site/cover-artwork";
import type { ProjectStatus, ProjectSummary } from "@/lib/db/types";
import { cn } from "@/lib/utils";
import { getTranslations } from "@/lib/i18n/server";

export const STATUS_META: Record<
  ProjectStatus,
  { label: string; className: string; dot: string }
> = {
  active: {
    label: "Active",
    className: "border-accent/25 bg-accent/[0.07] text-accent",
    dot: "bg-accent",
  },
  beta: {
    label: "Beta",
    className: "border-signal/25 bg-signal/[0.07] text-signal",
    dot: "bg-signal",
  },
  wip: {
    label: "In progress",
    className: "border-line/15 bg-line/[0.04] text-muted",
    dot: "bg-muted",
  },
  archived: {
    label: "Archived",
    className: "border-line/12 bg-transparent text-faint",
    dot: "bg-faint",
  },
};

export async function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const t = await getTranslations();
  const meta = STATUS_META[(status as ProjectStatus) ?? "active"] ?? STATUS_META.active;
  return (
    <span
      data-status={status}
      className={cn(
        "inline-flex w-max shrink-0 items-center whitespace-nowrap gap-1.5 rounded-[3px] border px-1.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em]",
        meta.className,
        className,
      )}
    >
      <span className={cn("h-1 w-1 shrink-0 rounded-full", meta.dot)} />
      {t(meta.label)}
    </span>
  );
}

export async function ProjectCard({
  project,
  heading: Heading = "h3",
  featured = false,
}: {
  project: ProjectSummary;
  heading?: "h2" | "h3";
  featured?: boolean;
}) {
  const t = await getTranslations();
  return (
    <article className="project-entry group min-w-0" data-featured={featured}>
      <Link href={`/projects/${project.slug}`} prefetch={false} className="project-link">
        <div className="project-cover relative min-w-0">
          <CoverArtwork src={project.cover} className="project-artwork" ratio="aspect-[16/10]" />
          <StatusBadge status={project.status} className="project-status absolute left-3 top-3" />
        </div>
        <div className="project-caption min-w-0">
          <div className="project-copy">
            {project.year && <p className="mb-2 font-mono text-[10px] text-muted">{project.year}</p>}
            <div className="flex items-center justify-between gap-3">
              <Heading className="project-title min-w-0">{project.title}</Heading>
              <ArrowUpRight className="entry-arrow h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
            </div>
            <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-muted">{project.summary}</p>
            {(project.stack.length > 0 || project.repo_url) && (
              <ul className="project-stack mt-4 font-mono text-[10px] text-muted">
                {project.stack.slice(0, 4).map((tech) => <li key={tech}>{tech}</li>)}
                {project.repo_url && (
                  <li className="project-source">
                    <GitBranch className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {t("Source")}
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
