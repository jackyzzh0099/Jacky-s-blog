import { requireUser } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";

import { DangerButton } from "@/components/admin/bits";
import { StatusBadge } from "@/components/projects/project-card";
import { deleteProject } from "@/lib/actions/projects";
import { listProjects } from "@/lib/db/queries";
import { formatDate } from "@/lib/utils";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Projects") };
}

export default async function AdminProjectsPage() {
  await requireUser();
  const t = await getTranslations();
  const projects = await listProjects();

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="admin-title">
            {t("Projects")}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {projects.length} {t("projects")}
          </p>
        </div>
        <Link href="/admin/projects/new" className="btn btn-primary min-h-10">
          <Plus className="h-3.5 w-3.5" />
          {t("New project")}
        </Link>
      </div>

      <div className="admin-table-wrap mt-6 rounded-lg border border-line/[0.08]">
        <table className="admin-table admin-projects w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-line/[0.08] bg-elev/40">
              <th className="label px-3 py-2.5 font-normal">{t("Project")}</th>
              <th className="label admin-state w-[7.75rem] px-3 py-2.5 font-normal">
                {t("Status")}
              </th>
              <th className="label admin-stack w-[30%] px-3 py-2.5 font-normal">{t("Stack")}</th>
              <th className="label admin-year w-20 px-3 py-2.5 font-normal">{t("Year")}</th>
              <th className="label admin-actions w-[12rem] px-3 py-2.5 text-right font-normal">{t("Actions")}</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr
                key={project.id}
                className="group border-b border-line/[0.06] last:border-0 hover:bg-line/[0.02]"
              >
                <td className="overflow-hidden px-3 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="hidden h-9 w-14 shrink-0 min-[420px]:block overflow-hidden rounded-[2px] border border-line/10 bg-elev">
                      {project.cover && (
                        <img
                          src={project.cover}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      )}
                    </span>
                    <span className="min-w-0">
                      <Link
                        href={`/admin/projects/${project.id}`}
                        className="block break-words text-sm font-medium text-fg transition-colors group-hover:text-accent"
                      >
                        {project.title}
                      </Link>
                      <span className="mt-0.5 block truncate font-mono text-[9px] text-faint">
                        /projects/{project.slug}
                      </span>
                      <span className="admin-inline-state mt-1.5"><StatusBadge status={project.status} /></span>
                    </span>
                  </div>
                </td>
                <td className="admin-state px-3 py-3">
                  <StatusBadge status={project.status} />
                </td>
                <td className="admin-stack px-3 py-3 font-mono text-[9.5px] uppercase tracking-[0.06em] text-faint">
                  {project.stack.map((tech, i) => <span key={i}>{i > 0 && " · "}{tech}</span>)}
                </td>
                <td className="admin-year px-3 py-3 font-mono text-[9.5px] text-faint">
                  {project.year}
                </td>
                <td className="admin-actions px-3 py-3">
                  <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
                    <Link
                      href={`/admin/projects/${project.id}`}
                      className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted hover:text-fg"
                    >
                      {t("Edit")}
                    </Link>
                    <Link
                      href={`/projects/${project.slug}`}
                      target="_blank"
                      className="font-mono text-[9px] uppercase tracking-[0.1em] text-faint hover:text-fg"
                    >
                      {t("View")}
                    </Link>
                    <DangerButton
                      action={deleteProject.bind(null, project.id)}
                      label={t("Delete")}
                      confirmLabel={t("Confirm")}
                      icon={false}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {projects.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-12 text-center text-[12.5px] text-muted">
                  {t("No projects yet.")}{" "}
                  <Link href="/admin/projects/new" className="text-accent">
                    {t("Add the first one")}
                  </Link>
                  .
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.12em] text-faint">
        {t("Last project update")} {formatDate(projects.reduce<string | null>((latest, item) => !latest || item.updated_at > latest ? item.updated_at : latest, null), t.language)}
      </p>
    </div>
  );
}
