"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { renderDocument, type ReaderDocument as RenderedDoc } from "@/lib/render-document";
import { useTranslations } from "@/lib/i18n/client";

const MarkdownContext = createContext<RenderedDoc | null>(null);

export function MarkdownDocument({ markdown, children }: { markdown: string; children: ReactNode }) {
  const t = useTranslations();
  const [rendered, setRendered] = useState<{ source: string; doc: RenderedDoc | null }>();

  useEffect(() => {
    const controller = new AbortController();
    renderDocument(markdown, controller.signal)
      .then(
        (doc) => { if (!controller.signal.aborted) setRendered({ source: markdown, doc }); },
        () => { if (!controller.signal.aborted) setRendered({ source: markdown, doc: null }); },
      );
    return () => controller.abort();
  }, [markdown]);

  const current = rendered?.source === markdown ? rendered : undefined;
  useEffect(() => {
    if (!current?.doc || !window.location.hash) return;
    try {
      document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView();
    } catch {
      // Ignore malformed fragment identifiers.
    }
  }, [current]);

  if (!current?.doc) {
    const plain = "max-w-full whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-relaxed";
    return (
      <div className="detail-grid article-detail-grid">
        <div className="min-w-0">
          {current ? (
            <>
              <p role="status" className="mb-6 text-muted">{t("Showing plain text because formatting failed.")}</p>
              <pre className={plain}>{markdown}</pre>
            </>
          ) : (
            <>
              <div role="status" className="flex min-h-[80svh] items-start justify-center gap-3 border-t border-line/10 pt-[12svh] text-sm text-muted">
                <span aria-hidden="true" className="size-5 rounded-full border-2 border-line/20 border-t-accent motion-safe:animate-spin" />
                {t("Loading article")}
              </div>
              <noscript dangerouslySetInnerHTML={{ __html:
                `<style>.article-detail-grid [role=status]{display:none}</style><pre class="${plain}">${markdown.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</pre>`
              }} />
            </>
          )}
        </div>
      </div>
    );
  }
  return (
    <MarkdownContext.Provider value={current.doc}>
      {children}
    </MarkdownContext.Provider>
  );
}

export function useMarkdownDocument() {
  return useContext(MarkdownContext);
}
