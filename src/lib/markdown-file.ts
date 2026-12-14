export const MAX_MARKDOWN_BYTES = 1_800_000;
export const MARKDOWN_LIMIT_MESSAGE = "Markdown exceeds the 1.8 MB limit.";

export async function readMarkdownFile(file: File, progress: (percent: number) => void) {
  const decoder = new TextDecoder();
  const chunks: string[] = [];
  const chunkSize = 128 * 1024;
  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const end = Math.min(offset + chunkSize, file.size);
    chunks.push(decoder.decode(await file.slice(offset, end).arrayBuffer(), { stream: true }));
    progress(Math.floor(end * 100 / file.size));
  }
  return chunks.join("") + decoder.decode();
}
