export type WritingOperation =
  | "grammar" | "rewrite" | "expand" | "condense" | "summarize"
  | "tone" | "emoji-add" | "emoji-remove" | "translate" | "vocabulary"
  | "readability" | "consistency" | "repetition" | "notes-to-polished" | "custom";

export interface OperationDef {
  id: WritingOperation;
  label: string;
  description: string;
  needsLanguage?: boolean;
  needsTone?: boolean;
}

export const OPERATIONS: OperationDef[] = [
  { id: "grammar", label: "Grammar Fix", description: "Fix grammar, spelling and punctuation" },
  { id: "rewrite", label: "Rewrite & Improve", description: "Rewrite professionally, preserving meaning" },
  { id: "expand", label: "Expand Text", description: "Add detail and depth" },
  { id: "condense", label: "Condense", description: "Shorten without losing key points" },
  { id: "summarize", label: "Summarize", description: "Summarize the selection" },
  { id: "tone", label: "Change Tone", description: "Restyle to a chosen tone", needsTone: true },
  { id: "emoji-add", label: "Add Emojis", description: "Insert natural emojis" },
  { id: "emoji-remove", label: "Remove Emojis", description: "Remove all emojis" },
  { id: "translate", label: "Translate", description: "Translate and localize", needsLanguage: true },
  { id: "vocabulary", label: "Enhance Vocabulary", description: "Richer word choices" },
  { id: "readability", label: "Improve Readability", description: "Clearer, easier to read" },
  { id: "consistency", label: "Check Consistency", description: "Terminology and voice consistency" },
  { id: "repetition", label: "Remove Repetition", description: "Cut repeated expressions" },
  { id: "notes-to-polished", label: "Notes → Polished", description: "Turn rough notes into polished writing" },
  { id: "custom", label: "Custom Instruction", description: "Describe the edit you want" },
];

export const TONES = ["formal", "casual", "academic", "technical", "persuasive", "professional", "friendly"] as const;
export type Tone = (typeof TONES)[number];

export const LANGUAGES = [
  "English", "Spanish", "French", "German", "Italian", "Portuguese",
  "Arabic", "Hindi", "Urdu", "Bengali", "Chinese (Simplified)", "Japanese",
  "Korean", "Russian", "Dutch", "Turkish",
] as const;
export type TargetLanguage = (typeof LANGUAGES)[number];

export const DOCUMENT_TYPES = [
  "Letter", "Professional correspondence", "Resume", "Cover letter",
  "Article", "Essay", "Blog post", "Research paper", "Report",
  "Business proposal", "Project description", "Technical documentation",
  "Guide", "Manual", "Tutorial", "Story", "Script", "Manuscript",
  "Custom document",
] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];
