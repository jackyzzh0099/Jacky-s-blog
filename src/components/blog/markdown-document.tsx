"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { renderDocument, type ReaderDocument as RenderedDoc } from "@/lib/render-document";

const MarkdownContext = createContext<RenderedDoc | null>(null);

export function MarkdownDocument({ markdown, children }: { markdown: string; children: ReactNode }) {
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

  const escaped = markdown.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  return (
    <MarkdownContext.Provider value={current?.doc ?? null}>
      {children}
      <noscript
        dangerouslySetInnerHTML={{ __html: `<pre class="whitespace-pre-wrap break-words">${escaped}</pre>` }}
      />
      {current && !current.doc && (
        <pre className="whitespace-pre-wrap break-words">{markdown}</pre>
      )}
    </MarkdownContext.Provider>
  );
}

export function useMarkdownDocument() {
  return useContext(MarkdownContext);
}
