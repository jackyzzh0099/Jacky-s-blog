import { renderMarkdown } from "./markdown";

self.onmessage = async ({ data }: MessageEvent<string>) => {
  try {
    const { parts, toc, mermaidCount } = await renderMarkdown(data);
    self.postMessage({ parts, toc, mermaidCount });
  } catch {
    self.postMessage(null);
  }
};
