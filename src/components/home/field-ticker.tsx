"use client";

import { Pause, Play } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "@/lib/i18n/client";

export function FieldTicker({ entries }: { entries: { id: string; slug?: string; label: string; value: number }[] }) {
  const t = useTranslations();
  const [paused, setPaused] = useState(false);
  const Action = paused ? Play : Pause;

  return (
    <div className="home-ticker" data-paused={paused}>
      <div className="container-page home-ticker-inner">
        <span className="home-ticker-label">
          <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-accent" aria-hidden="true" />
          <span>{t("Index")}</span>
        </span>
        <div className="home-ticker-window" id="home-index-ticker" role="region" aria-label={t("Archive counts")} tabIndex={0}>
          <div className="home-ticker-track animate-marquee">
            {[false, true, true, true].map((duplicate, copy) => (
              <ul key={copy} className="home-ticker-list" aria-hidden={duplicate || undefined}>
                {entries.map(({ id, slug, label, value }) => (
                  <li key={id}><a className="home-ticker-item" tabIndex={duplicate ? -1 : 0} href={slug ? "/blog?category=" + encodeURIComponent(slug) : id === "projects" ? "/projects" : id === "fields" ? "#topics" : "/blog"}>
                    <span>{t(label)}</span>
                    <span className="text-accent">{String(value).padStart(2, "0")}</span>
                  </a></li>
                ))}
              </ul>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="home-ticker-toggle"
          aria-label={paused ? t("Resume index ticker") : t("Pause index ticker")}
          aria-controls="home-index-ticker"
          onClick={() => setPaused((value) => !value)}
        >
          <Action size={14} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
