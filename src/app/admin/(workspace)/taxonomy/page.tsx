import { requireUser } from "@/lib/auth";
import type { Metadata } from "next";

import { TaxonomyManager } from "@/components/admin/taxonomy-manager";
import { listCategoriesWithCounts, listTagsWithCounts } from "@/lib/db/queries";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Fields & tags") };
}

export default async function AdminTaxonomyPage() {
  await requireUser();
  return (
    <TaxonomyManager
      categories={await listCategoriesWithCounts()}
      tags={await listTagsWithCounts()}
    />
  );
}
