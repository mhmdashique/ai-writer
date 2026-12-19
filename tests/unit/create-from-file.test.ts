import { describe, expect, it } from "vitest";
import type { JSONContent } from "@tiptap/core";
import { exportDocument } from "@/server/export";
import { parseFile } from "@/server/files/parse";
import { plainTextToTiptap, extractText } from "@/lib/tiptap/blocks";
import { dbErrorMessage, explainImportFailure } from "@/lib/workspace";
import { classifyTableProbe } from "@/lib/supabase/probe";

/**
 * The Create-from-file flow (documents/new/from-file):
 * upload PDF/DOCX/RTF/TXT → parseFile → plainTextToTiptap → document content.
 * These tests run that exact pipeline on real generated files.
 */
const source: JSONContent = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Uploaded Report" }] },
    { type: "paragraph", content: [{ type: "text", text: "Revenue grew in Q3 by a measurable amount." }] },
  ],
};

describe("create document from an uploaded file (pipeline)", () => {
  it("DOCX upload → parsed text → editable document content", async () => {
    const buf = await exportDocument(source, "docx", "Uploaded Report");
    const parsed = await parseFile(buf, "report.docx");
    expect(parsed.format).toBe("docx");
    expect(parsed.text).toContain("Revenue grew in Q3");
    const content = plainTextToTiptap(parsed.text);
    expect(extractText(content)).toContain("Uploaded Report");
  });

  it("PDF upload → parsed text", async () => {
    const buf = await exportDocument(source, "pdf", "Uploaded Report");
    const parsed = await parseFile(buf, "report.pdf");
    expect(parsed.format).toBe("pdf");
    expect(parsed.pages).toBeGreaterThanOrEqual(1);
    expect(parsed.text).toContain("Revenue");
  }, 30000);

  it("RTF upload → parsed text", async () => {
    const buf = await exportDocument(source, "rtf", "Uploaded Report");
    const parsed = await parseFile(buf, "report.rtf");
    expect(parsed.format).toBe("rtf");
    expect(parsed.text).toContain("Revenue grew in Q3");
    expect(parsed.warnings.length).toBeGreaterThan(0);
  });

  it("TXT upload → parsed text", async () => {
    const parsed = await parseFile(Buffer.from("Uploaded Report\n\nPlain revenue text."), "notes.txt");
    expect(parsed.format).toBe("txt");
    expect(parsed.text).toContain("Plain revenue text.");
  });

  it("rejects an unsupported file type with the supported list", async () => {
    await expect(parseFile(Buffer.from("# hi"), "notes.md")).rejects.toThrow(/PDF, DOCX, TXT, RTF/);
  });
});

describe("dbErrorMessage (the create-document 404)", () => {
  it("explains the missing-table 404 with the migration fix", () => {
    const msg = dbErrorMessage(
      { message: "Could not find the table 'public.documents' in the schema cache", code: "PGRST205", status: 404 },
      "fallback",
    );
    expect(msg).toContain("404");
    expect(msg).toContain("0001_init.sql");
  });

  it("passes through ordinary errors unchanged", () => {
    expect(dbErrorMessage({ message: "duplicate key value" }, "fallback")).toBe("duplicate key value");
    expect(dbErrorMessage(null, "fallback")).toBe("fallback");
  });

  it("maps a missing storage bucket (also HTTP 404) to the migration fix", () => {
    const msg = dbErrorMessage({ message: "Bucket not found" }, "fallback");
    expect(msg).toContain("0001_init.sql");
  });

  it("explains a 404 import failure as a stale build (not a bad file)", () => {
    const msg = explainImportFailure(404, undefined, "report.pdf");
    expect(msg).toContain("404");
    expect(msg).toContain("report.pdf");
    expect(msg).toMatch(/rebuild/i);
  });

  it("passes through real parse errors (validation, configuration)", () => {
    expect(explainImportFailure(400, "File is 30.0 MB, which exceeds the 25 MB limit.", "big.pdf"))
      .toContain("exceeds the 25 MB limit");
    expect(explainImportFailure(503, "Supabase is not configured.", "a.txt"))
      .toBe("Supabase is not configured.");
    expect(explainImportFailure(502, undefined, "a.txt")).toContain("HTTP 502");
  });

  it("classifies missing-table probes for the health check", () => {
    expect(classifyTableProbe(404, "PGRST205")).toBe("missing");
    expect(classifyTableProbe(404, null)).toBe("missing");
    expect(classifyTableProbe(200, null)).toBe("present");
    expect(classifyTableProbe(403, "42501")).toBe("present"); // RLS-blocked anon read = table exists
    expect(classifyTableProbe(401, null)).toBe("present");
  });
});
