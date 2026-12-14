"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PointerGrid } from "@/components/site/pointer-grid";
import { useTranslations } from "@/lib/i18n/client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations();
  useEffect(() => {
    // Surface the failure in the console for whoever is debugging it; there is
    // no client-side telemetry on this site by design.
    console.error(error);
  }, [error]);

  return (
    <div className="container-page flex min-h-[68svh] flex-col justify-center py-14">
      <header className="editorial-heading pb-6">
        <PointerGrid />
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">
          {t("Runtime error / 500")}
        </p>
        <h1 className="mt-6 max-w-[18ch] text-[clamp(2rem,5vw,3.4rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-fg">
          {t("This page couldn’t load")}
        </h1>
        <p className="mt-5 max-w-[52ch] text-[13.5px] leading-[1.75] text-muted">
          {t("Try again or return to the home page.")}
        </p>
      </header>

      {error.digest && (
        <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
          {t("digest")} {error.digest}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button type="button" onClick={reset} className="btn btn-primary h-9 text-[12px]">
          {t("Try again")}
        </button>
        <Link href="/" className="btn btn-ghost h-9 text-[12px]">
          {t("Back to the index")}
        </Link>
      </div>
    </div>
  );
}
