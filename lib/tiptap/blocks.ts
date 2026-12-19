import type { JSONContent } from "@tiptap/core";

export interface Inline {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  link?: string;
}

export type Block =
  | { type: "heading"; level: number; inlines: Inline[] }
  | { type: "paragraph"; inlines: Inline[] }
  | { type: "list"; ordered: boolean; items: Inline[][] }
  | { type: "table"; rows: Inline[][][] }
  | { type: "blockquote"; inlines: Inline[] }
  | { type: "code"; text: string }
  | { type: "hr" }
  | { type: "image"; src: string; alt: string; caption?: string };

export function inlinesToText(inlines: Inline[]): string {
  return inlines.map((i) => i.text).join("");
}

function nodeInlines(node: JSONContent | undefined): Inline[] {
  if (!node?.content) return [];
  const out: Inline[] = [];
  for (const child of node.content) {
    if (child.type === "text") {
      const marks = child.marks ?? [];
      const link = marks.find((m) => m.type === "link")?.attrs?.href as string | undefined;
      out.push({
        text: child.text ?? "",
        bold: marks.some((m) => m.type === "bold"),
        italic: marks.some((m) => m.type === "italic"),
        code: marks.some((m) => m.type === "code"),
        link,
      });
    } else if (child.type === "hardBreak") {
      out.push({ text: "\n" });
    } else if (child.content) {
      out.push(...nodeInlines(child));
    }
  }
  return out;
}

function listItems(node: JSONContent): Inline[][] {
  return (node.content ?? []).map((item) => {
    const texts: Inline[] = [];
    for (const child of item.content ?? []) {
      if (child.type === "paragraph") texts.push(...nodeInlines(child));
      else if (child.type === "bulletList" || child.type === "orderedList") {
        for (const sub of listItems(child)) texts.push({ text: " " }, ...sub);
      }
    }
    return texts;
  });
}

export function tiptapToBlocks(doc: JSONContent | null | undefined): Block[] {
  if (!doc?.content) return [];
  const blocks: Block[] = [];
  for (const node of doc.content) {
    switch (node.type) {
      case "heading":
        blocks.push({ type: "heading", level: Number(node.attrs?.level ?? 2), inlines: nodeInlines(node) });
        break;
      case "paragraph": {
        const inlines = nodeInlines(node);
        if (inlinesToText(inlines).trim() === "" && !node.content) break;
        blocks.push({ type: "paragraph", inlines });
        break;
      }
      case "bulletList":
        blocks.push({ type: "list", ordered: false, items: listItems(node) });
        break;
      case "orderedList":
        blocks.push({ type: "list", ordered: true, items: listItems(node) });
        break;
      case "table": {
        const rows = (node.content ?? []).map((row) =>
          (row.content ?? []).map((cell) => {
            const inlines: Inline[] = [];
            for (const p of cell.content ?? []) inlines.push(...nodeInlines(p));
            return inlines;
          }),
        );
        if (rows.length) blocks.push({ type: "table", rows });
        break;
      }
      case "blockquote":
        blocks.push({ type: "blockquote", inlines: nodeInlines(node.content?.[0] ?? node) });
        break;
      case "codeBlock":
        blocks.push({ type: "code", text: inlinesToText(nodeInlines(node)) });
        break;
      case "horizontalRule":
        blocks.push({ type: "hr" });
        break;
      case "image":
        blocks.push({
          type: "image",
          src: String(node.attrs?.src ?? ""),
          alt: String(node.attrs?.alt ?? ""),
          caption: node.attrs?.title ? String(node.attrs.title) : undefined,
        });
        break;
      default:
        if (node.content) blocks.push({ type: "paragraph", inlines: nodeInlines(node) });
    }
  }
  return blocks;
}

export function extractText(doc: JSONContent | null | undefined): string {
  return tiptapToBlocks(doc)
    .map((b) => {
      switch (b.type) {
        case "heading": case "paragraph": case "blockquote": return inlinesToText(b.inlines);
        case "list": return b.items.map((i) => inlinesToText(i)).join("\n");
        case "table": return b.rows.map((r) => r.map(inlinesToText).join(" | ")).join("\n");
        case "code": return b.text;
        case "image": return b.alt || b.caption || "";
        default: return "";
      }
    })
    .filter((s) => s.trim() !== "")
    .join("\n\n");
}

export interface HeadingRef { level: number; text: string; blockIndex: number; }
export function headingsOf(doc: JSONContent | null | undefined): HeadingRef[] {
  return tiptapToBlocks(doc).flatMap((b, i) =>
    b.type === "heading" ? [{ level: b.level, text: inlinesToText(b.inlines), blockIndex: i }] : [],
  );
}

