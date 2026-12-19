// Server-only AI actions via the Vercel AI SDK. All outputs are real model calls.
import { generateObject, generateText, streamText } from "ai";
import { z } from "zod";
import { getLanguageModel } from "./config";
import { assistantSystem, buildWritingPrompt, type WritingOptions } from "./prompts";
import type { WritingOperation } from "@/lib/ai-operations";
import { chunkText } from "@/lib/chunk";

export async function runWritingAction(op: WritingOperation, text: string, opts: WritingOptions = {}): Promise<string> {
  if (!text.trim()) throw new Error("No text provided. Select or enter some text first.");
  const { system, prompt } = buildWritingPrompt(op, text, opts);
  const { text: out } = await generateText({ model: getLanguageModel(), system, prompt, temperature: 0.4 });
  return out.trim();
}

export function streamWritingAction(op: WritingOperation, text: string, opts: WritingOptions = {}) {
  const { system, prompt } = buildWritingPrompt(op, text, opts);
  return streamText({ model: getLanguageModel(), system, prompt, temperature: 0.4 });
}

/** Natural-language assistant. `selection` present → returns replacement text; otherwise report/new content. */
export async function runAssistant(instruction: string, docText: string, selection?: string): Promise<string> {
  const hasSelection = Boolean(selection?.trim());
  const system = assistantSystem(hasSelection);
  const parts: string[] = [`User request: ${instruction.trim()}`];
  if (hasSelection) {
    parts.push(`--- SELECTED TEXT ---\n${selection!.slice(0, 12000)}`);
    parts.push(`--- DOCUMENT CONTEXT ---\n${docText.slice(0, 12000)}`);
  } else {
    parts.push(`--- DOCUMENT ---\n${docText.slice(0, 30000)}`);
  }
  const { text } = await generateText({ model: getLanguageModel(), system, prompt: parts.join("\n\n"), temperature: 0.4 });
  return text.trim();
}

// ── Document generation ──────────────────────────────────────────────────────

export const outlineSectionSchema = z.object({
  title: z.string(),
  level: z.number().int().min(2).max(4).default(2),
  summary: z.string().describe("One or two sentences on what this section covers"),
  keyPoints: z.array(z.string()).default([]),
});
export const outlineSchema = z.object({
  title: z.string(),
  sections: z.array(outlineSectionSchema).min(1).max(24),
});
export type Outline = z.infer<typeof outlineSchema>;
export type OutlineSection = z.infer<typeof outlineSectionSchema>;

export interface OutlineInput {
  prompt: string;
  docType: string;
  audience?: string;
  tone?: string;
  length?: string;
  customInstruction?: string;
  sources?: { title: string; url: string; snippet?: string | null }[];
}

export async function generateOutline(input: OutlineInput): Promise<Outline> {
  const { object } = await generateObject({
    model: getLanguageModel(),
    schema: outlineSchema,
    system: [
      "You plan professional documents. Produce a logical outline with clear headings in reading order.",
      "Level 2 = main sections, level 3 = subsections, level 4 = sub-subsections.",
      "Write each summary as guidance for the section writer. Do not write the full content.",
      input.sources?.length
        ? "Research sources are provided below — base the outline on them and do not invent sources."
        : "",
    ].filter(Boolean).join("\n"),
    prompt: [
      `Document type: ${input.docType}`,
      `Request: ${input.prompt}`,
      input.audience ? `Audience: ${input.audience}` : "",
      input.tone ? `Tone: ${input.tone}` : "",
      input.length ? `Requested length: ${input.length}` : "",
      input.customInstruction ? `Custom instruction: ${input.customInstruction}` : "",
      input.sources?.length
        ? `Sources:\n${input.sources.map((s, i) => `[${i + 1}] ${s.title} — ${s.url}\n${s.snippet ?? ""}`).join("\n")}`
        : "",
    ].filter(Boolean).join("\n"),
    temperature: 0.5,
  });
  return object;
}

