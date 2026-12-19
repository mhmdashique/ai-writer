import type { Block, Inline } from "@/lib/tiptap/blocks";

function escapeRtf(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    const ch = text[i];
    if (ch === "\\" || ch === "{" || ch === "}") {
      out += `\\${ch}`;
    } else if (ch === "\n") {
      out += "\\line ";
    } else if (ch === "\t") {
      out += "\\tab ";
    } else if (code >= 32 && code < 127) {
      out += ch;
    } else if (code >= 127) {
      // RTF \uN takes a signed 16-bit integer followed by a replacement char '?'
      const signed = code > 32767 ? code - 65536 : code;
      out += `\\u${signed}?`;
    }
  }
  return out;
}

function renderInlines(inlines: Inline[]): string {
  return inlines
    .map((inline) => {
      let s = escapeRtf(inline.text);
      if (inline.code) s = `{\\f1 ${s}}`;
      if (inline.italic) s = `{\\i ${s}}`;
      if (inline.bold) s = `{\\b ${s}}`;
      return s;
    })
    .join("");
}

export function blocksToRtf(blocks: Block[], title: string): Buffer {
  const parts: string[] = [
    "{\\rtf1\\ansi\\deff0",
    "{\\fonttbl{\\f0\\fnil\\fcharset0 Georgia;}{\\f1\\fmodern\\fcharset0 Courier New;}}",
    "\\paperw12240\\paperh15840\\margl1440\\margr1440\\margt1440\\margb1440",
  ];

  if (title.trim()) {
    parts.push(`{\\pard\\sa240\\b\\fs36 ${escapeRtf(title.trim())}\\par}`);
  }

  for (const block of blocks) {
    switch (block.type) {
      case "heading": {
        const fs = block.level === 1 ? 32 : block.level === 2 ? 28 : 24;
        parts.push(`{\\pard\\sb200\\sa120\\b\\fs${fs} ${renderInlines(block.inlines)}\\par}`);
        break;
      }
      case "paragraph": {
        parts.push(`{\\pard\\sa140\\fs22 ${renderInlines(block.inlines)}\\par}`);
        break;
      }
      case "list": {
        block.items.forEach((item, idx) => {
          const prefix = block.ordered ? `${idx + 1}. ` : "\\bullet  ";
          parts.push(`{\\pard\\li360\\sa80\\fs22 ${prefix}${renderInlines(item)}\\par}`);
        });
        break;
      }
      case "blockquote": {
        parts.push(`{\\pard\\li480\\sa140\\i\\fs22 ${renderInlines(block.inlines)}\\par}`);
        break;
      }
      case "code": {
        parts.push(`{\\pard\\li240\\sa140\\f1\\fs20 ${escapeRtf(block.text)}\\par}`);
        break;
      }
      case "table": {
        for (const row of block.rows) {
          const rowText = row.map((cell) => renderInlines(cell)).join("  |  ");
          parts.push(`{\\pard\\sa80\\fs20 ${rowText}\\par}`);
        }
        break;
      }
      case "hr": {
        parts.push("{\\pard\\sa140\\brdrb\\brdrs\\brdrw10 \\par}");
        break;
      }
      case "image": {
        const label = block.caption || block.alt || "Image";
        parts.push(`{\\pard\\sa140\\i\\fs20 [${escapeRtf(label)}]\\par}`);
        break;
      }
    }
  }

  parts.push("}");
  return Buffer.from(parts.join("\n"), "utf8");
}
