"use client";

import { ArrowUp, ChevronDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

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
                data-heading={id} data-active={active === id} aria-current={active === id ? "location" : undefined}>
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

  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = list.current;
    const body = box?.closest(".article-detail-grid")?.querySelector(".article-body");
    if (!box || !body) return;
    const headings = Array.from(body.querySelectorAll<HTMLElement>(":is(h1,h2,h3,h4,h5,h6)[id]"));
    if (!headings.length) return;

    let frame = 0, motion = 0, previous = -1;
    const stop = () => cancelAnimationFrame(motion);
    let rows: HTMLElement[] = [];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      frame = 0;
      if (!rows.length) return;
      // Binary search also handles jumps that skip entire sections.
      const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const line = padding + parseFloat(getComputedStyle(headings[0]).scrollMarginTop) + 2;
      let lo = 0, hi = headings.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (headings[mid].getBoundingClientRect().top <= line) lo = mid + 1;
        else hi = mid;
      }
      const index = body.getBoundingClientRect().bottom <= innerHeight && scrollY > 0
        ? headings.length - 1 : Math.max(0, lo - 1);
      if (index === previous) return;
      stop();
      previous = index;
      const id = headings[index].id;
      setActiveId(id);
      const row = rows.findIndex(link => link.dataset.heading === id);
      if (row < 0 || box.scrollHeight <= box.clientHeight) return;

      // Leave three full neighbours on each side. Round to actual row edges
      // so a wrapped title still counts as one step.
      const origin = box.getBoundingClientRect().top - box.scrollTop;
      const bounds = (i: number) => rows[i].parentElement!.getBoundingClientRect();
      const top = (i: number) => bounds(i).top - origin;
      const before = top(Math.max(0, row - 3));
      const after = bounds(Math.min(rows.length - 1, row + 3)).bottom - origin - box.clientHeight;
      let target = box.scrollTop;
      if (after > before) {
        target = top(row) - box.clientHeight / 3;
      } else if (after > target + .5) {
        let first = row;
        while (first > 0 && top(first - 1) >= after - .5) first--;
        target = top(first);
      } else if (before < target - .5) {
        target = before;
      }
      // Bound the duration even when a jump spans hundreds of headings.
      const start = box.scrollTop;
      const delta = Math.min(box.scrollHeight - box.clientHeight, Math.max(0, target)) - start;
      if (Math.abs(delta) < .5) return;
      const time = performance.now();
      const tick = (now: number) => {
        const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - time) / 190));
        box.scrollTop = start + delta * (1 - (1 - t) ** 3);
        if (t < 1) motion = requestAnimationFrame(tick);
      };
      tick(time);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const refresh = () => {
      rows = Array.from(box.querySelectorAll<HTMLElement>(".toc-link"))
        .filter(link => link.getClientRects().length > 0);
      previous = -1;
      schedule();
    };
    const resize = new ResizeObserver(refresh);
    resize.observe(box);
    resize.observe(box.firstElementChild!);
    resize.observe(body);
    box.addEventListener("wheel", stop, { passive: true });
    box.addEventListener("pointerdown", stop);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", refresh);
    return () => {
      cancelAnimationFrame(frame);
      stop();
      box.removeEventListener("wheel", stop);
      box.removeEventListener("pointerdown", stop);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", refresh);
    };
  }, [items]);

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
      <div ref={list} className="max-h-[62vh] overflow-y-auto pr-2">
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
