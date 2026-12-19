"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  FileText, Loader2, Scale, RefreshCw, Merge, PenLine, UploadCloud, FileUp, Sparkles, Trash2,
} from "lucide-react";
import { OPERATIONS, LANGUAGES, type WritingOperation } from "@/lib/ai-operations";
import { EXPORT_FORMATS, type ExportFormat } from "@/lib/export-formats";
import { runActionStream, aiSummarize, exportDocument, generateSection } from "@/lib/ai-client";
import { supabaseOrThrow, currentUserId, createDocument, createDocumentFromSections, dbErrorMessage, explainImportFailure } from "@/lib/workspace";
import { plainTextToTiptap } from "@/lib/tiptap/blocks";
import { compareTexts } from "@/lib/chunk";
import { countWords, formatBytes } from "@/lib/utils";
import type { FileRow } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Select, Label, Alert, Badge } from "@/components/ui/fields";
import { cn } from "@/lib/utils";

type Tab = "upload" | "compare" | "convert" | "merge" | "write";

function FilesInner() {
  const params = useSearchParams();
  const modeParam = params.get("mode");
  const [tab, setTab] = useState<Tab>(
    modeParam === "compare" ? "compare" : modeParam === "convert" ? "convert" : modeParam === "merge" ? "merge" : "upload",
  );
  const [files, setFiles] = useState<FileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedId, setSelectedId] = useState<string>("");
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");
  const [operation, setOperation] = useState<WritingOperation>("rewrite");
  const [language, setLanguage] = useState("Spanish");
  const [instruction, setInstruction] = useState("");
  const [convertFormat, setConvertFormat] = useState<ExportFormat>("docx");
  const [mergeIds, setMergeIds] = useState<Set<string>>(new Set());
  const [aiUnify, setAiUnify] = useState(false);
  const [writePrompt, setWritePrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [resultDocId, setResultDocId] = useState<string | null>(null);

  async function load() {
    try {
      const sb = supabaseOrThrow();
      const { data, error } = await sb.from("files").select("*").order("updated_at", { ascending: false }).limit(100);
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      const rows = (data ?? []) as FileRow[];
      setFiles(rows);
      if (!selectedId && rows.length) setSelectedId(rows[0].id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load files.");
    } finally {
      setLoading(false);
    }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load only; reloads are explicit
  useEffect(() => { void Promise.resolve().then(load); }, []);

  const selected = files.find((f) => f.id === selectedId) ?? null;
  const fileA = files.find((f) => f.id === compareA) ?? null;
  const fileB = files.find((f) => f.id === compareB) ?? null;

  const analysis = useMemo(() => {
    if (!selected?.extracted_text) return null;
    const text = selected.extracted_text;
    const headings = text.split("\n").filter((l) => /^#{1,6}\s+/.test(l.trim())).map((l) => l.trim());
    const lines = text.split("\n").filter((l) => l.trim()).length;
    const words = countWords(text);
    return { words, chars: text.length, lines, headings, readingMinutes: Math.max(1, Math.ceil(words / 200)) };
  }, [selected]);

  const diff = useMemo(() => {
    if (!fileA?.extracted_text || !fileB?.extracted_text) return null;
    return compareTexts(fileA.extracted_text, fileB.extracted_text);
  }, [fileA, fileB]);

  async function handleUpload(list: FileList | File[]) {
    setError(null); setNotice(null); setWarnings([]);
    const incoming = Array.from(list);
    if (!incoming.length) return;
    setUploading(true);
    const failures: string[] = [];
    let imported = 0;
    try {
      const sb = supabaseOrThrow();
      const userId = await currentUserId();
      for (const file of incoming) {
        try {
          // 1) Parse first — this is the essential step and runs at selection time.
          const form = new FormData();
          form.append("file", file);
          const res = await fetch("/api/files/parse", { method: "POST", body: form });
          const payload = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(explainImportFailure(res.status, payload?.error as string | undefined, file.name));

          // 2) Best-effort: keep the original in Storage. A missing bucket (404,
          //    migration not applied) must NOT fail the import — warn and continue
          //    with the extracted text.
          const path = `${userId}/uploads/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
          let storagePath: string | null = path;
          const { error: upErr } = await sb.storage.from("uploads").upload(path, file, { contentType: file.type || undefined });
          if (upErr) {
            storagePath = null;
            setWarnings((w) => [...w, `${file.name}: original file could not be stored (${dbErrorMessage(upErr, "storage unavailable")}) Imported from extracted text only.`]);
          }

          // 3) Save the file record (with extracted text) either way.
          const { error: insErr } = await sb.from("files").insert({
            user_id: userId, name: file.name, storage_path: storagePath, bucket: "uploads",
            mime_type: file.type || payload.mimeType || "application/octet-stream",
            size_bytes: file.size, kind: "upload",
            extracted_text: payload.text as string,
          });
          if (insErr) throw new Error(dbErrorMessage(insErr, "Could not save the file record."));
          if (Array.isArray(payload.warnings)) setWarnings((w) => [...w, ...payload.warnings.map((x: string) => `${file.name}: ${x}`)]);
          imported++;
        } catch (perFileError) {
          failures.push(perFileError instanceof Error ? perFileError.message : `Could not import ${file.name}.`);
        }
      }
      if (imported > 0) {
        setNotice(`Imported ${imported} file(s).${failures.length ? ` ${failures.length} file(s) could not be imported — see the notes below.` : ""} Extracted text is stored for analysis; originals are preserved whenever storage is available.`);
        await load();
      } else if (failures.length > 0) {
        setError(failures[0]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function removeFile(f: FileRow) {
    if (!window.confirm(`Delete “${f.name}”? The stored original will also be removed.`)) return;
    try {
      const sb = supabaseOrThrow();
      if (f.storage_path) await sb.storage.from(f.bucket).remove([f.storage_path]);
      const { error } = await sb.from("files").delete().eq("id", f.id);
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setFiles((l) => l.filter((x) => x.id !== f.id));
      if (selectedId === f.id) setSelectedId("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the file.");
    }
  }

  async function createDocFromFile(f: FileRow) {
    if (!f.extracted_text) { setError("No extracted text for this file."); return; }
    try {
      const id = await createDocument({
        title: f.name.replace(/\.[^.]+$/, ""),
        docType: "Document",
        content: plainTextToTiptap(f.extracted_text),
      });
      const sb = supabaseOrThrow();
      await sb.from("files").update({ document_id: id }).eq("id", f.id);
      setResultDocId(id);
      setNotice("Document created from the file's text — the original upload is untouched.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create a document.");
    }
  }

  async function runAiOnFile() {
    if (!selected?.extracted_text) { setError("Choose a file with extracted text first."); return; }
    setBusy(true); setError(null); setResultDocId(null);
    try {
      let result: string;
      if (operation === "summarize") {
        result = (await aiSummarize(selected.extracted_text, instruction.trim() || undefined)).text;
      } else {
        result = await runActionStream(operation, selected.extracted_text, {
          targetLanguage: operation === "translate" ? language : undefined,
          customInstruction: instruction.trim() || undefined,
        }, () => undefined);
      }
      const id = await createDocument({
        title: `${OPERATIONS.find((o) => o.id === operation)?.label ?? "AI result"} of ${selected.name}`,
        docType: "Document",
        content: plainTextToTiptap(result),
      });
      setResultDocId(id);
      setNotice("Result saved as a new document. The original file was not changed.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "AI operation failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function doConvert() {
    if (!selected?.extracted_text) { setError("Choose a file first."); return; }
    setBusy(true); setError(null);
    try {
      const filename = await exportDocument({
        content: plainTextToTiptap(selected.extracted_text),
        format: convertFormat,
        title: selected.name.replace(/\.[^.]+$/, ""),
      });
      setNotice(`Converted to ${filename} (also saved in your exports).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Conversion failed.");
    } finally {
      setBusy(false);
    }
  }

  async function doMerge() {
    const chosen = files.filter((f) => mergeIds.has(f.id) && f.extracted_text);
    if (chosen.length < 2) { setError("Select at least two files to merge."); return; }
    setBusy(true); setError(null); setResultDocId(null);
    try {
      const merged = chosen.map((f) => `# ${f.name.replace(/\.[^.]+$/, "")}\n\n${f.extracted_text}`).join("\n\n---\n\n");
      let finalText = merged;
      if (aiUnify) {
        finalText = await runActionStream("custom", merged, {
          customInstruction: instruction.trim() || "Merge these documents into one coherent document, keeping all important content and using clear headings.",
        }, () => undefined);
      }
      const id = await createDocument({
        title: `Merged: ${chosen.map((f) => f.name).join(", ").slice(0, 80)}`,
        docType: "Document",
        content: plainTextToTiptap(finalText),
      });
      setResultDocId(id);
      setNotice("Merged document created. Originals are unchanged.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Merge failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function doWriteFromFile() {
    if (!selected?.extracted_text) { setError("Choose a reference file first."); return; }
    if (!writePrompt.trim()) { setError("Describe what to write."); return; }
    setBusy(true); setError(null); setResultDocId(null);
    try {
      const { text } = await generateSection({
        docTitle: writePrompt.trim().slice(0, 80),
        docType: "Document",
        sectionTitle: writePrompt.trim().slice(0, 120),
        prompt: `${writePrompt.trim()}\n\nReference material from ${selected.name}:\n${selected.extracted_text.slice(0, 12000)}`,
      });
      const id = await createDocumentFromSections({
        title: writePrompt.trim().slice(0, 100),
        sections: [{ title: writePrompt.trim().slice(0, 120), level: 2, text }],
      });
      setResultDocId(id);
      setNotice("New writing created from your file as reference.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }>; hint: string }[] = [
    { id: "upload", label: "Upload & Analyze", icon: UploadCloud, hint: "Add files and inspect them" },
    { id: "compare", label: "Compare", icon: Scale, hint: "See differences" },
    { id: "convert", label: "Convert", icon: RefreshCw, hint: "Export to another format" },
    { id: "merge", label: "Merge", icon: Merge, hint: "Combine files" },
    { id: "write", label: "Write from file", icon: PenLine, hint: "Use a file as reference" },
  ];

  const fileSelect = (id: string, label: string, value: string, onChange: (v: string) => void) => (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="mt-1.5">
        <option value="">Choose a file…</option>
        {files.filter((f) => f.extracted_text).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </Select>
    </div>
  );

  const activeTab = tabs.find((t) => t.id === tab)!;

  return (
    <div className="mx-auto max-w-7xl">
      <div className="relative overflow-hidden rounded-3xl border border-zinc-200 bg-gradient-to-br from-white via-white to-zinc-50/70 p-6 dark:border-zinc-800 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950/20 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-zinc-100/70 blur-2xl dark:bg-zinc-900/20" aria-hidden />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white/80 px-3 py-1 text-xs font-medium text-zinc-700 shadow-sm dark:border-zinc-900 dark:bg-zinc-900/80 dark:text-zinc-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> File workspace
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">File Tools</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
              Upload documents, extract their text, and turn them into something useful. Originals stay untouched.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:min-w-[240px]">
            <div className="rounded-2xl border border-zinc-200/80 bg-white/80 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/40">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">Files</p>
              <p className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">{files.length}</p>
            </div>
            <div className="rounded-2xl border border-zinc-200/80 bg-white/80 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/40">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">Ready</p>
              <p className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">{files.filter((f) => f.extracted_text).length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {error && <Alert tone="error">{error}</Alert>}
        {notice && <Alert tone="success">{notice}</Alert>}
        {warnings.length > 0 && (
          <Alert tone="info">
            <p className="font-medium">Import notes</p>
            <ul className="mt-1 list-disc pl-5">{warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
          </Alert>
        )}
        {resultDocId && (
          <Alert tone="success">
            Result saved as a document. <Link href={`/app/documents/${resultDocId}`} className="font-medium underline underline-offset-2">Open in editor →</Link>
          </Alert>
        )}
      </div>

      <div className="mt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-full flex-wrap gap-1 rounded-2xl border border-zinc-200 bg-zinc-100/80 p-1 dark:border-zinc-800 dark:bg-zinc-900/80 sm:w-auto" role="tablist" aria-label="File tools">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id} type="button" role="tab" aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-100 dark:ring-zinc-700"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200",
                  )}
                >
                  <Icon className={cn("h-4 w-4", active ? "text-zinc-600 dark:text-zinc-400" : "")} aria-hidden />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{activeTab.hint}</p>
        </div>
      </div>

      {tab === "upload" && (
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="space-y-6">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); void handleUpload(e.dataTransfer.files); }}
              className={cn(
                "group relative overflow-hidden rounded-3xl border border-dashed p-8 transition-colors sm:p-10",
                dragOver
                  ? "border-zinc-400 bg-zinc-50/80 dark:border-zinc-500 dark:bg-zinc-950/40"
                  : "border-zinc-300 bg-white hover:border-zinc-300 hover:bg-zinc-50/80 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-800 dark:hover:bg-zinc-900/80",
              )}
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-zinc-50/80 to-transparent dark:from-zinc-950/20" aria-hidden />
              <div className="relative mx-auto flex max-w-lg flex-col items-center text-center">
                <div className={cn("flex h-14 w-14 items-center justify-center rounded-2xl ring-1 transition-colors", dragOver ? "bg-zinc-950 dark:bg-white dark:text-zinc-950 text-white ring-zinc-500" : "bg-zinc-50 text-zinc-600 ring-zinc-100 dark:bg-zinc-950/60 dark:text-zinc-300 dark:ring-zinc-900")}>
                  {uploading ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden /> : <UploadCloud className="h-6 w-6" aria-hidden />}
                </div>
                <p className="mt-5 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  {uploading ? "Uploading and extracting text…" : "Drop files here"}
                </p>
                <p className="mt-2 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
                  PDF, DOCX, TXT, or RTF. Up to 25 MB each. Invalid files are rejected with a clear reason.
                </p>
                <input ref={fileInputRef} type="file" multiple accept=".pdf,.docx,.txt,.rtf" className="hidden" onChange={(e) => { if (e.target.files) void handleUpload(e.target.files); }} aria-label="Choose files to upload" />
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Button onClick={() => fileInputRef.current?.click()} disabled={uploading} className="min-w-[160px]">
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <FileUp className="h-4 w-4" aria-hidden />}
                    {uploading ? "Uploading…" : "Choose files"}
                  </Button>
                  <p className="text-xs text-zinc-400">or drag and drop anywhere in this area</p>
                </div>
              </div>
            </div>

          {loading ? (
            <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
              <Loader2 className="h-4 w-4 animate-spin text-zinc-600" aria-hidden /> Loading your files…
            </div>
          ) : files.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-900">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800">
                <FileText className="h-6 w-6" aria-hidden />
              </div>
              <p className="mt-4 font-medium text-zinc-900 dark:text-zinc-100">No files yet</p>
              <p className="mt-1 text-sm text-zinc-500">Upload a document above to analyze, compare, or transform it.</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
                <div>
                  <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Your files</h2>
                  <p className="text-sm text-zinc-500">Select a file to inspect or transform.</p>
                </div>
                <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{files.length} total</span>
              </div>
              <ul className="max-h-[520px] divide-y divide-zinc-100 overflow-auto dark:divide-zinc-800">
                {files.map((f) => {
                  const active = f.id === selectedId;
                  return (
                    <li key={f.id} className={cn("group flex items-center gap-3 px-4 py-3 transition-colors", active ? "bg-zinc-50/70 dark:bg-zinc-950/30" : "hover:bg-zinc-50 dark:hover:bg-zinc-800/40")}>
                      <button type="button" onClick={() => setSelectedId(f.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-pressed={active}>
                        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", active ? "bg-zinc-950 dark:bg-white dark:text-zinc-950 text-white" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400")}>
                          <FileText className="h-5 w-5" aria-hidden />
                        </div>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{f.name}</span>
                          <span className="mt-0.5 block truncate text-xs text-zinc-500">
                            {formatBytes(f.size_bytes)} · {f.extracted_text ? `${countWords(f.extracted_text).toLocaleString()} words extracted` : "No text extracted"}
                          </span>
                        </span>
                      </button>
                      <div className="flex items-center gap-2">
                        <span className={cn("hidden rounded-full px-2 py-0.5 text-[11px] font-medium sm:inline-flex", f.extracted_text ? "bg-zinc-50 text-zinc-700 dark:bg-zinc-950/40 dark:text-zinc-300" : "bg-zinc-50 text-zinc-700 dark:bg-zinc-950/40 dark:text-zinc-300")}>
                          {f.extracted_text ? "Ready" : "No text"}
                        </span>
                        <button type="button" onClick={() => void removeFile(f)} className="rounded-lg p-2 text-zinc-400 opacity-70 transition hover:bg-zinc-50 hover:text-zinc-600 group-hover:opacity-100 dark:hover:bg-zinc-950/40" aria-label={`Delete ${f.name}`}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          </div>

          <div className="space-y-4">
            {selected ? (
              <>
                <div className="rounded-3xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">Selected file</p>
                      <h2 className="mt-1 truncate text-lg font-semibold text-zinc-900 dark:text-zinc-100" title={selected.name}>{selected.name}</h2>
                    </div>
                    <Badge className="shrink-0">{selected.kind}</Badge>
                  </div>
                  {analysis ? (
                    <dl className="mt-5 grid grid-cols-2 gap-3">
                      {[
                        { label: "Words", value: analysis.words.toLocaleString() },
                        { label: "Characters", value: analysis.chars.toLocaleString() },
                        { label: "Lines", value: analysis.lines.toLocaleString() },
                        { label: "Reading time", value: `~${analysis.readingMinutes} min` },
                      ].map((stat) => (
                        <div key={stat.label} className="rounded-2xl bg-zinc-50 px-3 py-3 dark:bg-zinc-800/70">
                          <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{stat.label}</dt>
                          <dd className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">{stat.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <div className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-800 dark:border-zinc-900/60 dark:bg-zinc-950/30 dark:text-zinc-200">
                      No extractable text was found. The original file is still safely stored.
                    </div>
                  )}
                  {analysis && analysis.headings.length > 0 && (
                    <div className="mt-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Headings found</p>
                      <ul className="mt-2 space-y-1.5 text-sm text-zinc-600 dark:text-zinc-300">
                        {analysis.headings.slice(0, 8).map((h, i) => <li key={i} className="truncate">• {h.replace(/^#+\s*/, "")}</li>)}
                      </ul>
                    </div>
                  )}
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => void createDocFromFile(selected)} disabled={!selected.extracted_text}>
                      <FileText className="h-4 w-4" aria-hidden /> Open as document
                    </Button>
                  </div>
                </div>

                <div className="rounded-3xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-50 text-zinc-600 dark:bg-zinc-950/50 dark:text-zinc-300">
                      <Sparkles className="h-4 w-4" aria-hidden />
                    </div>
                    <div>
                      <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">AI transform</h2>
                      <p className="text-xs text-zinc-500">Creates a new document, never edits the original.</p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-3">
                    <div>
                      <Label htmlFor="op">Operation</Label>
                      <Select id="op" value={operation} onChange={(e) => setOperation(e.target.value as WritingOperation)} className="mt-1.5">
                        {OPERATIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                      </Select>
                    </div>
                    {operation === "translate" && (
                      <div>
                        <Label htmlFor="lang">Translate to</Label>
                        <Select id="lang" value={language} onChange={(e) => setLanguage(e.target.value)} className="mt-1.5">
                          {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
                        </Select>
                      </div>
                    )}
                    <div>
                      <Label htmlFor="ins">Instruction <span className="font-normal text-zinc-400">(optional)</span></Label>
                      <Input id="ins" value={instruction} onChange={(e) => setInstruction(e.target.value)} className="mt-1.5" placeholder="e.g. Keep it concise and professional" />
                    </div>
                    <Button className="w-full" onClick={() => void runAiOnFile()} disabled={busy || !selected.extracted_text}>
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
                      Run & save as document
                    </Button>
                    <p className="text-xs leading-5 text-zinc-400">Long files are processed in chunks so content isn’t silently dropped.</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex min-h-[220px] flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-300 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-900">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800">
                  <Sparkles className="h-6 w-6" aria-hidden />
                </div>
                <p className="mt-4 font-medium text-zinc-900 dark:text-zinc-100">Select a file</p>
                <p className="mt-1 max-w-xs text-sm text-zinc-500">Choose a file from the list to see its details and run AI actions.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "compare" && (
        <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="flex items-center gap-1.5 font-semibold"><Scale className="h-4 w-4 text-zinc-600" aria-hidden /> Compare two files</h2>
          <p className="mt-1 text-sm text-zinc-500">Line-level differences between the extracted texts of two uploads.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {fileSelect("cmp-a", "First version (A)", compareA, setCompareA)}
            {fileSelect("cmp-b", "Second version (B)", compareB, setCompareB)}
          </div>
          {diff ? (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:border-zinc-900/60 dark:bg-zinc-950/20">
                <div className="border-b border-zinc-200/80 px-4 py-3 dark:border-zinc-900/60">
                  <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-300">Added in {fileB?.name}</p>
                  <p className="text-xs text-zinc-700/80 dark:text-zinc-400/80">{diff.added.length} line{diff.added.length === 1 ? "" : "s"}</p>
                </div>
                <ul className="max-h-80 space-y-1 overflow-auto px-4 py-3 font-mono text-xs leading-5 text-zinc-900 dark:text-zinc-200">{diff.added.length ? diff.added.slice(0, 200).map((l, i) => <li key={i}><span className="select-none text-zinc-500">+ </span>{l}</li>) : <li className="font-sans text-sm text-zinc-700/80">No additions.</li>}{diff.added.length > 200 && <li className="font-sans text-zinc-500">…and {diff.added.length - 200} more</li>}</ul>
              </div>
              <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50/50 dark:border-zinc-900/60 dark:bg-zinc-950/20">
                <div className="border-b border-zinc-200/80 px-4 py-3 dark:border-zinc-900/60">
                  <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-300">Removed from {fileA?.name}</p>
                  <p className="text-xs text-zinc-700/80 dark:text-zinc-400/80">{diff.removed.length} line{diff.removed.length === 1 ? "" : "s"}</p>
                </div>
                <ul className="max-h-80 space-y-1 overflow-auto px-4 py-3 font-mono text-xs leading-5 text-zinc-900 dark:text-zinc-200">{diff.removed.length ? diff.removed.slice(0, 200).map((l, i) => <li key={i}><span className="select-none text-zinc-500">− </span>{l}</li>) : <li className="font-sans text-sm text-zinc-700/80">No removals.</li>}{diff.removed.length > 200 && <li className="font-sans text-zinc-500">…and {diff.removed.length - 200} more</li>}</ul>
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 px-6 py-10 text-center dark:border-zinc-700 dark:bg-zinc-800/30">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Pick two files to compare</p>
              <p className="mt-1 text-sm text-zinc-500">You’ll see what was added and removed between versions.</p>
            </div>
          )}
        </div>
      )}

      {tab === "convert" && (
        <div className="mt-6 max-w-xl rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="flex items-center gap-1.5 font-semibold"><RefreshCw className="h-4 w-4 text-zinc-600" aria-hidden /> Convert a file</h2>
          <p className="mt-1 text-sm text-zinc-500">Converts the extracted text/structure to a new file. DOCX output is editable.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>{fileSelect("conv-file", "Source file", selectedId, setSelectedId)}</div>
            <div>
              <Label htmlFor="conv-format">Output format</Label>
              <Select id="conv-format" value={convertFormat} onChange={(e) => setConvertFormat(e.target.value as ExportFormat)} className="mt-1.5">
                {EXPORT_FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
              </Select>
            </div>
          </div>
          <div className="mt-6 flex items-center gap-3">
            <Button onClick={() => void doConvert()} disabled={busy || !selected?.extracted_text}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <FileUp className="h-4 w-4" aria-hidden />} Convert & download
            </Button>
            <p className="text-xs text-zinc-500">The converted file is also saved in your exports.</p>
          </div>
        </div>
      )}

      {tab === "merge" && (
        <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="flex items-center gap-1.5 font-semibold"><Merge className="h-4 w-4 text-zinc-600" aria-hidden /> Merge documents</h2>
          <p className="mt-1 text-sm text-zinc-500">Pick two or more files. They are combined in list order under their own headings — originals stay untouched.</p>
          {files.filter((f) => f.extracted_text).length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 px-6 py-10 text-center dark:border-zinc-700 dark:bg-zinc-800/30">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">No mergeable files yet</p>
              <p className="mt-1 text-sm text-zinc-500">Upload at least two files with extracted text first.</p>
            </div>
          ) : (
            <>
              <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50/80 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-800/40">
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Select files to merge</p>
                  <p className="text-xs text-zinc-500">{mergeIds.size} selected</p>
                </div>
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {files.filter((f) => f.extracted_text).map((f) => {
                    const checked = mergeIds.has(f.id);
                    return (
                      <li key={f.id} className={cn("flex items-center gap-3 px-4 py-3 transition-colors", checked ? "bg-zinc-50/50 dark:bg-zinc-950/20" : "hover:bg-zinc-50 dark:hover:bg-zinc-800/30")}>
                        <input type="checkbox" id={`merge-${f.id}`} checked={checked} onChange={() => setMergeIds((s) => { const n = new Set(s); if (n.has(f.id)) n.delete(f.id); else n.add(f.id); return n; })} className="h-4 w-4 rounded border-zinc-300 text-zinc-600 focus:ring-zinc-500" />
                        <label htmlFor={`merge-${f.id}`} className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{f.name}</span>
                          <span className="block text-xs text-zinc-500">{countWords(f.extracted_text ?? "").toLocaleString()} words</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-4 dark:border-zinc-800 dark:bg-zinc-800/30">
                <label className="flex items-start gap-3 text-sm">
                  <input type="checkbox" checked={aiUnify} onChange={(e) => setAiUnify(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-600 focus:ring-zinc-500" />
                  <span>
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">Unify with AI</span>
                    <span className="block text-zinc-500">Smooth transitions and remove duplication while keeping key content.</span>
                  </span>
                </label>
                {aiUnify && (
                  <div className="mt-3 pl-7">
                    <Label htmlFor="merge-ins">Merge instruction</Label>
                    <Input id="merge-ins" value={instruction} onChange={(e) => setInstruction(e.target.value)} className="mt-1.5" placeholder="e.g. Keep all key facts, remove duplication, smooth transitions" />
                  </div>
                )}
              </div>
              <Button className="mt-4" onClick={() => void doMerge()} disabled={busy || mergeIds.size < 2}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Merge className="h-4 w-4" aria-hidden />} Merge into a new document
              </Button>
            </>
          )}
        </div>
      )}

      {tab === "write" && (
        <div className="mt-6 max-w-2xl rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="flex items-center gap-1.5 font-semibold"><PenLine className="h-4 w-4 text-zinc-600" aria-hidden /> Write using a file as reference</h2>
          <p className="mt-1 text-sm text-zinc-500">Describe the new writing; the selected file&apos;s content is used as reference material.</p>
          <div className="mt-6 space-y-4">
            {fileSelect("write-file", "Reference file", selectedId, setSelectedId)}
            <div>
              <Label htmlFor="write-prompt">What should be written?</Label>
              <Textarea id="write-prompt" rows={4} value={writePrompt} onChange={(e) => setWritePrompt(e.target.value)} className="mt-1.5" placeholder="e.g. A one-page executive summary of this report for busy managers" />
            </div>
            <Button onClick={() => void doWriteFromFile()} disabled={busy || !selected?.extracted_text || !writePrompt.trim()}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />} Generate new document
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FilesPage() {
  return (
    <Suspense fallback={<p className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading file tools…</p>}>
      <FilesInner />
    </Suspense>
  );
}
