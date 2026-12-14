"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { Mark } from "./mark";
import { NAV_LINKS } from "@/lib/nav";
import type { SiteSettings } from "@/lib/site";
import { useTranslations } from "@/lib/i18n/client";

const RESOURCES = [
  { href: "/sitemap.xml", label: "Sitemap" },
];

export function Footer({
  site,
  links,
}: {
  site: SiteSettings;
  links: { label: string; href: string }[];
}) {
  const t = useTranslations();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer relative mt-[clamp(2rem,7vw,6rem)] overflow-hidden">
      <div className="noise" aria-hidden="true" />

      <div className="container-page relative">
        <div className="grid grid-cols-2 gap-7 py-10 sm:gap-8 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:py-14">
          <div className="col-span-2 min-w-0 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2.5">
              <Mark className="text-fg" />
              <span className="text-[15px] font-semibold tracking-tight">
                {site.name}
              </span>
            </Link>
            <p className="mt-5 max-w-[34ch] text-[13.5px] leading-relaxed text-muted">
              {t(site.description)}
            </p>
            {site.email && (
              <a
                href={`mailto:${site.email}`}
                className="link-line mt-4 inline-block max-w-full break-all font-mono text-[11.5px] tracking-[0.04em] text-fg"
              >
                {site.email}
              </a>
            )}
          </div>

          <div className="min-w-0">
            <p className="label mb-4">{t("Navigate")}</p>
            <ul className="space-y-2.5">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[13px] text-muted transition-colors hover:text-fg"
                  >
                    {t(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0">
            <p className="label mb-4">{t("Elsewhere")}</p>
            <ul className="space-y-2.5">
              {links.map((link) => (
                <li key={t(link.label)}>
                  <a
                    href={link.href}
                    target={link.href.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 text-[13px] text-muted transition-colors hover:text-fg"
                  >
                    {t(link.label)}
                    <ArrowUpRight
                      className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-60"
                      strokeWidth={1.8}
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0">
            <p className="label mb-4">{t("Resources")}</p>
            <ul className="space-y-2.5">
              {RESOURCES.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[13px] text-muted transition-colors hover:text-fg"
                  >
                    {t(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-line/[0.07] py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
            <span>© {year} {site.author}</span>
            <span className="hidden h-2.5 w-px bg-line/15 sm:block" />
            <span>v{site.version}</span>
            <span className="hidden h-2.5 w-px bg-line/15 sm:block" />
            <span>{t("Est.")} {site.established}</span>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
              {t(site.footerNote)}
            </span>
          </div>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="site-footer-wordmark pointer-events-none select-none px-6 pb-2 text-center font-semibold leading-[0.8] tracking-tightest text-fg/[0.028]"
        style={{ fontSize: "clamp(3rem, 15vw, 13rem)" }}
      >
        {site.shortName.toUpperCase()}
      </div>
    </footer>
  );
}
