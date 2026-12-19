// Server-only PDF export via pdfmake (pure JS — safe on serverless hosts).
import pdfmake from "pdfmake";
import RobotoFonts from "pdfmake/fonts/Roboto";
import type { Block, Inline } from "@/lib/tiptap/blocks";

let fontsRegistered = false;
function ensureFonts() {
  if (fontsRegistered) return;
  pdfmake.addFonts(RobotoFonts as unknown as Record<string, unknown>);
  // Never read arbitrary local files while rendering — only pdfmake's own bundled fonts.
  pdfmake.setLocalAccessPolicy((path: string) => {
    const normalized = String(path).replace(/\\/g, "/");
    return normalized.includes("/pdfmake/fonts/") || normalized.includes("/pdfmake/standard-fonts/");
  });
  fontsRegistered = true;
}

type PdfContent = Record<string, unknown>;

function inlineDefs(inlines: Inline[]): Record<string, unknown>[] {
  return inlines.map((i) => {
    const def: Record<string, unknown> = { text: i.text };
    if (i.bold) def.bold = true;
    if (i.italic) def.italics = true;
    if (i.link) { def.link = i.link; def.color = "#4F46E5"; def.decoration = "underline"; }
    return def;
  });
}

const hStyle = (level: number): string => `h${Math.min(4, Math.max(1, level))}`;

export async function blocksToPdf(blocks: Block[], title: string): Promise<Buffer> {
  ensureFonts();
  const content: PdfContent[] = [];

  for (const b of blocks) {
    switch (b.type) {
      case "heading":
        content.push({ text: inlineDefs(b.inlines), style: hStyle(b.level), margin: [0, 14, 0, 6] });
        break;
      case "paragraph":
        content.push({ text: inlineDefs(b.inlines), style: "body", margin: [0, 0, 0, 8] });
        break;
      case "blockquote":
        content.push({
          stack: [{ text: inlineDefs(b.inlines), style: "body", italics: true }],
          margin: [12, 4, 0, 8],
          border: [3, 0, 0, 0],
          style: "quoteBorder",
        });
        break;
      case "list":
        content.push({
          [b.ordered ? "ol" : "ul"]: b.items.map((item) => ({ text: inlineDefs(item), style: "body" })),
          margin: [0, 0, 0, 8],
        });
        break;
      case "table":
        if (b.rows.length) {
          content.push({
            table: {
              headerRows: 1,
              widths: b.rows[0].map(() => "*"),
              body: b.rows.map((row) => row.map((cell) => ({ text: inlineDefs(cell), style: "cell", fontSize: 9.5 }))),
            },
            layout: {
              fillColor: (rowIndex: number) => (rowIndex === 0 ? "#EEF2F7" : null),
              hLineWidth: () => 0.5,
              vLineWidth: () => 0.5,
              hLineColor: () => "#B8BCC4",
              vLineColor: () => "#B8BCC4",
              paddingLeft: () => 6,
              paddingRight: () => 6,
              paddingTop: () => 4,
              paddingBottom: () => 4,
            },
            margin: [0, 4, 0, 10],
          });
        }
        break;
      case "code":
        content.push({ text: b.text, style: "codeBlock", margin: [0, 4, 0, 10] });
        break;
      case "hr":
        content.push({ canvas: [{ type: "line", x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 0.7, lineColor: "#B8BCC4" }], margin: [0, 6, 0, 6] });
        break;
      case "image":
        content.push({ text: `[Image: ${b.alt || b.caption || b.src}]`, style: "caption", margin: [0, 2, 0, 8] });
        break;
    }
  }
  if (!content.length) content.push({ text: title || "Document", style: "h1" });

  const docTitle = title.trim() || "Document";
  const docDefinition = {
    info: { title: docTitle, author: "AI Writer", creator: "AI Writer" },
    pageSize: "A4",
    pageMargins: [56, 64, 56, 64],
    header: (currentPage: number, pageCount: number) => ({
      text: pageCount > 1 ? `${docTitle}   ·   ${currentPage} / ${pageCount}` : docTitle,
      alignment: "right",
      fontSize: 8,
      color: "#6B7280",
      margin: [56, 28, 56, 0],
    }),
    footer: (currentPage: number, pageCount: number) => ({
      text: `Page ${currentPage} of ${pageCount}`,
      alignment: "center",
      fontSize: 8,
      color: "#6B7280",
      margin: [56, 0, 56, 28],
    }),
    content,
    styles: {
      h1: { fontSize: 24, bold: true, color: "#111827" },
      h2: { fontSize: 18, bold: true, color: "#111827" },
      h3: { fontSize: 15, bold: true, color: "#111827" },
      h4: { fontSize: 13, bold: true, color: "#111827" },
      body: { fontSize: 11, lineHeight: 1.45, color: "#1F2430" },
      cell: { color: "#1F2430" },
      codeBlock: { fontSize: 9.5, color: "#1F2430" },
      caption: { fontSize: 9, italics: true, color: "#6B7280" },
      quoteBorder: { color: "#4F46E5" },
    },
    defaultStyle: { font: "Roboto" },
  };

  const pdf = pdfmake.createPdf(docDefinition);
  return pdf.getBuffer();
}