function escapeMd(s: string): string {
  return s.replace(/([\\`*_{}[\]()#+\-.!|>])/g, "\\$1");
}
export function inlinesToMarkdown(inlines: Inline[]): string {
  return inlines
    .map((i) => {
      let t = i.code ? "`" + i.text.replace(/`/g, "") + "`" : escapeMd(i.text);
      if (i.bold) t = `**${t}**`;
      if (i.italic) t = `*${t}*`;
      if (i.link) t = `[${t}](${i.link})`;
      return t;
    })
    .join("")
    .replace(/\n/g, " ");
}

export function blocksToMarkdown(blocks: Block[]): string {
  const parts: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case "heading": parts.push(`${"#".repeat(Math.min(6, Math.max(1, b.level)))} ${inlinesToMarkdown(b.inlines)}`); break;
      case "paragraph": parts.push(inlinesToMarkdown(b.inlines)); break;
      case "blockquote": parts.push(inlinesToMarkdown(b.inlines).split("\n").map((l) => `> ${l}`).join("\n")); break;
      case "list":
        parts.push(b.items.map((item, idx) => (b.ordered ? `${idx + 1}. ` : "- ") + inlinesToMarkdown(item)).join("\n"));
        break;
      case "table": {
        if (!b.rows.length) break;
        const cell = (c: Inline[]) => inlinesToMarkdown(c).replace(/\|/g, "\\|");
        const head = b.rows[0].map(cell);
        const sep = b.rows[0].map(() => "---");
        const body = b.rows.slice(1).map((r) => `| ${r.map(cell).join(" | ")} |`);
        parts.push([`| ${head.join(" | ")} |`, `| ${sep.join(" | ")} |`, ...body].join("\n"));
        break;
      }
      case "code": parts.push("```\n" + b.text + "\n```"); break;
      case "hr": parts.push("---"); break;
      case "image": parts.push(`![${b.alt}](${b.src})`); break;
    }
  }
  return parts.join("\n\n").trim() + "\n";
}

export function blocksToText(blocks: Block[]): string {
  const parts: string[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case "heading": parts.push(inlinesToText(b.inlines)); break;
      case "paragraph": case "blockquote": parts.push(inlinesToText(b.inlines)); break;
      case "list":
        parts.push(b.items.map((item, i) => (b.ordered ? `${i + 1}. ` : "• ") + inlinesToText(item)).join("\n"));
        break;
      case "table":
        parts.push(b.rows.map((r) => r.map(inlinesToText).join(" | ")).join("\n"));
        break;
      case "code": parts.push(b.text); break;
      case "hr": parts.push("---"); break;
      case "image": parts.push(b.alt || b.caption || ""); break;
    }
  }
  return parts.filter((p) => p.trim() !== "").join("\n\n") + "\n";
}

/** Plain text / light Markdown → Tiptap JSON. Used for imports and AI results. */
export function plainTextToTiptap(text: string): JSONContent {
  const content: JSONContent[] = [];
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let paragraph: string[] = [];
  let list: string[] = [];
  let listOrdered = false;

  const flushList = () => {
    if (!list.length) return;
    content.push({
      type: listOrdered ? "orderedList" : "bulletList",
      content: list.map((item) => ({
        type: "listItem",
        content: [{ type: "paragraph", content: item ? [{ type: "text", text: item }] : [] }],
      })),
    });
    list = [];
  };
  const flushParagraph = () => {
    const t = paragraph.join(" ").trim();
    if (t) content.push({ type: "paragraph", content: [{ type: "text", text: t }] });
    paragraph = [];
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    const ul = line.match(/^\s*[-*•]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (heading) {
      flushParagraph(); flushList();
      content.push({ type: "heading", attrs: { level: heading[1].length }, content: [{ type: "text", text: heading[2] }] });
    } else if (ul || ol) {
      flushParagraph();
      if (list.length && listOrdered !== !!ol) flushList();
      listOrdered = !!ol;
      list.push((ul?.[1] ?? ol?.[1] ?? "").replace(/\*\*(.*?)\*\*/g, "$1").replace(/\*(.*?)\*/g, "$1"));
    } else if (line.trim() === "") {
      flushParagraph(); flushList();
    } else {
      flushList();
      paragraph.push(line.trim());
    }
  }
  flushParagraph(); flushList();
  if (!content.length) content.push({ type: "paragraph", content: [] });
  return { type: "doc", content };
}

export function emptyDoc(): JSONContent {
  return { type: "doc", content: [{ type: "paragraph", content: [] }] };
}

/** Build a document from generated sections: [{title, level, text(plain/markdown)}] */
export function sectionsToTiptap(
  title: string,
  sections: { title: string; level?: number; text: string }[],
): JSONContent {
  const content: JSONContent[] = [];
  if (title.trim()) {
    content.push({ type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: title }] });
  }
  for (const s of sections) {
    content.push({
      type: "heading",
      attrs: { level: Math.min(4, Math.max(2, s.level ?? 2)) },
      content: [{ type: "text", text: s.title }],
    });
    const body = plainTextToTiptap(s.text).content ?? [];
    content.push(...body.filter((n) => !(n.type === "paragraph" && !n.content?.length)));
  }
  if (!content.length) content.push({ type: "paragraph", content: [] });
  return { type: "doc", content };
}
