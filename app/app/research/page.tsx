"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BookOpen, ExternalLink, Globe, ListTree, Loader2, Quote, Save, Search, ShieldAlert, ShieldCheck, Sparkles, Trash2,
} from "lucide-react";
import { searchWeb, aiSummarize, generateOutline, generateSection, verifyClaims, type SourceInput } from "@/lib/ai-client";
import { supabaseOrThrow, currentUserId, createDocumentFromSections, dbErrorMessage } from "@/lib/workspace";
import { formatCitation, type CitationStyle } from "@/lib/citations";
import type { CitationRow, ResearchNoteRow, ResearchSourceRow } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Select, Label, Alert, Badge } from "@/components/ui/fields";
import { cn } from "@/lib/utils";

type Tab = "research" | "outline" | "summarize" | "references" | "citations";

interface SearchHit extends SourceInput { snippet: string; publishedAt: string | null; }

function ResearchInner() {
  const params = useSearchParams();
  const mode = params.get("mode");
  const [tab, setTab] = useState<Tab>(
    mode === "outline" ? "outline" : mode === "summarize" ? "summarize" : mode === "references" ? "references" : mode === "citations" ? "citations" : "research",
  );
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [selectedHits, setSelectedHits] = useState<Set<string>>(new Set());

  const [sources, setSources] = useState<ResearchSourceRow[]>([]);
  const [notes, setNotes] = useState<ResearchNoteRow[]>([]);
  const [citations, setCitations] = useState<CitationRow[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [selectedSourceIds, setSelectedSourceIds] = useState<Set<string>>(new Set());
  const [outlineGoal, setOutlineGoal] = useState("");
  const [outline, setOutline] = useState<{ title: string; sections: { title: string; level: number; summary: string; keyPoints: string[] }[] } | null>(null);
  const [generatedId, setGeneratedId] = useState<string | null>(null);
  const [genProgress, setGenProgress] = useState("");

  const [citationSourceId, setCitationSourceId] = useState("");
  const [citationStyle, setCitationStyle] = useState<CitationStyle>("APA");
  const [draft, setDraft] = useState("");
  const [claims, setClaims] = useState<{ text: string; sourceIndexes: number[]; verified: boolean }[] | null>(null);

  async function loadData() {
    try {
      const sb = supabaseOrThrow();
      const [{ data: ss, error: e1 }, { data: ns, error: e2 }, { data: cs, error: e3 }] = await Promise.all([
        sb.from("research_sources").select("*").order("created_at", { ascending: false }).limit(200),
        sb.from("research_notes").select("*").order("created_at", { ascending: false }).limit(100),
        sb.from("citations").select("*").order("created_at", { ascending: false }).limit(100),
      ]);
      if (e1) throw new Error(e1.message);
      if (e2) throw new Error(e2.message);
      if (e3) throw new Error(e3.message);
      setSources((ss ?? []) as ResearchSourceRow[]);
      setNotes((ns ?? []) as ResearchNoteRow[]);
      setCitations((cs ?? []) as CitationRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your research library.");
    } finally {
      setLoadingData(false);
    }
  }
  useEffect(() => { void Promise.resolve().then(loadData); }, []);

  async function doSearch() {
    setError(null); setNotice(null);
    if (!query.trim()) { setError("Enter a topic to research."); return; }
    setBusy(true);
    try {
      const { results } = await searchWeb(query.trim(), 10);
      setHits(results);
      setSelectedHits(new Set(results.map((r) => r.url)));
      if (!results.length) setNotice("No results returned. Try different wording.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function saveHits() {
    const chosen = hits.filter((h) => selectedHits.has(h.url));
    if (!chosen.length) { setError("Select at least one source to save."); return; }
    setBusy(true);
    try {
      const sb = supabaseOrThrow();
      const userId = await currentUserId();
      const existingUrls = new Set(sources.map((s) => s.url));
      const fresh = chosen.filter((h) => !existingUrls.has(h.url));
      if (fresh.length) {
        const { error } = await sb.from("research_sources").insert(fresh.map((h) => ({
          user_id: userId, query: query.trim(), title: h.title, url: h.url,
          snippet: h.snippet, published_at: h.publishedAt,
        })));
        if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      }
      setNotice(fresh.length ? `Saved ${fresh.length} source(s) to your research library.` : "Those sources were already saved.");
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save sources.");
    } finally {
      setBusy(false);
    }
  }

  async function removeSource(s: ResearchSourceRow) {
    try {
      const sb = supabaseOrThrow();
      const { error } = await sb.from("research_sources").delete().eq("id", s.id);
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setSources((l) => l.filter((x) => x.id !== s.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the source.");
    }
  }

  function toggleSourceId(id: string) {
    setSelectedSourceIds((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  }

  const chosenSources: ResearchSourceRow[] = sources.filter((s) => selectedSourceIds.has(s.id));

  async function summarizeSources() {
    const pool = chosenSources.length ? chosenSources : sources;
    if (!pool.length) { setError("Save some sources first (Research tab), then summarize them."); return; }
    setBusy(true); setError(null);
    try {
      const text = pool.map((s, i) => `[${i + 1}] ${s.title} — ${s.url}\n${s.snippet ?? ""}`).join("\n\n");
      const { text: summary } = await aiSummarize(text, "Summarize these research sources. Keep each source's key points tied to its title/URL; do not add facts that are not in the snippets.");
      const sb = supabaseOrThrow();
      const userId = await currentUserId();
      const { error } = await sb.from("research_notes").insert({
        user_id: userId, source_id: pool.length === 1 ? pool[0].id : null,
        note: `Summary of ${pool.length} source(s) on “${query || "saved sources"}”`,
        summary,
      });
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setNotice("Summary saved to your research notes.");
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Summarization failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function makeOutline() {
    if (!outlineGoal.trim()) { setError("Describe what the document should cover."); return; }
    setBusy(true); setError(null); setGeneratedId(null);
    try {
      const srcs = (chosenSources.length ? chosenSources : sources).map((s) => ({ title: s.title, url: s.url, snippet: s.snippet ?? undefined }));
      const { outline: o } = await generateOutline({
        prompt: outlineGoal.trim(), docType: "Research paper",
        sources: srcs.length ? srcs : undefined,
      });
      setOutline(o);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Outline generation failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function generateFromOutline() {
    if (!outline) return;
    setBusy(true); setError(null); setGenProgress("");
    try {
      const srcs = (chosenSources.length ? chosenSources : sources).map((s) => ({ title: s.title, url: s.url, snippet: s.snippet ?? undefined }));
      const sections: { title: string; level: number; text: string }[] = [];
      for (let i = 0; i < outline.sections.length; i++) {
        const s = outline.sections[i];
        setGenProgress(`Generating ${i + 1} of ${outline.sections.length}: ${s.title}…`);
        const { text } = await generateSection({
          docTitle: outline.title, docType: "Research paper", sectionTitle: s.title,
          sectionSummary: s.summary, keyPoints: s.keyPoints, prompt: outlineGoal.trim(),
          previousHeadings: outline.sections.map((x) => x.title), sources: srcs.length ? srcs : undefined,
        });
        sections.push({ title: s.title, level: s.level, text });
      }
      const id = await createDocumentFromSections({ title: outline.title, docType: "Research paper", sections });
      setGeneratedId(id);
      setNotice("Document generated from your sources. Open it in the editor to review citations [1], [2]… against the References tab.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed part-way. Please retry.");
    } finally {
      setBusy(false);
      setGenProgress("");
    }
  }

  const citationSource = sources.find((s) => s.id === citationSourceId) ?? null;
  const citationPreview = citationSource
    ? formatCitation({ title: citationSource.title, url: citationSource.url, publishedAt: citationSource.published_at }, citationStyle)
    : "";

  async function saveCitation() {
    if (!citationSource) return;
    setBusy(true);
    try {
      const sb = supabaseOrThrow();
      const userId = await currentUserId();
      const { error } = await sb.from("citations").insert({
        user_id: userId, source_id: citationSource.id, style: citationStyle,
        formatted_text: citationPreview, verified: true,
      });
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setNotice("Citation saved (built only from the retrieved source's metadata).");
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the citation.");
    } finally {
      setBusy(false);
    }
  }

  async function checkClaims() {
    if (!draft.trim()) { setError("Paste a draft to check."); return; }
    const srcs = (chosenSources.length ? chosenSources : sources).map((s) => ({ title: s.title, url: s.url, snippet: s.snippet ?? undefined }));
    if (!srcs.length) { setError("Save sources first — claims can only be verified against retrieved sources."); return; }
    setBusy(true); setError(null); setClaims(null);
    try {
      const { claims: c } = await verifyClaims(draft, srcs);
      setClaims(c);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Claim check failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "research", label: "Research Topic", icon: Search },
    { id: "outline", label: "Generate Outline", icon: ListTree },
    { id: "summarize", label: "Summarize Sources", icon: BookOpen },
    { id: "references", label: "References", icon: Globe },
    { id: "citations", label: "Citations", icon: Quote },
  ];

  const sourcePicker = (label: string) => (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="font-medium">{label}</p>
      <p className="mt-0.5 text-xs text-zinc-500">Tick the saved sources to use. Saved sources only — nothing here is invented.</p>
      {sources.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-500">No saved sources yet. Use the Research Topic tab to find and save some.</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {sources.map((s) => (
            <li key={s.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" id={`src-${s.id}`} checked={selectedSourceIds.has(s.id)} onChange={() => toggleSourceId(s.id)} />
              <label htmlFor={`src-${s.id}`} className="min-w-0 flex-1 truncate">{s.title}</label>
              <button type="button" onClick={() => void removeSource(s)} className="text-zinc-400 hover:text-zinc-600" aria-label={`Delete source ${s.title}`}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Research</h1>
      <p className="mt-1 max-w-2xl text-sm text-zinc-500">
        Real web sources with working links. Verified sources are kept separate from unverified AI output, and citations are never fabricated.
      </p>
      {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      {notice && <Alert tone="success" className="mt-4">{notice}</Alert>}

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Research">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={cn("inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium", tab === t.id ? "bg-zinc-950 dark:bg-white dark:text-zinc-950 text-white" : "border border-zinc-300 bg-white hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800")}>
              <Icon className="h-4 w-4" aria-hidden /> {t.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {tab === "research" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <Label htmlFor="rq">Research topic</Label>
              <div className="flex flex-wrap gap-2">
                <Input id="rq" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. effects of four-day work weeks on productivity" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void doSearch(); } }} className="min-w-64 flex-1" />
                <Button onClick={() => void doSearch()} disabled={busy || !query.trim()}>
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />} Research
                </Button>
              </div>
              {hits.length > 0 && (
                <>
                  <ul className="mt-4 space-y-2">
                    {hits.map((h) => (
                      <li key={h.url} className="flex items-start gap-2.5 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/70">
                        <input type="checkbox" className="mt-1" checked={selectedHits.has(h.url)} onChange={() => setSelectedHits((s) => { const n = new Set(s); if (n.has(h.url)) n.delete(h.url); else n.add(h.url); return n; })} aria-label={`Save source ${h.title}`} />
                        <span className="min-w-0 flex-1">
                          <a href={h.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-zinc-700 hover:underline dark:text-zinc-300">{h.title} <ExternalLink className="h-3 w-3" aria-hidden /></a>
                          <span className="block truncate text-xs text-zinc-400">{h.url}{h.publishedAt ? ` · ${h.publishedAt}` : ""}</span>
                          <span className="mt-0.5 block text-sm text-zinc-600 dark:text-zinc-300">{h.snippet}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <Button className="mt-4" onClick={() => void saveHits()} disabled={busy || selectedHits.size === 0}>
                    <Save className="h-4 w-4" aria-hidden /> Save {selectedHits.size} selected source(s)
                  </Button>
                </>
              )}
            </div>
            {sourcePicker("Your saved sources")}
          </div>
        )}

        {tab === "outline" && (
          <div className="space-y-4">
            {sourcePicker("Sources for this outline (optional — tick saved sources)")}
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <Label htmlFor="ogoal">What should the document cover?</Label>
              <Textarea id="ogoal" rows={3} value={outlineGoal} onChange={(e) => setOutlineGoal(e.target.value)} placeholder="e.g. A research report on whether remote work improves employee wellbeing, for a general audience" />
              <Button className="mt-3" onClick={() => void makeOutline()} disabled={busy || !outlineGoal.trim()}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ListTree className="h-4 w-4" aria-hidden />} Generate outline from sources
              </Button>
              {outline && (
                <div className="mt-5">
                  <h2 className="font-semibold">{outline.title}</h2>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {outline.sections.map((s, i) => (
                      <li key={i} style={{ marginLeft: (s.level - 2) * 20 }}>{s.level}. {s.title} <span className="text-zinc-400">— {s.summary}</span></li>
                    ))}
                  </ul>
                  <Button className="mt-4" onClick={() => void generateFromOutline()} disabled={busy}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />} Generate full document
                  </Button>
                  {genProgress && <p className="mt-2 text-sm text-zinc-500" role="status">{genProgress}</p>}
                  {generatedId && (
                    <Alert tone="success" className="mt-3">
                      Document created. <Link href={`/app/documents/${generatedId}`} className="font-medium underline">Open in editor →</Link>
                    </Alert>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "summarize" && (
          <div className="space-y-4">
            {sourcePicker("Sources to summarize (none ticked = all saved sources)")}
            <Button onClick={() => void summarizeSources()} disabled={busy || loadingData}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <BookOpen className="h-4 w-4" aria-hidden />} Summarize sources
            </Button>
            <div className="space-y-3">
              {notes.map((n) => (
                <article key={n.id} className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                  <h2 className="font-medium">{n.note}</h2>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">{n.summary}</p>
                  <p className="mt-2 text-xs text-zinc-400">{new Date(n.created_at).toLocaleString()}</p>
                </article>
              ))}
              {notes.length === 0 && <p className="text-sm text-zinc-500">No research notes yet — summaries you generate will appear here.</p>}
            </div>
          </div>
        )}

        {tab === "references" && (
          <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="flex items-center gap-1.5 font-semibold"><ShieldCheck className="h-4 w-4 text-zinc-600" aria-hidden /> Verified sources</h2>
            <p className="mt-1 text-xs text-zinc-500">Every reference below was retrieved from the web and is saved with its original link. Nothing is invented.</p>
            {loadingData ? (
              <p className="mt-4 flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading references…</p>
            ) : sources.length === 0 ? (
              <p className="mt-4 text-sm text-zinc-500">No references yet. Research a topic in the first tab and save sources.</p>
            ) : (
              <ol className="mt-4 list-decimal space-y-3 pl-5">
                {sources.map((s) => (
                  <li key={s.id} className="text-sm">
                    <a href={s.url} target="_blank" rel="noreferrer" className="font-medium text-zinc-700 hover:underline dark:text-zinc-300">{s.title}</a>
                    <span className="block text-xs text-zinc-400">{s.url}{s.published_at ? ` · ${s.published_at}` : ""} · researching “{s.query}”</span>
                    {s.snippet && <span className="mt-0.5 block text-zinc-600 dark:text-zinc-300">{s.snippet}</span>}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {tab === "citations" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="font-semibold">Create a citation</h2>
              <p className="mt-1 text-xs text-zinc-500">Formatted strictly from the saved source&apos;s retrieved metadata (title, site, date, URL).</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_160px]">
                <div><Label htmlFor="csrc">Source</Label>
                  <Select id="csrc" value={citationSourceId} onChange={(e) => setCitationSourceId(e.target.value)}>
                    <option value="">Choose a saved source…</option>
                    {sources.map((s, i) => <option key={s.id} value={s.id}>[{i + 1}] {s.title}</option>)}
                  </Select></div>
                <div><Label htmlFor="cstyle">Style</Label>
                  <Select id="cstyle" value={citationStyle} onChange={(e) => setCitationStyle(e.target.value as CitationStyle)}>
                    {(["APA", "MLA", "Chicago", "IEEE"] as CitationStyle[]).map((s) => <option key={s}>{s}</option>)}
                  </Select></div>
              </div>
              {citationPreview && (
                <div className="mt-3 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800">
                  <p className="text-sm leading-relaxed">{citationPreview}</p>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" onClick={() => void saveCitation()} disabled={busy}><Save className="h-3.5 w-3.5" aria-hidden /> Save citation</Button>
                    <Button size="sm" variant="outline" onClick={() => { void navigator.clipboard?.writeText(citationPreview); setNotice("Citation copied to clipboard."); }}>Copy</Button>
                  </div>
                </div>
              )}
              {citations.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {citations.map((c) => (
                    <li key={c.id} className="rounded-xl border border-zinc-100 p-3 text-sm dark:border-zinc-800">
                      <Badge>{c.style}</Badge> {c.verified ? <Badge className="bg-zinc-50 text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">verified source</Badge> : null}
                      <p className="mt-1">{c.formatted_text}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="flex items-center gap-1.5 font-semibold"><ShieldAlert className="h-4 w-4 text-zinc-600" aria-hidden /> Verify claims in a draft</h2>
              <p className="mt-1 text-xs text-zinc-500">Checks each claim against your ticked saved sources only. Unsupported claims are flagged as unverified — never silently “verified”.</p>
              <div className="mt-3">{sourcePicker("Sources to verify against")}</div>
              <Label htmlFor="draft" className="mt-4">Draft text</Label>
              <Textarea id="draft" rows={6} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Paste a paragraph or draft that cites your sources…" />
              <Button className="mt-3" onClick={() => void checkClaims()} disabled={busy || !draft.trim()}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ShieldCheck className="h-4 w-4" aria-hidden />} Check claims
              </Button>
              {claims && (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3 dark:border-zinc-900 dark:bg-zinc-950/30">
                    <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Verified against sources ({claims.filter((c) => c.verified).length})</p>
                    <ul className="mt-2 space-y-1.5 text-sm">
                      {claims.filter((c) => c.verified).map((c, i) => <li key={i}>✓ {c.text} <span className="text-zinc-400">({c.sourceIndexes.map((n) => `[${n}]`).join(" ")})</span></li>)}
                      {claims.filter((c) => c.verified).length === 0 && <li className="text-zinc-500">None.</li>}
                    </ul>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3 dark:border-zinc-900 dark:bg-zinc-950/30">
                    <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">Unverified — needs a source ({claims.filter((c) => !c.verified).length})</p>
                    <ul className="mt-2 space-y-1.5 text-sm">
                      {claims.filter((c) => !c.verified).map((c, i) => <li key={i}>⚠ {c.text}</li>)}
                      {claims.filter((c) => !c.verified).length === 0 && <li className="text-zinc-500">None.</li>}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ResearchPage() {
  return (
    <Suspense fallback={<p className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading research…</p>}>
      <ResearchInner />
    </Suspense>
  );
}
