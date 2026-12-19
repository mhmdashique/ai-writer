// Server-only file parsing + upload validation. Originals are never modified.
import { extractText as pdfExtractText } from "unpdf";
import mammoth from "mammoth";

export type UploadFormat = "pdf" | "docx" | "txt" | "rtf";

const EXT_MAP: Record<string, UploadFormat> = {
  pdf: "pdf", docx: "docx", txt: "txt", text: "txt", rtf: "rtf",
};

export const ACCEPTED_EXTENSIONS = Object.keys(EXT_MAP);

export function maxUploadBytes(): number {
  const n = Number(process.env.MAX_UPLOAD_BYTES ?? "");
  return Number.isFinite(n) && n > 0 ? n : 25 * 1024 * 1024;
}

export class UploadValidationError extends Error {
  status = 400;
  constructor(message: string) { super(message); this.name = "UploadValidationError"; }
}

export function detectFormat(filename: string): UploadFormat {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const fmt = EXT_MAP[ext];
  if (!fmt) {
    throw new UploadValidationError(
      `Unsupported file type ".${ext}". Supported formats: PDF, DOCX, TXT, RTF.`,
    );
  }
  return fmt;
}

export function validateUpload(buffer: Buffer, filename: string): UploadFormat {
  const max = maxUploadBytes();
  if (buffer.byteLength === 0) throw new UploadValidationError("The file is empty. Choose a non-empty file.");
  if (buffer.byteLength > max) {
    const mb = (max / 1024 / 1024).toFixed(0);
    throw new UploadValidationError(
      `File is ${(buffer.byteLength / 1024 / 1024).toFixed(1)} MB, which exceeds the ${mb} MB limit. Compress it or split it and try again.`,
    );
  }
  const fmt = detectFormat(filename);
  // Magic-byte checks so a renamed file cannot slip through.
  if (fmt === "pdf" && buffer.subarray(0, 4).toString("latin1") !== "%PDF") {
    throw new UploadValidationError("This file does not look like a real PDF (missing %PDF header). Re-save it as PDF and try again.");
  }
  if (fmt === "docx" && !(buffer[0] === 0x50 && buffer[1] === 0x4b)) {
    throw new UploadValidationError("This file does not look like a real DOCX (not a ZIP package). Re-save it from Word/Google Docs and try again.");
  }
  if (fmt === "rtf" && !buffer.subarray(0, 5).toString("latin1").startsWith("{\\rtf")) {
    throw new UploadValidationError("This file does not look like RTF text (missing {\\rtf header).");
  }
  if (fmt === "txt" && buffer.includes(0)) {
    throw new UploadValidationError("This looks like a binary file, not text. Save it as plain text (UTF-8) and try again.");
  }
  return fmt;
}

/** Best-effort RTF → plain text. Handles paragraphs, tabs, \'hh escapes and \uN unicode. */
export function rtfToText(rtf: string): string {
  const SKIP_DESTINATIONS = new Set([
    "fonttbl", "colortbl", "stylesheet", "info", "pict", "object", "header", "footer",
    "headerl", "headerr", "footerl", "footerr", "footnote", "annotation", "themedata",
    "datastore", "listtable", "listoverridetable", "rsidtbl", "generator", "xmlnstbl",
  ]);
  let out = "";
  let i = 0;
  let skipDepth = 0;
  let groupDepth = 0;
  const skipStack: number[] = [];

  while (i < rtf.length) {
    const ch = rtf[i];
    if (ch === "{") {
      groupDepth++;
      // Peek destination control word.
      const m = rtf.slice(i + 1).match(/^\\([a-zA-Z]+)/);
      const dest = m?.[1];
      if (skipDepth === 0 && dest && SKIP_DESTINATIONS.has(dest)) {
        skipDepth = groupDepth;
        skipStack.push(groupDepth);
      }
      i++;
      continue;
    }
    if (ch === "}") {
      if (skipStack.length && skipStack[skipStack.length - 1] === groupDepth) {
        skipStack.pop();
        skipDepth = skipStack.length ? skipStack[skipStack.length - 1] : 0;
      }
      groupDepth = Math.max(0, groupDepth - 1);
      i++;
      continue;
    }
    if (skipDepth > 0) { i++; continue; }

    if (ch === "\\") {
      const rest = rtf.slice(i);
      const hex = rest.match(/^\\'([0-9a-fA-F]{2})/);
      if (hex) { out += String.fromCharCode(parseInt(hex[1], 16)); i += 4; continue; }
      const ctrl = rest.match(/^\\([a-zA-Z]+)(-?\d+)? ?/);
      if (ctrl) {
        const word = ctrl[1];
        if (word === "par" || word === "pard") out += "\n\n";
        else if (word === "line") out += "\n";
        else if (word === "tab") out += "\t";
        else if (word === "u") {
          let n = parseInt(ctrl[2] ?? "0", 10);
          if (n < 0) n += 65536;
          out += String.fromCharCode(n);
          // \uN is followed in RTF by the fallback char(s) — skip one char (or \'hh).
          i += ctrl[0].length;
          if (rtf[i] === "\\" && rtf[i + 1] === "'") i += 4;
          else if (i < rtf.length) i += 1;
          continue;
        }
        i += ctrl[0].length;
        continue;
      }
      const sym = rest[1];
      if (sym === "\\" || sym === "{" || sym === "}") out += sym;
      else if (sym === "~") out += " ";
      else if (sym === "-") { /* soft hyphen: drop */ }
      i += sym ? 2 : 1;
      continue;
    }
    if (ch === "\r" || ch === "\n") { i++; continue; }
    out += ch;
    i++;
  }
  return out
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export interface ParsedFile {
  format: UploadFormat;
  text: string;
  pages?: number;
  warnings: string[];
}

export async function parseFile(buffer: Buffer, filename: string): Promise<ParsedFile> {
  const fmt = validateUpload(buffer, filename);
  const warnings: string[] = [];

  if (fmt === "pdf") {
    const { text, totalPages } = await pdfExtractText(new Uint8Array(buffer), { mergePages: true });
    const joined = Array.isArray(text) ? text.join("\n\n") : text;
    if (!joined.trim()) warnings.push("No extractable text was found — this PDF may be scanned images. OCR is not supported.");
    return { format: fmt, text: joined.trim(), pages: totalPages, warnings };
  }
  if (fmt === "docx") {
    const result = await mammoth.extractRawText({ buffer });
    for (const m of result.messages) if (m.type === "warning") warnings.push(m.message);
    return { format: fmt, text: result.value.trim(), warnings };
  }
  if (fmt === "rtf") {
    warnings.push("RTF import is text-only: images, tables and complex formatting are not carried over.");
    return { format: fmt, text: rtfToText(buffer.toString("utf8")), warnings };
  }
  // txt / markdown
  const text = buffer.toString("utf8").replace(/^\uFEFF/, "");
  return { format: fmt, text: text.trim(), warnings };
}
