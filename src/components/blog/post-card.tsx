import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { CoverArtwork } from "@/components/site/cover-artwork";
import type { PostSummary } from "@/lib/db/types";
import { cn, formatDate } from "@/lib/utils";
import { getTranslations } from "@/lib/i18n/server";

export async function PostCard({
  post,
  variant = "row",
  heading: Heading = "h3",
}: {
  post: PostSummary;
  variant?: "row" | "lead";
  heading?: "h2" | "h3";
}) {
  const t = await getTranslations();
  const lead = variant === "lead";
  const date = post.published_at ?? post.created_at;

  return (
    <article className={cn("group min-w-0", lead ? "writing-feature" : "writing-entry")}>
      <Link
        href={`/blog/${post.slug}`}
        prefetch={false}
        className="writing-link"
        data-cover={Boolean(post.cover)}
      >
        <div className="writing-meta font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
          <span className="text-fg/85">{t(post.category?.name ?? "Article")}</span>
          <time dateTime={date}>{formatDate(date, t.language)}</time>
          <span>{post.reading_minutes} {t("min read")}</span>
        </div>
        <div className="writing-copy min-w-0">
          <Heading className="writing-title text-balance break-words text-fg">
            {post.title}
          </Heading>
          <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-muted">
            {post.description}
          </p>
        </div>
        {(lead || post.cover) && (
          <CoverArtwork
            src={post.cover}
            className="writing-artwork"
            ratio={lead ? "aspect-[16/9]" : "aspect-[16/10]"}
          />
        )}
        <ArrowUpRight className="entry-arrow writing-arrow h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
      </Link>
    </article>
  );
}
