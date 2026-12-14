"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { LANGUAGE_COOKIE } from "@/lib/i18n/catalog";
import { useTranslations } from "@/lib/i18n/client";

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { language } = useTranslations();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const destination = language === "en" ? "zh" : "en";
  const label = language === "en" ? "Switch to Chinese" : "切换到英文";

  function toggle() {
    document.cookie = `${LANGUAGE_COOKIE}=${destination}; Path=/; Max-Age=31536000; SameSite=Lax`;
    startTransition(() => router.refresh());
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-label={label}
      title={label}
      className={`language-toggle inline-flex shrink-0 items-center justify-center gap-[0.18rem] rounded-sm font-mono text-[9.5px] tabular-nums ${compact ? "h-8 px-1.5" : "h-11 px-1.5 sm:h-9 sm:px-2"}`}
    >
      <span lang="en" className={language === "en" ? "text-fg" : "text-muted"}>EN</span>
      <span aria-hidden="true" className="text-faint">/</span>
      <span lang="zh-CN" className={language === "zh" ? "text-fg" : "text-muted"}>CN</span>
    </button>
  );
}
