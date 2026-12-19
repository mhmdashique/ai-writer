import { describe, expect, it } from "vitest";
import type { JSONContent } from "@tiptap/core";
import {
  blocksToMarkdown,
  blocksToText,
  extractText,
  headingsOf,
  plainTextToTiptap,
  sectionsToTiptap,
  tiptapToBlocks,
} from "@/lib/tiptap/blocks";

const doc: JSONContent = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Quarterly Report" }] },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Results grew by " },
        { type: "text", text: "12%", marks: [{ type: "bold" }] },
        { type: "text", text: " — see " },
        { type: "text", text: "details", marks: [{ type: "link", attrs: { href: "https://example.com" } }] },
        { type: "text", text: "." },
      ],
    },
    {
      type: "bulletList",
      content: [
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Revenue up" }] }] },
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Costs down" }] }] },
      ],
    },
    {
      type: "table",
      content: [
        {
          type: "tableRow",
          content: [
            { type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: "Metric" }] }] },
            { type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: "Value" }] }] },
          ],
        },
        {
          type: "tableRow",
          content: [
            { type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: "Users" }] }] },
            { type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: "42" }] }] },
          ],
        },
      ],
    },
  ],
};

describe("tiptap → blocks → serializers", () => {
  it("extracts all text including tables and lists", () => {
    const text = extractText(doc);
    expect(text).toContain("Quarterly Report");
    expect(text).toContain("Results grew by 12%");
    expect(text).toContain("Revenue up");
    expect(text).toContain("Users | 42");
  });

  it("finds headings with levels", () => {
    expect(headingsOf(doc)).toEqual([{ level: 1, text: "Quarterly Report", blockIndex: 0 }]);
  });

  it("renders Markdown with heading, bold, link, list and table", () => {
    const md = blocksToMarkdown(tiptapToBlocks(doc));
    expect(md).toContain("# Quarterly Report");
    expect(md).toContain("**12%**");
    expect(md).toContain("[details](https://example.com)");
    expect(md).toContain("- Revenue up");
    expect(md).toContain("| Metric | Value |");
    expect(md).toContain("| Users | 42 |");
  });

  it("renders plain text without markdown syntax", () => {
    const txt = blocksToText(tiptapToBlocks(doc));
    expect(txt).toContain("Quarterly Report");
    expect(txt).not.toContain("# Quarterly");
    expect(txt).not.toContain("**");
  });

  it("round-trips plain text → tiptap → text", () => {
    const t = plainTextToTiptap("# Title\n\nFirst paragraph.\n\n- one\n- two\n\n## Next\n\nMore text.");
    const out = extractText(t);
    expect(out).toContain("Title");
    expect(out).toContain("First paragraph.");
    expect(out).toContain("one");
    expect(out).toContain("More text.");
  });

  it("builds a structured document from generated sections", () => {
    const t = sectionsToTiptap("My Doc", [
      { title: "Intro", level: 2, text: "Hello world." },
      { title: "Body", level: 3, text: "- a\n- b" },
    ]);
    const heads = headingsOf(t).map((h) => h.text);
    expect(heads).toEqual(["My Doc", "Intro", "Body"]);
    expect(extractText(t)).toContain("Hello world.");
  });
});
