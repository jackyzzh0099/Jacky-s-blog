import { requireUser } from "@/lib/auth";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PostEditor, type EditorPost } from "@/components/admin/post-editor";
import {
  getPostById,
  listCategories,
  listTagsWithCounts,
} from "@/lib/db/queries";
import { getSiteSettings } from "@/lib/site";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return { title: t("Edit article") };
}

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;
  const post = await getPostById(id);
  if (!post) notFound();

  const categories = (await listCategories()).map((category) => ({
    id: category.id,
    name: category.name,
  }));

  const initial: EditorPost = {
    id: post.id,
    title: post.title,
    slug: post.slug,
    description: post.description,
    content: post.content,
    categoryId: post.category_id ?? "",
    tags: post.tags.map((tag) => tag.name),
    cover: post.cover ?? "",
    featured: post.featured,
    status: post.status,
    publishedAt: (post.published_at ?? post.created_at).slice(0, 10),
    updatedAt: post.updated_at,
  };

  return (
    <PostEditor
      initial={initial}
      categories={categories}
      headingColors={(await getSiteSettings()).markdownHeadingColors}
      tagSuggestions={(await listTagsWithCounts())
        .slice(0, 40)
        .map((tag) => tag.name)}
    />
  );
}
