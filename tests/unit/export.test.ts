import { describe, expect, it } from "vitest";
import mammoth from "mammoth";
import type { JSONContent } from "@tiptap/core";
import { exportDocument } from "@/server/export";

const doc: JSONContent = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Exportable Report" }] },
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Findings" }] },
    { type: "paragraph", content: [{ type: "text", text: "Revenue grew in Q3 by a measurable amount." }] },
    {
      type: "bulletList",
      content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Key point one" }] }] }],
    },
  ],
};

describe("exporters produce valid files", () => {
  it("DOCX is a ZIP package that mammoth can re-read (stays editable)", async () => {
    const buf = await exportDocument(doc, "docx", "Exportable Report");
    expect(buf.subarray(0, 2).toString("latin1")).toBe("PK");
    expect(buf.byteLength).toBeGreaterThan(2000);
    const { value } = await mammoth.extractRawText({ buffer: buf });
    expect(value).toContain("Exportable Report");
    expect(value).toContain("Revenue grew in Q3");
    expect(value).toContain("Key point one");
  });

  it("PDF starts with %PDF and is non-trivial", async () => {
    const buf = await exportDocument(doc, "pdf", "Exportable Report");
    expect(buf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(buf.byteLength).toBeGreaterThan(3000);
  }, 30000);

  it("RTF and TXT contain the content", async () => {
    const rtf = (await exportDocument(doc, "rtf", "T")).toString("utf8");
    expect(rtf).toContain("{\\rtf1");
    expect(rtf).toContain("Exportable Report");
    const txt = (await exportDocument(doc, "txt", "T")).toString("utf8");
    expect(txt).toContain("Exportable Report");
    expect(txt).not.toContain("# Exportable");
  });
});
