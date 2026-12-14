import Link from "next/link";
import { PointerGrid } from "@/components/site/pointer-grid";
import { getTranslations } from "@/lib/i18n/server";

const SUGGESTIONS = [
  { href: "/blog", label: "Writing", hint: "Every article, filtered by field" },
  { href: "/projects", label: "Projects", hint: "Browse the projects" },
  { href: "/archive", label: "Archive", hint: "The chronology" },
];

export default async function NotFound() {
  const t = await getTranslations();
  return (
    <div className="container-page flex min-h-[68svh] flex-col justify-center py-14">
      <header className="editorial-heading pb-6">
        <PointerGrid />
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">
          {t("Error 404 / Route not found")}
        </p>
        <h1 className="mt-6 max-w-[16ch] text-[clamp(2.6rem,8vw,5.4rem)] font-semibold leading-[0.95] tracking-[-0.05em] text-fg">
          {t("Page not found")}
        </h1>
        <p className="mt-6 max-w-[46ch] text-[14px] leading-[1.75] text-muted">
          {t("The link may be outdated. You can browse the articles, projects, or archive below.")}
        </p>
      </header>

      <div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {SUGGESTIONS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="index-row group flex items-start justify-between gap-4 border-t border-line/[0.12] pt-4"
            >
              <div>
                <p className="text-[15px] font-medium text-fg transition-colors group-hover:text-accent">
                  {t(item.label)}
                </p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                  {t(item.hint)}
                </p>
              </div>
              <span aria-hidden="true" className="text-xs text-faint transition-colors group-hover:text-accent">↗</span>
            </Link>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link href="/" className="btn btn-primary h-9 text-[12px]">
            {t("Back to the index")}
          </Link>
          <Link href="/search" className="btn btn-ghost h-9 text-[12px]">
            {t("Search the site")}
          </Link>
        </div>
      </div>
    </div>
  );
}
