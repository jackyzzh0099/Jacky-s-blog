import type { Metadata } from "next";

import { ProjectCard } from "@/components/projects/project-card";
import { EmptyState } from "@/components/site/empty-state";
import { PageHeader } from "@/components/site/page-header";
import { listProjects } from "@/lib/db/queries";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("Projects"),
    description: t("Project descriptions and updates."),
    alternates: { canonical: "/projects" },
  };
}

export default async function ProjectsPage() {
  const t = await getTranslations();
  const projects = await listProjects();
  const groups = [
    { title: t("Current projects"), items: projects.filter(project => project.status !== "archived") },
    { title: t("Archived projects"), items: projects.filter(project => project.status === "archived") },
  ];

  return (
    <div className="container-page page-shell">
      <PageHeader
        eyebrow={t("Selected work")}
        title={t("Things I have built")}
        description={t("Browse current and archived projects.")}
        meta={t.count(projects.length, "project")}
      />
      {projects.length > 0 ? (
        groups.map(({ title, items }) => items.length > 0 && (
          <section key={title} className="mt-10 sm:mt-14">
            <h2 className="mb-5 flex items-center gap-3 text-xl font-semibold tracking-tight sm:mb-7 sm:text-2xl">
              {title}
              <span className="font-mono text-xs font-normal tabular-nums text-muted">
                {String(items.length).padStart(2, "0")}
              </span>
            </h2>
            <div className="project-gallery">
              {items.map((project, index) => (
                <ProjectCard key={project.id} project={project} featured={items.length % 2 === 1 && index === 0} />
              ))}
            </div>
          </section>
        ))
      ) : (
        <div className="mt-7"><EmptyState title={t("No projects yet")} /></div>
      )}
    </div>
  );
}
