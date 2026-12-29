import { requireUser } from "@/lib/auth";
import type { Metadata } from "next";

import { PostEditor } from "@/components/admin/post-editor";
import { listCategories, listTagsWithCounts } from "@/lib/db/queries";
import { getSiteSettings } from "@/lib/site";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("New article") };
}

export default async function NewPostPage() {
  await requireUser();
  const categories = (await listCategories()).map((category) => ({
    id: category.id,
    name: category.name,
  }));
  const tags = (await listTagsWithCounts())
    .slice(0, 40)
    .map((tag) => tag.name);

  return (
    <PostEditor
      initial={null}
      categories={categories}
      tagSuggestions={tags}
      headingColors={(await getSiteSettings()).markdownHeadingColors}
    />
  );
}
