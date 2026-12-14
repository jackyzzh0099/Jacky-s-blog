import type { ReactNode } from "react";
import Link from "next/link";
import { Github, Mail } from "lucide-react";

import { getTranslations } from "@/lib/i18n/server";
import { getSiteSettings } from "@/lib/site";
import { ArticleContent } from "./article-content";
import { MarkdownDocument } from "./markdown-document";
import { ShareRow } from "./share-row";
import { Toc } from "./toc";

export async function ReadingLayout({
  markdown, readingMinutes, title, url, children,
}: {
  markdown: string;
  readingMinutes: number;
  title: string;
  url: string;
  children?: ReactNode;
}) {
  const [site, t] = await Promise.all([getSiteSettings(), getTranslations()]);

  return (
    <MarkdownDocument markdown={markdown}>
      <div className="detail-grid article-detail-grid">
        <div className="min-w-0">
          <Toc variant="inline" />
          <ArticleContent
            readingMinutes={readingMinutes}
            headingColors={site.markdownHeadingColors}
          />

          <div className="mt-14 border-t border-line/[0.09] pt-6">
            <ShareRow url={url} title={title} />
          </div>

          <div className="reading-note mt-8 flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
                {t("Written by")}
              </p>
              <p className="mt-1.5 text-[14px] font-medium text-fg">{site.author}</p>
              <p className="mt-1 text-[12px] text-muted">{t(site.role)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/about"
                className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-line/10 px-2.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:border-line/25 hover:text-fg"
              >
                {t("About")}
              </Link>
              {site.github && (
                <a
                  href={site.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-line/10 px-2.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:border-line/25 hover:text-fg"
                >
                  <Github className="h-3 w-3" />
                  GitHub
                </a>
              )}
              {site.email && (
                <a
                  href={`mailto:${site.email}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[3px] border border-line/10 px-2.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted transition-colors hover:border-line/25 hover:text-fg"
                >
                  <Mail className="h-3 w-3" />
                  {t("Email")}
                </a>
              )}
            </div>
          </div>

          {children}
        </div>

        <aside className="relative hidden lg:block">
          <Toc />
        </aside>
      </div>
    </MarkdownDocument>
  );
}
