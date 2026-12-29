import { requireUser } from "@/lib/auth";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProjectForm } from "@/components/admin/project-form";
import { getProjectById } from "@/lib/db/queries";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Edit project") };
}

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;
  const project = await getProjectById(id);
  if (!project) notFound();

  return (
    <ProjectForm
      initial={{
        id: project.id,
        title: project.title,
        slug: project.slug,
        summary: project.summary,
        content: project.content,
        cover: project.cover ?? "",
        repoUrl: project.repo_url ?? "",
        demoUrl: project.demo_url ?? "",
        stack: project.stack.join(", "),
        status: project.status as "active" | "beta" | "wip" | "archived",
        year: project.year,
        featured: project.featured,
        order: project.sort_order,
      }}
    />
  );
}
