"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FilePlus2, Loader2, Pencil, Trash2 } from "lucide-react";
import { DOCUMENT_TYPES } from "@/lib/ai-operations";
import { supabaseOrThrow, currentUserId, createDocument, dbErrorMessage } from "@/lib/workspace";
import { plainTextToTiptap } from "@/lib/tiptap/blocks";
import type { TemplateRow } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Select, Label, Alert, Badge } from "@/components/ui/fields";

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [docType, setDocType] = useState("Report");
  const [description, setDescription] = useState("");
  const [body, setBody] = useState("");
  const [outlineText, setOutlineText] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const sb = supabaseOrThrow();
      const { data, error } = await sb.from("templates").select("*").order("updated_at", { ascending: false });
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setTemplates((data ?? []) as TemplateRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load templates.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void Promise.resolve().then(load); }, []);

  function resetForm() {
    setEditing(null); setName(""); setDocType("Report"); setDescription(""); setBody(""); setOutlineText("");
  }

  function startEdit(t: TemplateRow) {
    setEditing(t.id);
    setName(t.name); setDocType(t.doc_type); setDescription(t.description ?? "");
    setBody("");
    const o = t.outline as { sections?: { level: number; title: string; summary: string }[] } | null;
    setOutlineText(o?.sections?.map((s) => `${s.level}|${s.title}|${s.summary}`).join("\n") ?? "");
    setNotice("Loaded into the form — template body text is kept unless you replace it below (leave empty to keep it).");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) { setError("Give the template a name."); return; }
    setBusy(true);
    try {
      const sb = supabaseOrThrow();
      const userId = await currentUserId();
      const sections = outlineText.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
        const [level, title, summary] = l.split("|");
        return { level: Number(level) || 2, title: (title ?? l).trim(), summary: (summary ?? "").trim(), keyPoints: [] };
      });
      const payload: Record<string, unknown> = {
        name: name.trim(), doc_type: docType, description: description.trim() || null,
        outline: sections.length ? { title: name.trim(), sections } : null,
      };
      if (body.trim()) payload.content = plainTextToTiptap(body);
      if (editing) {
        const { error } = await sb.from("templates").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", editing);
        if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      } else {
        const { error } = await sb.from("templates").insert({ user_id: userId, ...payload, content: payload.content ?? plainTextToTiptap("") });
        if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      }
      resetForm();
      setNotice("Template saved.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the template.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(t: TemplateRow) {
    if (!window.confirm(`Delete template “${t.name}”?`)) return;
    try {
      const sb = supabaseOrThrow();
      const { error } = await sb.from("templates").delete().eq("id", t.id);
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setTemplates((l) => l.filter((x) => x.id !== t.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the template.");
    }
  }

  async function applyTemplate(t: TemplateRow) {
    try {
      const id = await createDocument({ title: t.name, docType: t.doc_type, content: t.content ?? undefined, outline: t.outline ?? undefined });
      router.push(`/app/documents/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create a document from this template.");
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Templates</h1>
      <p className="mt-1 text-sm text-zinc-500">Reusable starting points — body text and/or an outline — for your documents.</p>
      {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      {notice && <Alert tone="success" className="mt-4">{notice}</Alert>}

      <form onSubmit={save} className="mt-6 space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="font-semibold">{editing ? "Edit template" : "New template"}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="t-name">Name *</Label><Input id="t-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Quarterly report" /></div>
          <div><Label htmlFor="t-type">Document type</Label>
            <Select id="t-type" value={docType} onChange={(e) => setDocType(e.target.value)}>{DOCUMENT_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></div>
        </div>
        <div><Label htmlFor="t-desc">Description</Label><Input id="t-desc" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
        <div><Label htmlFor="t-body">Opening / body text (optional)</Label>
          <Textarea id="t-body" rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Starter text every new document from this template will contain…" /></div>
        <div><Label htmlFor="t-outline">Outline (optional, one section per line: level|title|summary)</Label>
          <Textarea id="t-outline" rows={4} value={outlineText} onChange={(e) => setOutlineText(e.target.value)} placeholder={"2|Executive summary|Overview of results\n2|Findings|Key results and evidence\n3|Risks|Main risks"} /></div>
        <div className="flex gap-2">
          <Button type="submit" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} {editing ? "Save changes" : "Create template"}</Button>
          {editing && <Button type="button" variant="outline" onClick={resetForm}>Cancel edit</Button>}
        </div>
      </form>

      {loading ? (
        <p className="mt-8 flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading templates…</p>
      ) : templates.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">No templates yet. Create one above — for example a report structure you reuse.</p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {templates.map((t) => (
            <li key={t.id} className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{t.name}</p>
                <Badge>{t.doc_type}</Badge>
              </div>
              {t.description && <p className="mt-1 text-sm text-zinc-500">{t.description}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={() => void applyTemplate(t)}><FilePlus2 className="h-4 w-4" aria-hidden /> Use template</Button>
                <Button size="sm" variant="outline" onClick={() => startEdit(t)}><Pencil className="h-4 w-4" aria-hidden /> Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => void remove(t)} aria-label={`Delete template ${t.name}`}><Trash2 className="h-4 w-4" aria-hidden /></Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-sm"><Link href="/app/documents/new" className="text-zinc-600 underline dark:text-zinc-400">Generate a document from a template outline →</Link></p>
    </div>
  );
}
