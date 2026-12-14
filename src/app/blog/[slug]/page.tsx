import { getAbsoluteUrl } from "@/lib/absolute-url";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Github } from "lucide-react";

import { ReadingLayout } from "@/components/blog/reading-layout";
import { PostCard } from "@/components/blog/post-card";
import { ReadingProgress } from "@/components/blog/reading-progress";
import { PointerGrid } from "@/components/site/pointer-grid";
import { Reveal } from "@/components/site/reveal";
import { CoverArtwork } from "@/components/site/cover-artwork";
import { getSessionUser } from "@/lib/auth";
import {
  getAdjacentPosts,
  getPostBySlug,
  getRelatedPosts,
} from "@/lib/db/queries";
import { getSiteSettings } from "@/lib/site";
import { decodeRouteSlug, formatDate } from "@/lib/utils";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function loadPost(slug: string, allowDraft: boolean) {
  if (allowDraft) {
    const user = await getSessionUser();
    return await getPostBySlug(slug, { includeDrafts: Boolean(user) });
  }
  return await getPostBySlug(slug);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const absoluteUrl = await getAbsoluteUrl();
  const { slug } = await params;
  const post = await getPostBySlug(decodeRouteSlug(slug));
  if (!post) return { title: "Article not found" };

  const url = absoluteUrl(`/blog/${post.slug}`);
  const images = post.cover ? [{ url: post.cover, alt: post.title }] : undefined;

  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    keywords: post.tags.map((tag) => tag.name),
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.description,
      siteName: (await getSiteSettings()).name,
      publishedTime: post.published_at ?? post.created_at,
      modifiedTime: post.updated_at,
      authors: [(await getSiteSettings()).author],
      tags: post.tags.map((tag) => tag.name),
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: post.cover ? [post.cover] : undefined,
    },
  };
}

export default async function ArticlePage({ params, searchParams }: PageProps) {
  const t = await getTranslations();
  const absoluteUrl = await getAbsoluteUrl();
  const { slug } = await params;
  const sp = await searchParams;
  const preview = sp.preview === "1";

  const post = await loadPost(decodeRouteSlug(slug), preview);
  if (!post) notFound();

  const [site, { newer, older }, related] = await Promise.all([
    getSiteSettings(),
    getAdjacentPosts(post),
    getRelatedPosts(post, 3),
  ]);
  const isDraft = post.status === "draft";
  const repo = post.content.match(/https:\/\/github\.com\/[a-z0-9-]+\/[\w.-]+/i)?.[0].replace(/\.git$/, "");
  const url = absoluteUrl(`/blog/${post.slug}`);

  const meta = [
    { label: "Author", value: site.author },
    { label: "Published", value: formatDate(post.published_at ?? post.created_at, t.language) },
    { label: "Updated", value: formatDate(post.updated_at, t.language) },
    { label: "Reading", value: `${post.reading_minutes} ${t("min")}` },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.published_at ?? post.created_at,
    dateModified: post.updated_at,
    author: { "@type": "Person", name: site.author, url: absoluteUrl("/about") },
    publisher: { "@type": "Person", name: site.author },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: post.cover ? absoluteUrl(post.cover) : undefined,
    keywords: post.tags.map((tag) => tag.name).join(", "),
    articleSection: post.category?.name,
    wordCount: post.content.split(/\s+/).length,
  };

  return (
    <>
      <ReadingProgress />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article className="container-page page-shell">
        <header className="page-heading editorial-heading pb-6 sm:pb-8">
          <PointerGrid />
          <nav
            aria-label={t("Breadcrumb")}
            className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-faint"
          >
            <Link href="/blog" className="transition-colors hover:text-fg">
              {t("Writing")}
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href={`/blog?category=${post.category?.slug ?? ""}`}
              className="text-muted transition-colors hover:text-fg"
            >
              {t(post.category?.name ?? "Article")}
            </Link>
            {isDraft && (
              <span className="ml-1 rounded-[2px] border border-signal/40 px-1 py-0.5 text-signal">
                {t("draft preview")}
              </span>
            )}
          </nav>

          <h1 className="reading-title mt-6 max-w-[24ch] font-semibold text-fg">
            {post.title}
          </h1>

          <p className="mt-5 max-w-[62ch] text-[15px] leading-[1.7] text-muted md:text-[16px]">
            {post.description}
          </p>
          {repo && (
            <a className="btn btn-ghost mt-5 h-9 text-xs" href={repo} target="_blank" rel="noopener noreferrer">
              <Github className="h-4 w-4" aria-hidden="true" />
              <span className="truncate">GitHub · {repo.split("/").pop()}</span>
            </a>
          )}
        </header>

        <div className="detail-meta">
          <dl className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4 sm:gap-0">
            {meta.map((item, index) => (
              <div
                key={t(item.label)}
                className={
                  index > 0 ? "sm:border-l sm:border-line/[0.08] sm:pl-5" : "sm:pr-5"
                }
              >
                <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
                  {t(item.label)}
                </dt>
                <dd className="mt-1.5 text-[12.5px] text-fg/90">{item.value}</dd>
              </div>
            ))}
          </dl>

          {post.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-1.5">
              {post.tags.map((tag) => (
                <Link
                  key={tag.id}
                  href={`/blog?tag=${tag.slug}`}
                  className="rounded-[3px] border border-line/[0.09] px-1.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.08em] text-faint transition-colors hover:border-line/25 hover:text-fg"
                >
                  {tag.name}
                </Link>
              ))}
            </div>
          )}
        </div>

        {post.cover && (
          <figure>
            <CoverArtwork src={post.cover} ratio="aspect-[16/9] max-h-[31rem] sm:aspect-[2.35/1]" priority />
          </figure>
        )}

        <ReadingLayout
          markdown={post.content}
          readingMinutes={post.reading_minutes}
          title={post.title}
          url={url}
        >
          {(newer || older) && (
            <nav
              aria-label={t("Adjacent articles")}
              className="mt-12 grid gap-4 border-t border-line/[0.09] pt-6 sm:grid-cols-2"
            >
              {newer ? (
                <Link
                  href={`/blog/${newer.slug}`}
                  className="index-row group flex flex-col gap-2 border-b border-line/[0.09] py-4"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-faint">
                    <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" />
                    {t("Newer")}
                  </span>
                  <span className="text-[13.5px] font-medium leading-snug text-fg transition-colors group-hover:text-accent">
                    {newer.title}
                  </span>
                </Link>
              ) : (
                <span className="hidden sm:block" aria-hidden="true" />
              )}
              {older ? (
                <Link
                  href={`/blog/${older.slug}`}
                  className="index-row group flex flex-col gap-2 border-b border-line/[0.09] py-4 sm:items-end sm:text-right"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-faint">
                    {t("Older")}
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="text-[13.5px] font-medium leading-snug text-fg transition-colors group-hover:text-accent">
                    {older.title}
                  </span>
                </Link>
              ) : (
                <span className="hidden sm:block" aria-hidden="true" />
              )}
            </nav>
          )}
        </ReadingLayout>
      </article>

      {related.length > 0 && (
        <section className="container-page content-section">
          <Reveal>
            <div className="border-t border-line/[0.09] pt-5">
              <div className="flex items-baseline gap-4">
                <span className="label">{t("Related")}</span>
                <h2 className="text-[20px] font-semibold tracking-tight text-fg">
                  {t("Keep reading")}
                </h2>
              </div>
            </div>
          </Reveal>
          <div className="writing-index mt-6">
            {related.map((item) => <PostCard key={item.id} post={item} />)}
          </div>
        </section>
      )}
    </>
  );
}
