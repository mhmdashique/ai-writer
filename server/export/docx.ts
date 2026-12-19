// Server-only DOCX export using the `docx` library. Output stays fully editable in Word.
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import type { Block, Inline } from "@/lib/tiptap/blocks";

function runs(inlines: Inline[]): (TextRun | ExternalHyperlink)[] {
  return inlines.map((i) => {
    const run = new TextRun({
      text: i.text,
      bold: i.bold,
      italics: i.italic,
      font: i.code ? "Consolas" : "Calibri",
      size: 22,
    });
    return i.link
      ? new ExternalHyperlink({ children: [run], link: i.link })
      : run;
  });
}

const cellBorders = {
  top: { style: BorderStyle.SINGLE, size: 4, color: "B8BCC4" },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: "B8BCC4" },
  left: { style: BorderStyle.SINGLE, size: 4, color: "B8BCC4" },
  right: { style: BorderStyle.SINGLE, size: 4, color: "B8BCC4" },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: "B8BCC4" },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: "B8BCC4" },
};

export async function blocksToDocx(blocks: Block[], title: string): Promise<Buffer> {
  const headings = blocks.filter((b) => b.type === "heading");
  const children: (Paragraph | Table | TableOfContents)[] = [];

  if (headings.length >= 2) {
    children.push(new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3" }));
    children.push(new Paragraph({ text: "", pageBreakBefore: false }));
  }

  const headingLevel = (level: number) =>
    level <= 1 ? HeadingLevel.TITLE
    : level === 2 ? HeadingLevel.HEADING_1
    : level === 3 ? HeadingLevel.HEADING_2
    : HeadingLevel.HEADING_3;

  for (const b of blocks) {
    switch (b.type) {
      case "heading":
        children.push(new Paragraph({ heading: headingLevel(b.level), children: runs(b.inlines), spacing: { before: 240, after: 120 } }));
        break;
      case "paragraph":
        children.push(new Paragraph({ children: runs(b.inlines), spacing: { after: 120 } }));
        break;
      case "blockquote":
        children.push(new Paragraph({
          children: runs(b.inlines),
          indent: { left: 360 },
          border: { left: { style: BorderStyle.SINGLE, size: 12, color: "6366F1", space: 8 } },
          spacing: { after: 120 },
        }));
        break;
      case "list":
        b.items.forEach((item, idx) => {
          children.push(new Paragraph({
            children: [new TextRun({ text: `${b.ordered ? `${idx + 1}.` : "•"}  `, size: 22, font: "Calibri" }), ...runs(item)],
            indent: { left: 360 },
            spacing: { after: 60 },
          }));
        });
        break;
      case "table":
        children.push(new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: cellBorders,
          rows: b.rows.map((row, ri) =>
            new TableRow({
              tableHeader: ri === 0,
              children: row.map((cell) =>
                new TableCell({
                  children: [new Paragraph({
                    children: cell.map((i) => new TextRun({ text: i.text, bold: ri === 0 || i.bold, italics: i.italic, size: 20, font: "Calibri" })),
                  })],
                  shading: ri === 0 ? { fill: "EEF2F7" } : undefined,
                }),
              ),
            }),
          ),
        }));
        break;
      case "code":
        b.text.split("\n").forEach((line) =>
          children.push(new Paragraph({ children: [new TextRun({ text: line || " ", font: "Consolas", size: 20 })], spacing: { after: 0 } })),
        );
        break;
      case "hr":
        children.push(new Paragraph({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "B8BCC4", space: 4 } } }));
        break;
      case "image":
        children.push(new Paragraph({
          children: [new TextRun({ text: `[Image: ${b.alt || b.caption || b.src}]`, italics: true, color: "6B7280", size: 20 })],
          spacing: { after: 120 },
        }));
        break;
    }
  }

  const docTitle = title.trim() || "Document";
  const document = new Document({
    title: docTitle,
    creator: "AI Writer",
    styles: {
      default: {
        document: { run: { font: "Calibri", size: 22 } },
        heading1: { run: { font: "Calibri", size: 32, bold: true, color: "1F2430" } },
        heading2: { run: { font: "Calibri", size: 26, bold: true, color: "1F2430" } },
        heading3: { run: { font: "Calibri", size: 23, bold: true, color: "1F2430" } },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
          },
        },
        headers: {
          default: new Header({
            children: [new Paragraph({
              children: [new TextRun({ text: docTitle, size: 18, color: "6B7280", font: "Calibri" })],
              alignment: AlignmentType.RIGHT,
            })],
          }),
        },
        footers: {
          default: new Footer({
            children: [new Paragraph({
              children: [
                new TextRun({ text: "Page ", size: 18, color: "6B7280", font: "Calibri" }),
                new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "6B7280", font: "Calibri" }),
              ],
              alignment: AlignmentType.CENTER,
            })],
          }),
        },
        children,
      },
    ],
  });

  return Packer.toBuffer(document);
}
