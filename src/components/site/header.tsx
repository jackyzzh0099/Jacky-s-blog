"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Mark, Wordmark } from "./mark";
import { LanguageToggle } from "./language-toggle";
import { ThemeToggle } from "./theme-toggle";
import { NAV_LINKS } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { useTranslations } from "@/lib/i18n/client";

export function Header({
  siteName,
  shortName,
}: {
  siteName: string;
  shortName: string;
}) {
  const t = useTranslations();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  const openSearch = () =>
    window.dispatchEvent(new CustomEvent("jb:open-search"));

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header
      className={cn(
        "site-header sticky top-0 z-50",
      )}
      data-scrolled={scrolled}
    >
      <div className="container-page flex h-[var(--header-h)] items-center justify-between gap-3 lg:gap-6">
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-2.5"
          aria-label={t("{site} — home", { site: siteName })}
        >
          <Mark className="shrink-0 text-fg transition-colors duration-300 group-hover:text-accent" />
          <Wordmark shortName={shortName} />
        </Link>

        <nav className="hidden shrink-0 items-center gap-1 lg:flex" aria-label={t("Primary")}>
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                "site-nav-link px-3 py-2 text-sm",
                isActive(link.href)
                  ? "text-fg"
                  : "text-muted hover:text-fg",
              )}
            >
              {t(link.label)}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={openSearch}
            className="group hidden h-9 items-center gap-2 rounded-sm border border-line/10 pl-2.5 pr-2 text-muted transition-colors hover:border-line/20 hover:text-fg sm:flex"
            aria-label={t("Search the site")}
          >
            <Search className="h-[13px] w-[13px]" strokeWidth={1.7} />
            <span className="font-mono text-[10px] uppercase tracking-[0.12em]">
              {t("Search")}
            </span>
          </button>

          <button
            type="button"
            onClick={openSearch}
            className="flex h-11 w-11 items-center justify-center rounded-md text-muted transition-colors hover:text-fg sm:hidden"
            aria-label={t("Search")}
          >
            <Search className="h-4 w-4" strokeWidth={1.7} />
          </button>

          <ThemeToggle />
          <LanguageToggle />

          <Link
            href="/admin"
            className="hidden h-9 items-center rounded-md px-2 text-xs text-muted transition-colors hover:text-fg lg:flex"
          >
            {t("Admin")}
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t("Close menu") : t("Open menu")}
            className="relative flex h-11 w-11 items-center justify-center rounded-md text-fg lg:hidden"
          >
            <span className="sr-only">{t("Menu")}</span>
            <span className="flex h-3 w-4 flex-col justify-between">
              <span
                className={cn(
                  "h-px w-full bg-current transition-transform duration-300",
                  open && "translate-y-[5.5px] rotate-45",
                )}
              />
              <span
                className={cn(
                  "h-px w-full bg-current transition-opacity duration-200",
                  open && "opacity-0",
                )}
              />
              <span
                className={cn(
                  "h-px w-full bg-current transition-transform duration-300",
                  open && "-translate-y-[5.5px] -rotate-45",
                )}
              />
            </span>
          </button>
        </div>
      </div>

      {open && (
        <div
          id="mobile-nav"
          className="site-drawer max-h-[calc(100dvh_-_var(--header-h))] overflow-y-auto overscroll-contain border-t border-line/[0.09] bg-bg lg:hidden"
        >
          <nav className="container-page flex flex-col py-2" aria-label={t("Mobile")}>
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={cn("border-b border-line/[0.07] py-3.5 text-base", isActive(link.href) ? "text-accent" : "text-fg")}
              >
                <span>{t(link.label)}</span>
              </Link>
            ))}
            <div className="flex items-center justify-between py-4">
              <Link
                href="/admin"
                className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
              >
                {t("Admin workspace")}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
