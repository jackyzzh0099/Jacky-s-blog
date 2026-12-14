"use client";

import { ArrowUp, ChevronDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import type { TocItem } from "@/lib/markdown";
import { useMarkdownDocument } from "./markdown-document";
import { useTranslations } from "@/lib/i18n/client";

const EMPTY_TOC: TocItem[] = [];

type Branch = TocItem & { children: Branch[] };

function outline(items: TocItem[]) {
  const roots: Branch[] = [];
  const stack: Branch[] = [];
  for (const item of items) {
    while (stack.length && stack[stack.length - 1].depth >= item.depth) stack.pop();
    const branch: Branch = { ...item, children: [] };
    (stack.at(-1)?.children ?? roots).push(branch);
    stack.push(branch);
  }
  return roots;
}

function Outline({ nodes, active }: { nodes: Branch[]; active?: string }) {
  const t = useTranslations();
  const [closed, setClosed] = useState<Set<string>>(() => new Set());
  return (
    <ul>
      {nodes.map(({ id, text, children }) => {
        const folded = closed.has(id);
        return (
          <li key={id}>
            <div className="flex items-center">
              <a className="toc-link min-w-0 flex-1 break-words" href={`#${encodeURIComponent(id)}`}
                data-active={active === id} aria-current={active === id ? "location" : undefined}>
                {text}
              </a>
              {children.length > 0 && (
                <button type="button" aria-expanded={!folded}
                  aria-label={`${t(folded ? "Expand section" : "Collapse section")} · ${text}`}
                  className="grid size-10 shrink-0 place-items-center text-faint hover:text-fg lg:size-7"
                  onClick={() => setClosed(previous => {
                    const next = new Set(previous);
                    if (next.has(id)) next.delete(id);
                    else next.add(id);
                    return next;
                  })}>
                  <ChevronDown aria-hidden="true" className={`size-3.5 motion-safe:transition-transform ${folded ? "-rotate-90" : ""}`} />
                </button>
              )}
            </div>
            {children.length > 0 && (
              <div hidden={folded} className="pl-3">
                <Outline nodes={children} active={active} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function Toc({
  variant = "sidebar",
}: {
  variant?: "sidebar" | "inline";
}) {
  const t = useTranslations();
  const items = useMarkdownDocument()?.toc ?? EMPTY_TOC;
  const nodes = useMemo(() => outline(items), [items]);
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    if (variant !== "sidebar" || items.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-88px 0px -68% 0px", threshold: [0, 1] },
    );

    for (const item of items) {
      const element = document.getElementById(item.id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [items, variant]);

  if (items.length < 2) return null;

  if (variant === "inline") {
    return (
      <details className="group mb-8 border border-line/[0.09] lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3">
          <span className="label text-muted">
            {t("Contents —")} {items.length} {t("sections")}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-faint transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-line/[0.08] px-4 py-3">
          <Outline nodes={nodes} />
        </div>
      </details>
    );
  }

  return (
    <nav aria-label={t("Table of contents")} className="sticky top-[calc(var(--header-h)_+_1rem)] hidden lg:block">
      <p className="label mb-4">{t("On this page")}</p>
      <div className="max-h-[62vh] overflow-y-auto pr-2">
        <Outline nodes={nodes} active={activeId || items[0]?.id} />
      </div>

      <div className="mt-6 border-t border-line/[0.08] pt-4">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="group inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-faint transition-colors hover:text-fg"
        >
          <ArrowUp className="h-3 w-3 transition-transform group-hover:-translate-y-0.5" />
          {t("Back to top")}
        </button>
      </div>
    </nav>
  );
}
