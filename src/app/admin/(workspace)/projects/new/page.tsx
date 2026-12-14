import type { Metadata } from "next";

import { ProjectForm } from "@/components/admin/project-form";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("New project") };
}

export default function NewProjectPage() {
  return <ProjectForm initial={null} />;
}
