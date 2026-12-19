"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown, ArrowLeft, ArrowUp, ExternalLink, Loader2, Plus, RefreshCw, Search, Sparkles, Trash2, Wand2, X,
} from "lucide-react";
import { TONES } from "@/lib/ai-operations";
import { generateOutline, generateSection, searchWeb, type SourceInput } from "@/lib/ai-client";
import { useRouter } from "next/navigation";
import { supabaseOrThrow, currentUserId, dbErrorMessage } from "@/lib/workspace";
import { sectionsToTiptap } from "@/lib/tiptap/blocks";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Select, Label, Alert, Badge } from "@/components/ui/fields";
import { cn } from "@/lib/utils";

interface OutlineSection { title: string; level: number; summary: string; keyPoints: string[]; }
interface TemplateRow { id: string; name: string; doc_type: string; outline: unknown; content: unknown; }

const LENGTHS = ["Short (about 300 words)", "Medium (about 800 words)", "Long (about 2,000 words)", "Very long (4,000+ words)"];

function CreateInner() {
  const router = useRouter();
  const params = useSearchParams();
  const typeParam = (params.get("type") || "Document").trim() || "Document";
  const [step, setStep] = useState<"form" | "outline" | "generating" | "done">("form");
  const [docType] = useState(typeParam);
  const [prompt, setPrompt] = useState("");
  const [audience, setAudience] = useState("");
  const [tone, setTone] = useState("professional");
  const [length, setLength] = useState(LENGTHS[1]);
  const [customInstruction, setCustomInstruction] = useState("");
  const [outlineTitle, setOutlineTitle] = useState("");
  const [outline, setOutline] = useState<OutlineSection[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [progress, setProgress] = useState("");
  const [createdId, setCreatedId] = useState<string | null>(null);

  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [templateId, setTemplateId] = useState("");

  const [researchQuery, setResearchQuery] = useState("");
  const [researchResults, setResearchResults] = useState<(SourceInput & { snippet: string })[]>([]);
  const [selectedSources, setSelectedSources] = useState<Set<string>>(new Set());
  const [researchBusy, setResearchBusy] = useState(false);

  const cancelledRef = useRef(false);
  const docIdRef = useRef<string | null>(null);
  const generatedRef = useRef<{ title: string; level: number; text: string }[]>([]);
  const [generatedCount, setGeneratedCount] = useState(0);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseOrThrow();
        const { data } = await sb.from("templates").select("id,name,doc_type,outline,content").order("created_at", { ascending: false });
        setTemplates((data ?? []) as TemplateRow[]);
      } catch { /* templates optional */ }
    })();
  }, []);

  function applyTemplate(id: string) {
    setTemplateId(id);
    const t = templates.find((x) => x.id === id);
    if (!t) return;
    const o = t.outline as { title?: string; sections?: OutlineSection[] } | null;
    if (o?.sections?.length) {
      setOutlineTitle(o.title ?? t.name);
      setOutline(o.sections.map((s) => ({ title: s.title, level: s.level ?? 2, summary: s.summary ?? "", keyPoints: s.keyPoints ?? [] })));
      setStep("outline");
      setNotice(`Template “${t.name}” loaded. Review the outline, then generate.`);
    } else if (t.content) {
      setPrompt(`Based on the template “${t.name}”. ${prompt}`);
      setNotice(`Template “${t.name}” selected — describe your document and generate its outline.`);
    }
  }

  async function doResearch() {
    setError(null);
    if (!researchQuery.trim()) { setError("Enter a research topic first."); return; }
    setResearchBusy(true);
    try {
      const { results } = await searchWeb(researchQuery.trim(), 8);
      setResearchResults(results);
      if (!results.length) setNotice("No sources returned for that query. Try different wording.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed. Please retry.");
    } finally {
      setResearchBusy(false);
    }
  }

  function toggleSource(url: string) {
    setSelectedSources((s) => {
      const next = new Set(s);
      if (next.has(url)) next.delete(url); else next.add(url);
      return next;
    });
  }

  const chosenSources: SourceInput[] = researchResults.filter((r) => selectedSources.has(r.url));

  async function doOutline() {
    setError(null);
    if (!prompt.trim()) { setError("Describe the document first — what should it say and who is it for?"); return; }
    setBusy(true);
    try {
      const { outline: o } = await generateOutline({
        prompt: prompt.trim(), docType, audience: audience.trim() || undefined,
        tone, length, customInstruction: customInstruction.trim() || undefined,
        sources: chosenSources.length ? chosenSources : undefined,
      });
      setOutlineTitle(o.title);
      setOutline(o.sections);
      setStep("outline");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Outline generation failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  function moveSection(i: number, dir: -1 | 1) {
    setOutline((list) => {
      const next = [...list];
      const j = i + dir;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function persistProgress(sections: { title: string; level: number; text: string }[], status: string) {
    if (!docIdRef.current) return;
    try {
      const sb = supabaseOrThrow();
      await sb.from("documents").update({
        content: sectionsToTiptap(outlineTitle, sections),
        status,
        updated_at: new Date().toISOString(),
      }).eq("id", docIdRef.current);
    } catch { /* progress shown in UI regardless */ }
  }

  async function generateAll(resume = false) {
    setError(null); setNotice(null);
    setStep("generating");
    cancelledRef.current = false;
    setBusy(true);
    try {
      const sb = supabaseOrThrow();
      if (!resume || !docIdRef.current) {
        const userId = await currentUserId();
        const { data, error } = await sb.from("documents").insert({
          user_id: userId,
          title: outlineTitle.trim() || "Untitled document",
          doc_type: docType,
          content: sectionsToTiptap(outlineTitle, []),
          outline: { title: outlineTitle, sections: outline },
          status: "in_progress",
        }).select("id").single();
        if (error) throw new Error(dbErrorMessage(error, "Could not create the document."));
        docIdRef.current = data.id as string;
        setCreatedId(docIdRef.current);
        generatedRef.current = [];
        setGeneratedCount(0);
        const { error: sectionsError } = await sb.from("document_sections").insert(
          outline.map((s, i) => ({
            user_id: userId, document_id: docIdRef.current, title: s.title,
            order_index: i, status: "empty",
          })),
        );
        if (sectionsError) throw new Error(dbErrorMessage(sectionsError, "Could not save the document outline sections."));
      }
      const doneTitles = new Set(generatedRef.current.map((s) => s.title));
      const remaining = outline.filter((s) => !doneTitles.has(s.title));
      for (let idx = 0; idx < remaining.length; idx++) {
        if (cancelledRef.current) {
          setProgress(`Paused after ${generatedRef.current.length} of ${outline.length} sections. Completed sections are saved — resume any time.`);
          await persistProgress(generatedRef.current, "draft");
          setBusy(false);
          return;
        }
        const s = remaining[idx];
        setProgress(`Generating section ${generatedRef.current.length + 1} of ${outline.length}: ${s.title}…`);
        const { text } = await generateSection({
          docTitle: outlineTitle, docType, sectionTitle: s.title,
          sectionSummary: s.summary, keyPoints: s.keyPoints, prompt: prompt.trim(),
          audience: audience.trim() || undefined, tone,
          previousHeadings: outline.map((x) => x.title),
          sources: chosenSources.length ? chosenSources : undefined,
        });
        generatedRef.current = [...generatedRef.current, { title: s.title, level: s.level, text }];
        setGeneratedCount(generatedRef.current.length);
        await persistProgress(generatedRef.current, "in_progress");
      }
      setCreatedId(docIdRef.current);
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed part-way. Completed sections are saved in My Documents.");
      setStep("outline");
      if (docIdRef.current) setCreatedId(docIdRef.current);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/app/documents/new/services?type=${encodeURIComponent(docType)}`} className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to services
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-600 dark:text-zinc-400">Step 3 of 3</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Create your {docType.toLowerCase()}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Describe what you need, review the outline, then generate the full document section by section.
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">Document type</p>
          <p className="mt-1 font-semibold text-zinc-900 dark:text-zinc-100">{docType}</p>
        </div>
      </div>

      {error && <Alert tone="error" className="mt-5">{error}</Alert>}
      {notice && <Alert tone="success" className="mt-5">{notice}</Alert>}

      <ol className="mt-6 flex flex-wrap gap-2 text-sm" aria-label="Progress">
        {(["Describe", "Outline", "Generate"] as const).map((label, i) => {
          const current = (step === "form" && i === 0) || (step === "outline" && i === 1) || ((step === "generating" || step === "done") && i >= 2);
          const doneStep = (step === "outline" && i === 0) || (step === "done" && i < 2);
          return (
            <li key={label} className={cn("flex items-center gap-2 rounded-full px-3 py-1.5 font-medium", current ? "bg-zinc-950 dark:bg-white dark:text-zinc-950 text-white" : doneStep ? "bg-zinc-50 text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800")}>
              <span aria-hidden>{i + 1}</span> {label}
            </li>
          );
        })}
      </ol>

      {step === "form" && (
        <div className="mt-6 space-y-4 rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          {templates.length > 0 && (
            <div>
              <Label htmlFor="template">Start from a template (optional)</Label>
              <Select id="template" value={templateId} onChange={(e) => applyTemplate(e.target.value)} className="mt-1.5">
                <option value="">No template</option>
                {templates.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.doc_type})</option>)}
              </Select>
            </div>
          )}
          <div>
            <Label htmlFor="prompt">What should this document say? *</Label>
            <Textarea id="prompt" rows={5} value={prompt} onChange={(e) => setPrompt(e.target.value)} className="mt-1.5" placeholder={`e.g. A ${docType.toLowerCase()} about…`} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="audience">Audience (optional)</Label><Input id="audience" value={audience} onChange={(e) => setAudience(e.target.value)} className="mt-1.5" placeholder="e.g. Non-technical managers" /></div>
            <div><Label htmlFor="tone">Tone</Label>
              <Select id="tone" value={tone} onChange={(e) => setTone(e.target.value)} className="mt-1.5">{TONES.map((t) => <option key={t}>{t}</option>)}</Select></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="length">Requested length</Label>
              <Select id="length" value={length} onChange={(e) => setLength(e.target.value)} className="mt-1.5">{LENGTHS.map((l) => <option key={l}>{l}</option>)}</Select></div>
            <div><Label htmlFor="custom-instruction">Custom instruction (optional)</Label>
              <Input id="custom-instruction" value={customInstruction} onChange={(e) => setCustomInstruction(e.target.value)} className="mt-1.5" placeholder="e.g. Include a risks table; avoid jargon" /></div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-800/40">
            <Label htmlFor="research-q">Research first (optional)</Label>
            <p className="mb-2 mt-1 text-xs text-zinc-500">Real web sources can ground the outline and sections. Choose which to use.</p>
            <div className="flex gap-2">
              <Input id="research-q" value={researchQuery} onChange={(e) => setResearchQuery(e.target.value)} placeholder="Research topic…" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void doResearch(); } }} />
              <Button variant="outline" onClick={() => void doResearch()} disabled={researchBusy}>
                {researchBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />} Search
              </Button>
            </div>
            {researchResults.length > 0 && (
              <ul className="mt-3 space-y-2">
                {researchResults.map((r) => (
                  <li key={r.url} className="flex items-start gap-2 rounded-xl bg-white p-3 text-sm dark:bg-zinc-900">
                    <input type="checkbox" className="mt-1" checked={selectedSources.has(r.url)} onChange={() => toggleSource(r.url)} aria-label={`Use source ${r.title}`} />
                    <span className="min-w-0">
                      <a href={r.url} target="_blank" rel="noreferrer" className="font-medium text-zinc-700 hover:underline dark:text-zinc-300">{r.title}</a>
                      <span className="block truncate text-xs text-zinc-500">{r.snippet}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {chosenSources.length > 0 && <p className="mt-2 text-xs text-zinc-500">{chosenSources.length} source(s) selected — they will be cited as [1], [2]… in the text.</p>}
          </div>

          <Button onClick={() => void doOutline()} disabled={busy || !prompt.trim()} className="w-full sm:w-auto">
            {busy ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Planning outline…</> : <><Wand2 className="h-4 w-4" aria-hidden /> Generate outline</>}
          </Button>
        </div>
      )}

      {step === "outline" && (
        <div className="mt-6 space-y-4">
          <div className="rounded-3xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <Label htmlFor="outline-title">Document title</Label>
            <Input id="outline-title" value={outlineTitle} onChange={(e) => setOutlineTitle(e.target.value)} className="mt-1.5" />
            <p className="mt-2 text-sm text-zinc-500">Type: <Badge>{docType}</Badge> · {outline.length} sections. Rearrange, edit or add sections before generating.</p>
          </div>
          <ul className="space-y-3">
            {outline.map((s, i) => (
              <li key={i} className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex gap-1">
                    <button type="button" onClick={() => moveSection(i, -1)} disabled={i === 0} className="rounded-lg p-1.5 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800" aria-label={`Move ${s.title} up`}><ArrowUp className="h-4 w-4" /></button>
                    <button type="button" onClick={() => moveSection(i, 1)} disabled={i === outline.length - 1} className="rounded-lg p-1.5 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800" aria-label={`Move ${s.title} down`}><ArrowDown className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setOutline((l) => l.filter((_, x) => x !== i))} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-950" aria-label={`Remove ${s.title}`}><Trash2 className="h-4 w-4" /></button>
                  </span>
                  <Input value={s.title} onChange={(e) => setOutline((l) => l.map((x, xi) => xi === i ? { ...x, title: e.target.value } : x))} className="min-w-52 flex-1" aria-label="Section title" />
                  <Select value={s.level} onChange={(e) => setOutline((l) => l.map((x, xi) => xi === i ? { ...x, level: Number(e.target.value) } : x))} className="w-40" aria-label="Heading level">
                    <option value={2}>Heading 2 — section</option>
                    <option value={3}>Heading 3 — subsection</option>
                    <option value={4}>Heading 4 — sub-subsection</option>
                  </Select>
                </div>
                <Textarea rows={2} value={s.summary} onChange={(e) => setOutline((l) => l.map((x, xi) => xi === i ? { ...x, summary: e.target.value } : x))} className="mt-2" placeholder="What this section covers…" aria-label="Section summary" />
                <Input value={s.keyPoints.join(", ")} onChange={(e) => setOutline((l) => l.map((x, xi) => xi === i ? { ...x, keyPoints: e.target.value.split(",").map((k) => k.trim()).filter(Boolean) } : x))} className="mt-2" placeholder="Key points, comma separated" aria-label="Key points" />
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setOutline((l) => [...l, { title: "New section", level: 2, summary: "", keyPoints: [] }])}><Plus className="h-4 w-4" aria-hidden /> Add section</Button>
            <Button variant="outline" onClick={() => void doOutline()} disabled={busy}><RefreshCw className="h-4 w-4" aria-hidden /> Regenerate outline</Button>
            <Button variant="ghost" onClick={() => setStep("form")}><X className="h-4 w-4" aria-hidden /> Back to description</Button>
          </div>
          <Button onClick={() => void generateAll(false)} disabled={busy || !outline.length} className="w-full sm:w-auto">
            <Sparkles className="h-4 w-4" aria-hidden /> Generate document ({outline.length} sections)
          </Button>
          {createdId && (
            <Alert tone="info" className="mt-2">
              A draft with the completed sections so far is saved.{" "}
              <Link className="underline" href={`/app/documents/${createdId}`}>Open it in the editor</Link>{" "}
              or resume generation below.
            </Alert>
          )}
        </div>
      )}

      {step === "generating" && (
        <div className="mt-6 rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900" role="status">
          <p className="flex items-center gap-2 font-medium"><Loader2 className="h-5 w-5 animate-spin text-zinc-600" aria-hidden /> {progress || "Preparing…"}</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <div className="h-full bg-zinc-950 dark:bg-white dark:text-zinc-950 transition-all" style={{ width: `${outline.length ? Math.round((generatedCount / outline.length) * 100) : 0}%` }} />
          </div>
          <p className="mt-2 text-sm text-zinc-500">{generatedCount} of {outline.length} sections generated and saved.</p>
          <div className="mt-4 flex gap-2">
            <Button variant="outline" onClick={() => { cancelledRef.current = true; }}>Pause generation</Button>
            {createdId ? (
              <Link href={`/app/documents/${createdId}`} className="inline-flex h-10 items-center rounded-full border border-zinc-300 px-5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">
                Open draft in editor
              </Link>
            ) : null}
          </div>
          {!busy && (
            <Button className="mt-3" onClick={() => void generateAll(true)}>Resume remaining sections</Button>
          )}
        </div>
      )}

      {step === "done" && createdId && (
        <div className="mt-6 rounded-3xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-900 dark:bg-zinc-950/40">
          <h2 className="text-lg font-semibold">Your document is ready</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">All {outline.length} sections were generated and saved. Open it to edit, refine sections, or export.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/app/documents/${createdId}`} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-zinc-950 dark:bg-white dark:text-zinc-950 px-5 text-sm font-medium text-white hover:bg-zinc-800 dark:hover:bg-zinc-200">
              Open in editor <ExternalLink className="h-4 w-4" aria-hidden />
            </Link>
            <Button variant="outline" onClick={() => router.push("/app/documents/new")}>Create another</Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CreateDocumentPage() {
  return (
    <Suspense fallback={<p className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading…</p>}>
      <CreateInner />
    </Suspense>
  );
}
