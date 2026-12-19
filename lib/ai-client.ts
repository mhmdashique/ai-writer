"use client";
import type { WritingOperation } from "@/lib/ai-operations";

async function errMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return data?.error ?? `Request failed (${res.status}). Please try again.`;
  } catch {
    return `Request failed (${res.status}). Please try again.`;
  }
}

export async function runActionStream(
  operation: WritingOperation,
  text: string,
  opts: { tone?: string; targetLanguage?: string; customInstruction?: string; context?: string },
  onChunk: (accumulated: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const res = await fetch("/api/ai/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ operation, text, ...opts, stream: true }),
    signal,
  });
  if (!res.ok) throw new Error(await errMessage(res));
  const reader = res.body?.getReader();
  if (!reader) throw new Error("No response body from the server.");
  const decoder = new TextDecoder();
  let acc = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    acc += decoder.decode(value, { stream: true });
    onChunk(acc);
  }
  return acc.trim();
}

export async function runAssistant(instruction: string, documentText: string, selection?: string) {
  const res = await fetch("/api/ai/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ instruction, documentText, selection }),
  });
  if (!res.ok) throw new Error(await errMessage(res));
  return (await res.json()) as { result: string; isReport: boolean };
}

export interface SourceInput { title: string; url: string; snippet?: string | null; }

export async function generateOutline(input: {
  prompt: string; docType: string; audience?: string; tone?: string; length?: string;
  customInstruction?: string; sources?: SourceInput[];
}) {
  const res = await fetch("/api/ai/generate", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "outline", ...input }),
  });
  if (!res.ok) throw new Error(await errMessage(res));
  return (await res.json()) as { outline: { title: string; sections: { title: string; level: number; summary: string; keyPoints: string[] }[] } };
}

export async function generateSection(input: {
  docTitle: string; docType: string; sectionTitle: string; sectionSummary?: string;
  keyPoints?: string[]; prompt: string; audience?: string; tone?: string;
  previousHeadings?: string[]; sources?: SourceInput[];
}) {
  const res = await fetch("/api/ai/generate", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "section", ...input }),
  });
  if (!res.ok) throw new Error(await errMessage(res));
  return (await res.json()) as { text: string };
}

export async function aiSummarize(text: string, instruction?: string) {
  const res = await fetch("/api/ai/generate", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "summarize", text, instruction }),
  });
  if (!res.ok) throw new Error(await errMessage(res));
  return (await res.json()) as { text: string };
}

export async function aiRefine(documentText: string, instruction: string) {
  const res = await fetch("/api/ai/generate", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "refine", documentText, instruction }),
  });
  if (!res.ok) throw new Error(await errMessage(res));
  return (await res.json()) as { text: string };
}

export async function aiIntroConclusion(documentText: string, part: "introduction" | "conclusion", tone?: string) {
  const res = await fetch("/api/ai/generate", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "intro-conclusion", documentText, part, tone }),
  });
  if (!res.ok) throw new Error(await errMessage(res));
  return (await res.json()) as { text: string };
}

export async function verifyClaims(draft: string, sources: SourceInput[]) {
  const res = await fetch("/api/ai/generate", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "verify-claims", draft, sources }),
  });
  if (!res.ok) throw new Error(await errMessage(res));
  return (await res.json()) as { claims: { text: string; sourceIndexes: number[]; verified: boolean }[] };
}

export async function searchWeb(query: string, maxResults = 8) {
  const res = await fetch("/api/search", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, maxResults }),
  });
  if (!res.ok) throw new Error(await errMessage(res));
  return (await res.json()) as { results: { title: string; url: string; snippet: string; publishedAt: string | null }[] };
}

export async function exportDocument(opts: {
  content: unknown; format: "docx" | "pdf" | "rtf" | "txt"; title: string; documentId?: string;
}) {
  const res = await fetch("/api/export", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...opts, saveToStorage: true }),
  });
  if (!res.ok) throw new Error(await errMessage(res));
  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const filename = disposition.match(/filename="([^"]+)"/)?.[1] ?? `document.${opts.format}`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return filename;
}
