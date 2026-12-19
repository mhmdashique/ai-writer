import type { JSONContent } from "@tiptap/core";
import { blocksToText, tiptapToBlocks } from "@/lib/tiptap/blocks";
import { blocksToDocx } from "./docx";
import { blocksToPdf } from "./pdf";
import { blocksToRtf } from "./rtf";
import type { ExportFormat } from "@/lib/export-formats";

export { EXPORT_FORMATS } from "@/lib/export-formats";
export type { ExportFormat } from "@/lib/export-formats";

export async function exportDocument(
  content: JSONContent,
  format: ExportFormat,
  title: string,
): Promise<Buffer> {
  const blocks = tiptapToBlocks(content);
  switch (format) {
    case "docx": return blocksToDocx(blocks, title);
    case "pdf": return blocksToPdf(blocks, title);
    case "rtf": return blocksToRtf(blocks, title);
    case "txt": return Buffer.from(blocksToText(blocks), "utf8");
  }
}