export async function generateSectionText(args: {
  docTitle: string;
  docType: string;
  sectionTitle: string;
  sectionSummary?: string;
  keyPoints?: string[];
  prompt: string;
  audience?: string;
  tone?: string;
  previousHeadings?: string[];
  sources?: { title: string; url: string; snippet?: string | null }[];
}): Promise<string> {
  const { text } = await generateText({
    model: getLanguageModel(),
    system: [
      "You write one section of a professional document. Return ONLY the section body text (no section heading).",
      "Use paragraphs and, where helpful, Markdown lists or tables. Be specific and coherent; never invent facts, statistics or citations.",
      "If research sources are provided, ground factual claims in them and cite inline like [1], [2] matching the source numbers.",
    ].join("\n"),
    prompt: [
      `Document: ${args.docTitle} (${args.docType})`,
      `Original request: ${args.prompt}`,
      args.audience ? `Audience: ${args.audience}` : "",
      args.tone ? `Tone: ${args.tone}` : "",
      args.previousHeadings?.length ? `Sections so far in order: ${args.previousHeadings.join("; ")}` : "",
      `Write the section: ${args.sectionTitle}`,
      args.sectionSummary ? `Section purpose: ${args.sectionSummary}` : "",
      args.keyPoints?.length ? `Must cover: ${args.keyPoints.join("; ")}` : "",
      args.sources?.length
        ? `Sources:\n${args.sources.map((s, i) => `[${i + 1}] ${s.title} — ${s.url}\n${s.snippet ?? ""}`).join("\n")}`
        : "",
    ].filter(Boolean).join("\n"),
    temperature: 0.6,
  });
  return text.trim();
}

export async function refineDocument(docText: string, instruction: string): Promise<string> {
  const { text } = await generateText({
    model: getLanguageModel(),
    system: "You refine a whole document per the user's instruction. Return the FULL revised document text with Markdown headings preserved. Change nothing the instruction does not cover.",
    prompt: `Instruction: ${instruction}\n\n--- DOCUMENT ---\n${docText.slice(0, 60000)}`,
    temperature: 0.4,
  });
  return text.trim();
}

/** Summarize long text in chunks so nothing is silently dropped. */
export async function summarizeLongText(text: string, instruction = "Summarize faithfully, preserving key points, names and numbers."): Promise<string> {
  const chunks = chunkText(text, { maxChars: 9000, overlap: 300 });
  if (chunks.length <= 1) {
    const { text: out } = await generateText({
      model: getLanguageModel(),
      system: "You summarize documents faithfully. Return only the summary.",
      prompt: `${instruction}\n\n--- TEXT ---\n${text}`,
      temperature: 0.3,
    });
    return out.trim();
  }
  const partials: string[] = [];
  for (const c of chunks) {
    const { text: out } = await generateText({
      model: getLanguageModel(),
      system: "You summarize one part of a long document. Return only the summary of this part. Preserve names, numbers and headings mentioned.",
      prompt: `${instruction}\n\n--- PART ---\n${c}`,
      temperature: 0.3,
    });
    partials.push(out.trim());
  }
  const { text: out } = await generateText({
    model: getLanguageModel(),
    system: "You merge part-summaries into one coherent final summary without losing key points. Return only the final summary.",
    prompt: `${instruction}\n\n--- PART SUMMARIES ---\n${partials.join("\n\n")}`,
    temperature: 0.3,
  });
  return out.trim();
}

export const claimsSchema = z.object({
  claims: z.array(z.object({
    text: z.string(),
    sourceIndexes: z.array(z.number().int()).describe("1-based indexes of supporting sources, empty if none"),
    verified: z.boolean(),
  })),
});

/** Check which claims in a draft are supported by the retrieved sources. */
export async function verifyClaims(
  draft: string,
  sources: { title: string; url: string; snippet?: string | null }[],
): Promise<z.infer<typeof claimsSchema>> {
  const { object } = await generateObject({
    model: getLanguageModel(),
    schema: claimsSchema,
    system: "You check factual claims in a draft against provided sources only. A claim is verified ONLY if a source snippet clearly supports it. When in doubt, mark unverified. Never treat your own knowledge as a source.",
    prompt: `Sources:\n${sources.map((s, i) => `[${i + 1}] ${s.title} — ${s.url}\n${s.snippet ?? ""}`).join("\n")}\n\n--- DRAFT ---\n${draft.slice(0, 20000)}`,
    temperature: 0.2,
  });
  return object;
}
