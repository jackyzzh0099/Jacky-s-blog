"use client";

import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslations } from "@/lib/i18n/client";

export function SearchInput({ initial = "" }: { initial?: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [value, setValue] = useState(initial);

  useEffect(() => setValue(initial), [initial]);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const term = value.trim();
    router.push(term ? "/search?q=" + encodeURIComponent(term) : "/search");
  }

  return (
    <form onSubmit={submit} role="search" className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-2">
      <div className="relative min-w-0">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
        <input
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={t("Title, keyword, or tag")}
          aria-label={t("Search query")}
          className="field search-field h-12 pl-10 pr-11"
          autoComplete="off"
          spellCheck={false}
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              setValue("");
              router.push("/search");
            }}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-md text-muted hover:text-fg"
            aria-label={t("Clear search")}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <button type="submit" className="btn btn-primary h-12 px-3.5 sm:px-5">{t("Search")}</button>
    </form>
  );
}
