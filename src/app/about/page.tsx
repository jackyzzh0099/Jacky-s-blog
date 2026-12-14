import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Github, Instagram, Mail, type LucideIcon } from "lucide-react";

import { PageHeader } from "@/components/site/page-header";
import { SectionHeading } from "@/components/site/section-heading";
import { getSiteStats, listCategoriesWithCounts } from "@/lib/db/queries";
import { getSiteSettings, socialLinks } from "@/lib/site";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("About"),
    description:
      t((await getSiteSettings()).description),
    alternates: { canonical: "/about" },
  };
}

const CONTACT_ICONS: Record<string, LucideIcon> = { Email: Mail, GitHub: Github, Instagram };

export default async function AboutPage() {
  const t = await getTranslations();
  const [site, stats, categories] = await Promise.all([
    getSiteSettings(),
    getSiteStats(),
    listCategoriesWithCounts(),
  ]);
  const publishedFields = categories.filter((field) => field.postCount > 0);
  const contacts = socialLinks(site).filter(({ label }) => label !== "RSS");

  return (
    <div className="container-page page-shell">
      <PageHeader
        eyebrow={t("About the author")}
        title={site.author}
        description={t(site.description)}
        meta={
          <>
            {t(site.role)} · {t(site.location)}
            <br />
            {t("Est.")} {site.established} · v{site.version}
          </>
        }
      >
        {contacts.length > 0 && (
          <div className="mt-7 flex flex-wrap items-center gap-2">
            {contacts.map(({ href, label }) => {
              const Icon = CONTACT_ICONS[label] ?? ArrowUpRight;
              const variant = label === "Email" ? "btn-primary" : "btn-ghost";
              const external = href.startsWith("http");

              return (
                <a
                  key={label}
                  href={href}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noopener noreferrer" : undefined}
                  className={`btn ${variant} min-h-9 max-w-full break-words text-xs`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{label === "Email" ? site.email : label}</span>
                </a>
              );
            })}
          </div>
        )}
      </PageHeader>

      {publishedFields.length > 0 && (
        <section className="content-section">
          <SectionHeading title={t("Topics I write about")} />
          <ul className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {publishedFields.map((category) => (
              <li key={category.id}>
                <Link
                  href={`/blog?category=${category.slug}`}
                  className="index-row flex h-full min-h-11 items-center justify-between gap-3 rounded-md border border-line/[0.09] px-3 py-2 text-sm transition-colors hover:border-accent/35"
                >
                  <span className="min-w-0 break-words">{t(category.name)}</span>
                  <span className="shrink-0 font-mono text-xs text-muted">
                    {t.count(category.postCount, "article")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="content-section">
        <SectionHeading
          title={t("How this site is built")}
          description={t("The stack behind the blog, its editor, and the archive.")}
        />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { k: "Framework", v: "Next.js 15 · App Router · React 19" },
            { k: "Content", v: "Markdown articles in Cloudflare D1, media in Workers KV" },
            { k: "Article rendering", v: "unified · Shiki · KaTeX · Mermaid" },
            { k: "Privacy", v: "No analytics or third-party scripts. The language preference is saved locally." },
          ].map((row) => (
            <div key={row.k} className="border-t border-line/[0.09] pt-4">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
                {t(row.k)}
              </p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{t(row.v)}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-line/[0.09] pt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
          <span>{t.count(stats.posts, "article")}</span>
          <span>{t.count(stats.projects, "project")}</span>
          <span>{t.count(stats.tags, "tag")}</span>
          <Link href="/archive" className="inline-flex items-center gap-1 text-muted hover:text-fg">
            {t("Browse the archive")}
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </section>
    </div>
  );
}
