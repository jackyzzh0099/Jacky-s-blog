import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/admin/login-form";
import { InstrumentDial } from "@/components/home/instrument";
import { Mark } from "@/components/site/mark";
import { PointerGrid } from "@/components/site/pointer-grid";
import { LanguageToggle } from "@/components/site/language-toggle";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { getSessionUser } from "@/lib/auth";
import { getSiteSettings } from "@/lib/site";
import { getTranslations } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
export async function generateMetadata() : Promise<Metadata> {
  const t = await getTranslations();
  return {
    title: t("Sign in"),
    robots: { index: false, follow: false },
  };
}

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/admin");
  const site = await getSiteSettings();

  return (
    <main id="main" className="site-ambient relative isolate flex min-h-dvh flex-col overflow-hidden">
      <header className="container-page editorial-heading flex h-[var(--header-h)] items-center justify-between gap-4">
        <PointerGrid />
        <Link href="/" className="flex min-w-0 items-center gap-2.5" data-grid-dim>
          <Mark className="shrink-0" />
          <span className="truncate font-semibold tracking-tight">{site.name}</span>
        </Link>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <LanguageToggle />
        </div>
      </header>
      <div className="container-page relative grid flex-1 items-center gap-10 py-8 sm:py-14 lg:grid-cols-2">
        <div className="mx-auto hidden w-full max-w-[480px] lg:block">
          <InstrumentDial />
        </div>
        <div className="mx-auto w-full min-w-0 login-panel max-w-[27rem] rounded-xl border border-line/[0.10] bg-card p-[clamp(1.125rem,4vw,2.75rem)]">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
