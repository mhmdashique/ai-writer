"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, FileText } from "lucide-react";
import { DOCUMENT_TYPES } from "@/lib/ai-operations";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/fields";
import { cn } from "@/lib/utils";

const TYPE_DESCRIPTIONS: Record<string, string> = {
  "Letter": "Personal or formal letters with a clear purpose.",
  "Professional correspondence": "Business emails, memos, and workplace messages.",
  "Resume": "A concise, structured summary of experience and skills.",
  "Cover letter": "A tailored introduction for a job application.",
  "Article": "Informative or opinion writing for a broad audience.",
  "Essay": "Structured argument or exploration of a topic.",
  "Blog post": "Engaging web content with a clear voice.",
  "Research paper": "Evidence-based writing with sources and structure.",
  "Report": "Findings, analysis, and recommendations.",
  "Business proposal": "A persuasive plan with scope, value, and next steps.",
  "Project description": "Goals, scope, and details for a project.",
  "Technical documentation": "Clear instructions or reference for technical work.",
  "Guide": "Step-by-step help for completing a task.",
  "Manual": "Detailed reference for using a product or process.",
  "Tutorial": "Learning-focused walkthrough with examples.",
  "Story": "Narrative writing with characters and plot.",
  "Script": "Dialogue and scene directions for performance.",
  "Manuscript": "Long-form writing ready for revision.",
  "Custom document": "Define your own document type.",
};

export default function NewDocumentPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<string>("Report");
  const [customType, setCustomType] = useState("");

  const effectiveType = selected === "Custom document" ? (customType.trim() || "Custom document") : selected;

  function continueNext() {
    const type = effectiveType;
    router.push(`/app/documents/new/services?type=${encodeURIComponent(type)}`);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/app" className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to documents
      </Link>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-600 dark:text-zinc-400">Step 1 of 3</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Choose a document type</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Pick the kind of document you want to create. Next, you’ll choose the AI service to help you build it.
          </p>
        </div>
        <Button onClick={continueNext} className="sm:shrink-0">
          Continue <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {DOCUMENT_TYPES.map((type) => {
          const active = selected === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() => setSelected(type)}
              className={cn(
                "group relative rounded-2xl border p-4 text-left transition-all",
                active
                  ? "border-zinc-300 bg-zinc-50/70 shadow-sm ring-1 ring-zinc-200 dark:border-zinc-800 dark:bg-zinc-950/30 dark:ring-zinc-900"
                  : "border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/70",
              )}
              aria-pressed={active}
            >
              <div className="flex items-start justify-between gap-3">
                <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", active ? "bg-zinc-950 dark:bg-white dark:text-zinc-950 text-white" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300")}>
                  <FileText className="h-5 w-5" aria-hidden />
                </div>
                <span className={cn("flex h-6 w-6 items-center justify-center rounded-full border", active ? "border-zinc-600 bg-zinc-950 dark:bg-white dark:text-zinc-950 text-white" : "border-zinc-300 text-transparent dark:border-zinc-700")}>
                  <Check className="h-3.5 w-3.5" aria-hidden />
                </span>
              </div>
              <p className="mt-4 font-semibold text-zinc-900 dark:text-zinc-100">{type}</p>
              <p className="mt-1 text-sm leading-5 text-zinc-500 dark:text-zinc-400">{TYPE_DESCRIPTIONS[type]}</p>
            </button>
          );
        })}
      </div>

      {selected === "Custom document" && (
        <div className="mt-6 max-w-xl rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <Label htmlFor="custom-type">Custom document type</Label>
          <Input
            id="custom-type"
            value={customType}
            onChange={(e) => setCustomType(e.target.value)}
            className="mt-1.5"
            placeholder="e.g. Investor pitch memo"
          />
          <p className="mt-2 text-xs text-zinc-500">This name will be used for the new document.</p>
        </div>
      )}

      <div className="mt-8 flex items-center justify-between rounded-2xl border border-zinc-200 bg-zinc-50/80 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900/60">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Selected: <span className="font-medium text-zinc-900 dark:text-zinc-100">{effectiveType}</span>
        </p>
        <Button onClick={continueNext}>
          Continue <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
      </div>
    </div>
  );
}
