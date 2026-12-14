import { getAbsoluteUrl } from "@/lib/absolute-url";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Github, Globe } from "lucide-react";

import { ReadingLayout } from "@/components/blog/reading-layout";
import { StatusBadge } from "@/components/projects/project-card";
import { CoverArtwork } from "@/components/site/cover-artwork";
import { PointerGrid } from "@/components/site/pointer-grid";
import { getProjectBySlug, listProjects } from "@/lib/db/queries";
import { ReadingProgress } from "@/components/blog/reading-progress";
import { decodeRouteSlug, estimateReadingTime, formatDate } from "@/lib/utils";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const t = await getTranslations();
  const absoluteUrl = await getAbsoluteUrl();
  const { slug } = await params;
  const project = await getProjectBySlug(decodeRouteSlug(slug));
  if (!project) return { title: t("Project not found") };

  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: "article",
      title: project.title,
      description: project.summary,
      url: absoluteUrl(`/projects/${project.slug}`),
      images: project.cover ? [{ url: project.cover }] : undefined,
    },
  };
}

export default async function ProjectPage({ params }: PageProps) {
  const t = await getTranslations();
  const { slug } = await params;
  const project = await getProjectBySlug(decodeRouteSlug(slug));
  if (!project) notFound();

  const [others, absoluteUrl] = await Promise.all([
    listProjects({ excludeId: project.id, limit: 3 }),
    getAbsoluteUrl(),
  ]);

  return (
    <article className="container-page page-shell">
      <ReadingProgress />
      <header className="page-heading editorial-heading pb-6 sm:pb-8">
        <PointerGrid />
        <Link
          href="/projects"
          className="group inline-flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint transition-colors hover:text-fg"
        >
          <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" />
          {t("All projects")}
        </Link>

        <h1 className="reading-title mt-6 max-w-[24ch] font-semibold text-fg">
          {project.title}
        </h1>
        <p className="mt-5 max-w-[62ch] text-[15px] leading-[1.7] text-muted md:text-[16px]">
          {project.summary}
        </p>
      </header>

      <div className="detail-meta flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {!project.cover && <StatusBadge status={project.status} />}
          {project.year && <span className="font-mono text-[9.5px] tabular-nums text-faint">{project.year}</span>}
          <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint">
            {t("Updated")} <time dateTime={project.updated_at}>{formatDate(project.updated_at, t.language)}</time>
          </span>
        </div>

        {(project.repo_url || project.demo_url) && (
          <div className="flex flex-wrap items-center gap-2">
            {project.repo_url && (
              <a
                href={project.repo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost h-9 text-[12px]"
              >
                <Github className="h-3.5 w-3.5" />
                {t("Source")}
              </a>
            )}
            {project.demo_url && (
              <a
                href={project.demo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary h-9 text-[12px]"
              >
                <Globe className="h-3.5 w-3.5" />
                {t("Live demo")}
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
          </div>
        )}
        {project.stack.length > 0 && (
          <ul aria-label={t("Technology stack")} className="project-stack w-full font-mono text-xs text-muted">
            {project.stack.map((tech) => <li key={tech}>{tech}</li>)}
          </ul>
        )}
      </div>

      {project.cover && (
        <figure className="relative">
          <CoverArtwork src={project.cover} ratio="aspect-[16/9] max-h-[31rem] sm:aspect-[2.35/1]" priority />
          <StatusBadge status={project.status} className="project-status absolute left-3 top-3" />
        </figure>
      )}

      <ReadingLayout
        markdown={project.content}
        readingMinutes={estimateReadingTime(project.content)}
        title={project.title}
        url={absoluteUrl(`/projects/${project.slug}`)}
      />

      {others.length > 0 && (
        <section className="mt-[var(--page-space)] border-t border-line/[0.09] pt-6">
          <h2 className="mb-5 text-xl font-semibold tracking-tight">{t("Other projects")}</h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {others.map((other) => (
              <Link
                key={other.id}
                href={`/projects/${other.slug}`}
                className="index-row group flex min-w-0 items-start justify-between gap-3 border-b border-line/[0.07] py-3"
              >
                <span className="min-w-0 break-words">
                  <span className="block text-[14px] font-medium text-fg transition-colors group-hover:text-accent">
                    {other.title}
                  </span>
                  <span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
                    {other.year ? `${other.year} · ` : ""}{t(other.status)}
                  </span>
                </span>
                <ArrowUpRight className="entry-arrow mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
