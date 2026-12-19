import type { WritingOperation } from "@/lib/ai-operations";

export interface WritingOptions {
  tone?: string;
  targetLanguage?: string;
  customInstruction?: string;
  context?: string; // surrounding document context (headings / neighbouring text)
}

const BASE =
  "You are a professional writing assistant. Return ONLY the edited text — no explanations, no preambles, no markdown fences unless the input uses them. Preserve the intended meaning, names, numbers and formatting unless the task requires changing them.";

const OP_INSTRUCTIONS: Record<WritingOperation, string> = {
  grammar: "Correct grammar, spelling and punctuation. Make minimal changes needed for correctness; keep the author's voice.",
  rewrite: "Rewrite professionally: improve clarity, flow and sentence structure while preserving the exact meaning and all facts.",
  expand: "Expand the text with relevant detail, examples and smoother transitions. Do not invent facts, names, dates or statistics.",
  condense: "Condense the text: remove redundancy and tighten sentences while keeping every key point.",
  summarize: "Summarize the text faithfully and concisely. Keep the main points in logical order.",
  tone: "Rewrite in the requested tone and style, preserving meaning and facts.",
  "emoji-add": "Insert a small number of natural, well-placed emojis that suit the tone. Do not overdo it; never add emojis inside names, numbers or formal headings unless appropriate.",
  "emoji-remove": "Remove all emojis from the text, repairing spacing and punctuation so it reads cleanly.",
  translate: "Translate and culturally localize the text into the requested language. Keep formatting, names and numbers intact.",
  vocabulary: "Enhance vocabulary and word choice: replace weak or repeated words with precise, richer alternatives. Keep meaning unchanged.",
  readability: "Improve readability: simpler sentences, clear paragraph structure, plain language — without dumbing down technical accuracy.",
  consistency: "Check and fix consistency of terminology, spelling conventions (US/UK), tense and voice throughout the provided text. Where variants conflict, standardize on the most frequent form.",
  repetition: "Remove repetitive expressions and redundant phrases; vary sentence openings while preserving meaning.",
  "notes-to-polished": "Convert rough notes into polished, well-structured writing: complete sentences, logical flow, correct grammar. Do not invent facts that are not in the notes.",
  custom: "Follow the user's custom instruction exactly.",
};

export function buildWritingPrompt(op: WritingOperation, text: string, opts: WritingOptions = {}): { system: string; prompt: string } {
  const parts: string[] = [OP_INSTRUCTIONS[op] ?? OP_INSTRUCTIONS.custom];
  if (op === "tone" && opts.tone) parts.push(`Target tone/style: ${opts.tone}.`);
  if (op === "translate" && opts.targetLanguage) parts.push(`Target language: ${opts.targetLanguage}.`);
  if (opts.customInstruction?.trim()) parts.push(`Additional user instruction: ${opts.customInstruction.trim()}`);
  if (opts.context?.trim()) {
    parts.push(`Document context (for consistency only — do NOT rewrite this part):\n${opts.context.trim().slice(0, 4000)}`);
  }
  return {
    system: BASE,
    prompt: `${parts.join("\n")}\n\n--- TEXT TO EDIT ---\n${text}`,
  };
}

export function assistantSystem(hasSelection: boolean): string {
  return [
    "You are a document-aware writing assistant inside a professional editor.",
    hasSelection
      ? "The user selected text (provided separately). Apply their request ONLY to that selection and return ONLY the replacement text, with no explanations."
      : "The user gave a document-wide request. If they ask for a check, analysis or report (e.g. inconsistencies), reply with a clear report and do not rewrite the document. If they ask for new content (e.g. a conclusion), return ONLY that new content, based on the existing document.",
    "Never invent facts, names, dates or statistics that are not in the document.",
    "Preserve formatting (headings, lists) unless asked to change it.",
  ].join("\n");
}

export const ASSISTANT_REPORT_EXAMPLES = [
  "Check the document for inconsistencies",
];

export function isReportRequest(instruction: string): boolean {
  return /\b(check|inconsistenc|report|analyse|analyze|review|find problems|list .* issue)/i.test(instruction);
}
