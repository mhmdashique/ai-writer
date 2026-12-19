import { describe, expect, it } from "vitest";
import { buildWritingPrompt, isReportRequest } from "@/server/ai/prompts";
import { landing } from "@/content/landing";
import { OPERATIONS } from "@/lib/ai-operations";

describe("AI prompt construction", () => {
  it("includes the tone when changing tone", () => {
    const { prompt } = buildWritingPrompt("tone", "Hello there.", { tone: "formal" });
    expect(prompt).toContain("formal");
    expect(prompt).toContain("Hello there.");
  });

  it("includes the target language when translating", () => {
    const { prompt } = buildWritingPrompt("translate", "Hello.", { targetLanguage: "Spanish" });
    expect(prompt).toContain("Spanish");
  });

  it("includes custom instructions", () => {
    const { prompt } = buildWritingPrompt("custom", "Draft text.", { customInstruction: "Make it rhyme" });
    expect(prompt).toContain("Make it rhyme");
  });

  it("system prompt forbids explanations and invented facts", () => {
    const { system } = buildWritingPrompt("expand", "x");
    expect(system).toContain("ONLY the edited text");
  });

  it("detects report-style assistant requests", () => {
    expect(isReportRequest("Check the document for inconsistencies")).toBe(true);
    expect(isReportRequest("Make this paragraph more professional")).toBe(false);
  });

  it("exposes every writing operation from the brief", () => {
    const ids = OPERATIONS.map((o) => o.id);
    for (const id of ["grammar", "rewrite", "expand", "condense", "summarize", "tone", "emoji-add", "emoji-remove", "translate", "vocabulary", "readability", "consistency", "repetition", "notes-to-polished", "custom"]) {
      expect(ids).toContain(id);
    }
  });
});

describe("landing content integrity", () => {
  it("has exactly seven services with ids, intros and bullets", () => {
    expect(landing.services).toHaveLength(7);
    const ids = landing.services.map((s) => s.id);
    expect(new Set(ids).size).toBe(7);
    for (const s of landing.services) {
      expect(s.bullets.length).toBeGreaterThanOrEqual(4);
      expect(s.intro.length).toBeGreaterThan(20);
    }
  });

  it("hero copy matches the brief", () => {
    expect(landing.hero.headline).toBe("Write, research and create professional documents in one workspace.");
    expect(landing.hero.label).toBe("AI-powered writing workspace");
    expect(landing.hero.primaryCta).toBe("Open Workspace");
  });

  it("contains no forbidden landing strings", () => {
    const all = JSON.stringify(landing);
    expect(all).not.toContain("Open file");
    expect(all).not.toContain("New document");
    expect(all).not.toContain("My Editor");
    expect(all).not.toContain("Alpha");
    expect(all).not.toContain("Lorem ipsum");
  });

  it("documents how-it-works, types, formats and trust", () => {
    expect(landing.howItWorks.steps).toHaveLength(4);
    expect(landing.documentTypes.types).toContain("Custom types");
    expect(landing.documentTypes.types).toContain("Technical documentation");
    expect(landing.formats.export.join(" ")).toContain("DOCX");
    expect(landing.trust.points).toHaveLength(4);
    expect(landing.finalCta.headline).toBe("Start writing");
  });
});
