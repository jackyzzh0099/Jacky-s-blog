import type { Metadata } from "next";

import { FilterBar } from "@/components/blog/filter-bar";
import { Pagination } from "@/components/blog/pagination";
import { PostCard } from "@/components/blog/post-card";
import { EmptyState } from "@/components/site/empty-state";
import { PageHeader } from "@/components/site/page-header";
import {
  getCategoryBySlug,
  listCategoriesWithCounts,
  listPosts,
  listTagsWithCounts,
} from "@/lib/db/queries";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("Writing"),
    description:
      t("All published articles."),
    alternates: { canonical: "/blog" },
  };
}

const PER_PAGE = 9;

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getTranslations();
  const sp = await searchParams;
  const read = (key: string) => {
    const value = sp[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const page = Math.max(1, Number(read("page") ?? 1) || 1);
  const category = read("category");
  const tag = read("tag");
  const q = read("q");

  const result = await listPosts({ sort: "articles", page, perPage: PER_PAGE, category, tag, q });
  const categories = await listCategoriesWithCounts();
  const tags = await listTagsWithCounts();
  const activeCategory = category ? await getCategoryBySlug(category) : null;

  const heading = activeCategory
    ? t(activeCategory.name)
    : tag
      ? `#${tags.find(item => item.slug === tag)?.name ?? tag}`
      : t("All writing");

  return (
    <div className="container-page page-shell">
      <PageHeader
        eyebrow={t("Index / Writing")}
        title={heading}
        description={
          t(activeCategory?.description ??
          "Published articles, newest first. Browse by field, tag, or keyword.")
        }
        meta={
          <>
            {t.count(result.total, "article")}
            <br />
            {t.count(categories.length, "field")} · {t.count(tags.length, "tag")}
          </>
        }
      />

      <div className="mt-4 md:mt-7">
        <FilterBar
          categories={categories}
          tags={tags}
          showing={result.items.length}
          total={result.total}
        />
      </div>

      {result.items.length > 0 ? (
        <div className="writing-index mt-4 md:mt-7">
          {result.items.map((post) => (
            <PostCard key={post.id} post={post} heading="h2" />
          ))}
        </div>
      ) : (
        <div className="mt-12">
          <EmptyState
            title={t("Nothing matches those filters")}
            description={t("Try a broader keyword, or clear the filters to see the full archive.")}
            action={{ href: "/blog", label: t("Reset the archive") }}
          />
        </div>
      )}

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        params={{ category, tag, q }}
        basePath="/blog"
      />
    </div>
  );
}
