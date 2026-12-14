import { getAbsoluteUrl } from "@/lib/absolute-url";
import type { Metadata, Viewport } from "next";

import "./globals.css";
import "./editorial.css";
import "katex/dist/katex.min.css";

import { SiteChrome } from "@/components/site/site-chrome";
import { LanguageProvider } from "@/lib/i18n/client";
import { getTranslations } from "@/lib/i18n/server";
import { getSiteSettings, socialLinks } from "@/lib/site";

const themeScript = `
(function() {
  try {
    var param = new URLSearchParams(location.search).get('theme');
    if (param === 'light' || param === 'dark') localStorage.setItem('jb-theme', param);
    var stored = localStorage.getItem('jb-theme');
    var prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    var theme = stored || (prefersLight ? 'light' : 'dark');
    var root = document.documentElement;
    root.classList.toggle('light', theme === 'light');
    root.dataset.theme = theme;
  } catch (e) {}
})();
`;

const assetRecoveryScript = `
(() => {
  const recover = () => {
    if (location.pathname.startsWith("/admin")) return;
    try {
      const key = "jb-asset-retry:" + location.pathname;
      const now = Date.now();
      if (now - Number(sessionStorage.getItem(key)) < 60000) return;
      sessionStorage.setItem(key, String(now));
      location.reload();
    } catch {}
  };
  const isChunkFailure = error => error?.name === "ChunkLoadError" ||
    /Loading (?:CSS )?chunk .* failed|Failed to fetch dynamically imported module/i.test(error?.message || "");
  const isStatic = url => url.startsWith(location.origin + "/_next/static/");
  window.addEventListener("error", event => {
    const target = event.target;
    const asset = target instanceof HTMLScriptElement ? target.src :
      target instanceof HTMLLinkElement && target.rel === "stylesheet" ? target.href : "";
    if (isStatic(asset) || isChunkFailure(event.error)) recover();
  }, true);
  document.addEventListener("DOMContentLoaded", () => {
    // An early stylesheet can fail before the inline listener runs.
    for (const stylesheet of document.querySelectorAll('link[rel="stylesheet"]')) {
      if (isStatic(stylesheet.href) && !stylesheet.disabled && !stylesheet.sheet) {
        recover();
        break;
      }
    }
  }, { once: true });
  window.addEventListener("unhandledrejection", event => {
    if (isChunkFailure(event.reason)) recover();
  });
  window.addEventListener("jb:asset-retry", recover);
})();
`;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#08090B" },
    { media: "(prefers-color-scheme: light)", color: "#FAFAF7" },
  ],
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  const absoluteUrl = await getAbsoluteUrl();
  const site = await getSiteSettings();
  const url = absoluteUrl("/");

  return {
    metadataBase: new URL(url),
    title: {
      default: `${site.name} — ${t(site.tagline)}`,
      template: `%s — ${site.name}`,
    },
    description: t(site.description),
    applicationName: site.name,
    authors: [{ name: site.author, url: absoluteUrl("/about") }],
    creator: site.author,
    keywords: [
      "computer science",
      "systems programming",
      "cybersecurity",
      "machine learning",
      "embedded systems",
      "photography",
      "technical blog",
    ],
    alternates: {
      canonical: "/",
      types: { "application/rss+xml": "/feed.xml" },
    },
    openGraph: {
      type: "website",
      locale: t.language === "zh" ? "zh_CN" : "en_US",
      url,
      siteName: site.name,
      title: `${site.name} — ${t(site.tagline)}`,
      description: t(site.description),
    },
    twitter: {
      card: "summary_large_image",
      title: `${site.name} — ${t(site.tagline)}`,
      description: t(site.description),
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large" },
    },
    icons: {
      icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const site = await getSiteSettings();
  const t = await getTranslations();

  return (
    <html lang={t.language === "zh" ? "zh-CN" : "en"} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: assetRecoveryScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,300..700;1,14..32,400..500&family=JetBrains+Mono:wght@400;500&family=Noto+Sans+SC:wght@400;500;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-bg text-fg antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-fg focus:px-4 focus:py-2 focus:text-sm focus:text-bg"
        >
          {t("Skip to content")}
        </a>

        <LanguageProvider language={t.language}>
          <SiteChrome site={site} links={socialLinks(site)}>
            {children}
          </SiteChrome>
        </LanguageProvider>
      </body>
    </html>
  );
}
