import type { RenderedDoc } from "./markdown";

export type ReaderDocument = Omit<RenderedDoc, "html">;

export async function renderDocument(source: string, signal: AbortSignal): Promise<ReaderDocument> {
  if (source.length >= 32_000 && typeof Worker !== "undefined") {
    try {
      return await new Promise<ReaderDocument>((resolve, reject) => {
        const worker = new Worker(new URL("./markdown-worker.ts", import.meta.url));
        const abort = () => reject(signal.reason);
        signal.addEventListener("abort", abort, { once: true });
        worker.onmessage = ({ data }) => data ? resolve(data) : reject(new Error("Markdown rendering failed"));
        worker.onerror = reject;
        worker.postMessage(source);
        // Dispose when the task finishes or a newer edit supersedes it.
        const dispose = () => {
          signal.removeEventListener("abort", abort);
          worker.terminate();
        };
        signal.addEventListener("abort", dispose, { once: true });
        worker.addEventListener("message", dispose, { once: true });
        worker.addEventListener("error", dispose, { once: true });
      });
    } catch {
      signal.throwIfAborted();
    }
  }
  const { renderMarkdown } = await import("./markdown").catch((error) => {
    if (!signal.aborted) window.dispatchEvent(new Event("jb:asset-retry"));
    throw error;
  });
  signal.throwIfAborted();
  return renderMarkdown(source);
}
