"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { diffWords } from "diff";
import { Check, Loader2, RefreshCw, RotateCcw, Save, Sparkles, Trash2, X } from "lucide-react";
import { OPERATIONS, TONES, LANGUAGES, type WritingOperation } from "@/lib/ai-operations";
import { runActionStream } from "@/lib/ai-client";
import { createDocument } from "@/lib/workspace";
import { plainTextToTiptap, countWordsIn } from "@/lib/tiptap/text-utils";
import { Button } from "@/components/ui/button";
import { Textarea, Select, Label } from "@/components/ui/fields";
import { Card, ErrorState, PageHeader } from "@/components/shared/WorkspacePrimitives";
import { cn } from "@/lib/utils";

function countSentences(s: string): number {
  const trimmed = s.trim();
  if (!trimmed) return 0;
  return trimmed.split(/[.!?]+/).filter((part) => part.trim().length > 0).length || 1;
}

export function WritingConsole() {
  const router = useRouter();
  const params = useSearchParams();
  const initialOp = (params.get("op") as WritingOperation | null) ?? "grammar";
  const [text, setText] = useState("");
  const [sel, setSel] = useState<[number, number]>([0, 0]);
  const [operation, setOperation] = useState<WritingOperation>(
    OPERATIONS.some((o) => o.id === initialOp) ? initialOp : "grammar",
  );
  const [tone, setTone] = useState("formal");
  const [language, setLanguage] = useState("Spanish");
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<{
    from: number;
    to: number;
    original: string;
    revised: string;
    streaming: boolean;
  } | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const qOp = params.get("op") as WritingOperation | null;
    if (qOp && OPERATIONS.some((o) => o.id === qOp) && qOp !== operation) {
      setOperation(qOp);
    }
  }, [params, operation]);

  const selectedText = text.slice(sel[0], sel[1]);
  const hasSelection = sel[1] > sel[0];
  const selectedSentences = hasSelection ? countSentences(selectedText) : 0;

  function selectOperation(op: WritingOperation) {
    setOperation(op);
    const next = new URLSearchParams(params.toString());
    next.set("op", op);
    window.history.replaceState(null, "", `/app/writing?${next.toString()}`);
  }

  function trackSelection() {
    const el = textareaRef.current;
    if (el) setSel([el.selectionStart, el.selectionEnd]);
  }

  async function run(op: WritingOperation) {
    setError(null);
    const from = hasSelection ? sel[0] : 0;
    const to = hasSelection ? sel[1] : text.length;
    const target = text.slice(from, to);
    if (!target.trim()) {
      setError("Enter some text first, or select the part you want to change.");
      return;
    }
    setProposal({ from, to, original: target, revised: "", streaming: true });
    setBusy(true);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const result = await runActionStream(
        op,
        target,
        {
          tone: op === "tone" ? tone : undefined,
          targetLanguage: op === "translate" ? language : undefined,
          customInstruction: instruction.trim() || undefined,
        },
        (acc) => setProposal((p) => (p ? { ...p, revised: acc } : p)),
        ctrl.signal,
      );
      setProposal((p) => (p ? { ...p, revised: result, streaming: false } : p));
    } catch (e) {
      setProposal(null);
      setError(e instanceof Error ? e.message : "AI request failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  function accept() {
    if (!proposal) return;
    setHistory((h) => [...h, text]);
    setText((t) => t.slice(0, proposal.from) + proposal.revised + t.slice(proposal.to));
    setSel([proposal.from, proposal.from + proposal.revised.length]);
    setProposal(null);
  }

  function undoLast() {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setText(prev);
  }

  async function saveAsDocument() {
    setError(null);
    if (!text.trim()) {
      setError("There is no text to save yet.");
      return;
    }
    setSaving(true);
    try {
      const id = await createDocument({
        title: text.trim().split("\n")[0].slice(0, 80) || "Untitled writing",
        docType: "Document",
        content: plainTextToTiptap(text),
      });
      router.push(`/app/documents/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the document.");
      setSaving(false);
    }
  }

  const needsLanguage = OPERATIONS.find((o) => o.id === operation)?.needsLanguage;
  const needsTone = OPERATIONS.find((o) => o.id === operation)?.needsTone;
  const diffParts = proposal ? diffWords(proposal.original, proposal.revised || "") : [];
  const changeCount = diffParts.filter((d) => d.added || d.removed).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Writing Tools"
        subtitle="Paste or type text, select a sentence, paragraph or section, then apply an action. Review the proposal before accepting."
      />

      {error && <ErrorState message={error} onRetry={() => void run(operation)} />}

      <div className="grid gap-6 lg:grid-cols-[1fr_370px] lg:items-start">
        {/* Left column */}
        <div className="space-y-5">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="writing-text" className="mb-0">
                Your text —{" "}
                <span className="font-normal text-[var(--text-muted)]">
                  {hasSelection
                    ? `${selectedSentences} sentence(s) selected`
                    : "nothing selected (actions apply to all)"}
                </span>
              </Label>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {countWordsIn(text)} words · {text.length} chars
              </span>
            </div>

            <Textarea
              id="writing-text"
              ref={textareaRef}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setSel([e.target.selectionStart, e.target.selectionEnd]);
              }}
              onSelect={trackSelection}
              onMouseUp={trackSelection}
              onKeyUp={trackSelection}
              rows={14}
              placeholder="Type or paste text here. Then select a sentence, paragraph or section and choose an action →"
              className="mt-3 min-h-[300px] text-base leading-relaxed"
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => void saveAsDocument()} disabled={saving || !text.trim()}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Save className="h-4 w-4" aria-hidden />}
                  Save as document
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setText("");
                    setProposal(null);
                    setSel([0, 0]);
                  }}
                  disabled={!text.trim()}
                >
                  <Trash2 className="h-4 w-4" aria-hidden /> Clear
                </Button>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={undoLast}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-main)] underline underline-offset-4 hover:opacity-75"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  Undo last · History ({history.length})
                </button>
              )}
            </div>
          </Card>

          {proposal && (
            <Card className="border-2 border-[var(--text-main)]" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4" aria-hidden />
                  <h2 className="text-[17px] font-semibold">Proposed change</h2>
                  {!proposal.streaming && (
                    <span className="rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]">
                      {changeCount} {changeCount === 1 ? "correction" : "corrections"}
                    </span>
                  )}
                  {proposal.streaming && (
                    <span className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Generating…
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={accept} disabled={proposal.streaming || !proposal.revised.trim()}>
                    <Check className="h-4 w-4" aria-hidden /> Accept
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setProposal(null)} disabled={proposal.streaming}>
                    <X className="h-4 w-4" aria-hidden /> Reject
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => void run(operation)}>
                    <RefreshCw className="h-4 w-4" aria-hidden /> Regenerate
                  </Button>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)]/40 p-4 text-sm leading-relaxed whitespace-pre-wrap">
                {diffParts.map((part, idx) =>
                  part.removed ? (
                    <del key={idx} className="rounded bg-[var(--removed-bg)] px-1 text-[var(--removed-fg)]">
                      {part.value}
                    </del>
                  ) : part.added ? (
                    <ins key={idx} className="rounded bg-[var(--added-bg)] px-1 text-[var(--added-fg)] no-underline">
                      {part.value}
                    </ins>
                  ) : (
                    <span key={idx}>{part.value}</span>
                  ),
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Right column (370px) */}
        <aside>
          <Card className="space-y-4">
            <h2 className="text-[17px] font-semibold">Action</h2>

            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Writing operations">
              {OPERATIONS.map((op) => {
                const selected = operation === op.id;
                return (
                  <button
                    key={op.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    title={op.description}
                    onClick={() => selectOperation(op.id)}
                    className={cn(
                      "inline-flex h-[38px] items-center rounded-full border px-3.5 text-xs font-semibold transition-colors",
                      selected
                        ? "border-[var(--primary-bg)] bg-[var(--primary-bg)] text-[var(--primary-fg)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--text-main)]",
                    )}
                  >
                    {op.label}
                  </button>
                );
              })}
            </div>

            {needsTone && (
              <div>
                <Label htmlFor="tone">Tone</Label>
                <Select id="tone" value={tone} onChange={(e) => setTone(e.target.value)}>
                  {TONES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {needsLanguage && (
              <div>
                <Label htmlFor="language">Target language</Label>
                <Select id="language" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            <div>
              <Label htmlFor="instruction">Custom instruction (optional)</Label>
              <Textarea
                id="instruction"
                rows={3}
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder="e.g. Keep it under 50 words, address the reader directly…"
              />
            </div>

            <Button className="w-full" onClick={() => void run(operation)} disabled={busy || !text.trim()}>
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Working…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden /> Apply to {hasSelection ? "selection" : "all text"}
                </>
              )}
            </Button>

            <p className="text-xs text-[var(--text-muted)]">
              Nothing selected? The action applies to all text.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
