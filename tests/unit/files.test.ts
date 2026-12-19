import { afterEach, describe, expect, it } from "vitest";
import {
  detectFormat,
  parseFile,
  rtfToText,
  validateUpload,
} from "@/server/files/parse";
import { chunkText, compareTexts } from "@/lib/chunk";
import { formatCitation } from "@/lib/citations";

describe("upload validation", () => {
  const prev = process.env.MAX_UPLOAD_BYTES;
  afterEach(() => {
    if (prev === undefined) delete process.env.MAX_UPLOAD_BYTES;
    else process.env.MAX_UPLOAD_BYTES = prev;
  });

  it("detects supported formats and rejects others with an actionable message", () => {
    expect(detectFormat("a.PDF")).toBe("pdf");
    expect(detectFormat("b.DOCX")).toBe("docx");
    expect(detectFormat("c.RTF")).toBe("rtf");
    expect(detectFormat("d.txt")).toBe("txt");
    expect(() => detectFormat("virus.exe")).toThrow(/Unsupported file type/);
    expect(() => detectFormat("notes.md")).toThrow(/Unsupported file type ".md".*PDF, DOCX, TXT, RTF/);
  });

  it("rejects empty files", () => {
    expect(() => validateUpload(Buffer.alloc(0), "a.txt")).toThrow(/empty/);
  });

  it("rejects oversized files", () => {
    process.env.MAX_UPLOAD_BYTES = "1024";
    expect(() => validateUpload(Buffer.alloc(2048, 97), "a.txt")).toThrow(/exceeds the 0 MB limit|\(1|MB limit/);
  });

  it("rejects a fake PDF (magic bytes)", () => {
    expect(() => validateUpload(Buffer.from("not a pdf at all"), "a.pdf")).toThrow(/real PDF/);
  });

  it("rejects a fake DOCX (magic bytes)", () => {
    expect(() => validateUpload(Buffer.from("plain text renamed"), "a.docx")).toThrow(/real DOCX/);
  });

  it("accepts a real text file and parses it", async () => {
    const parsed = await parseFile(Buffer.from("# Notes\n\nHello world."), "notes.txt");
    expect(parsed.format).toBe("txt");
    expect(parsed.text).toContain("Hello world.");
  });
});

describe("RTF parser", () => {
  it("extracts paragraphs, hex escapes and unicode", () => {
    const rtf = "{\\rtf1\\ansi Caf\\'e9 \\par Second line \\u233? done}";
    const text = rtfToText(rtf);
    expect(text).toContain("Café");
    expect(text).toContain("Second line");
    expect(text).toContain("é done");
  });

  it("skips font/color table destinations", () => {
    const rtf = "{\\rtf1 {\\fonttbl {\\f0 Arial;}} Body text}";
    expect(rtfToText(rtf)).toBe("Body text");
  });
});

describe("chunking & compare", () => {
  it("chunks long text without losing content", () => {
    const text = Array.from({ length: 40 }, (_, i) => `Paragraph ${i} ` + "word ".repeat(30)).join("\n\n");
    const chunks = chunkText(text, { maxChars: 900, overlap: 100 });
    expect(chunks.length).toBeGreaterThan(3);
    const joined = chunks.join("\n");
    expect(joined).toContain("Paragraph 0");
    expect(joined).toContain("Paragraph 39");
  });

  it("reports added and removed lines", () => {
    const d = compareTexts("alpha\nbeta\ngamma", "alpha\nbeta changed\ngamma\ndelta");
    expect(d.changed).toBe(true);
    expect(d.added).toContain("delta");
    expect(d.removed).toContain("beta");
  });

  it("reports no change for identical text", () => {
    expect(compareTexts("same\ntext", "same\ntext").changed).toBe(false);
  });
});

describe("citations are built only from retrieved metadata", () => {
  const src = { title: "Remote work study", url: "https://example.org/study", publishedAt: "2024-03-01" };
  it("formats APA with year and URL, no invented author", () => {
    const c = formatCitation(src, "APA");
    expect(c).toContain("(2024).");
    expect(c).toContain("Remote work study");
    expect(c).toContain("https://example.org/study");
  });
  it("uses n.d. when no date was retrieved", () => {
    expect(formatCitation({ title: "X", url: "https://x.example" }, "MLA")).toContain("n.d.");
  });
});
