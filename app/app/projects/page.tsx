"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FolderKanban, Loader2, Pencil, Trash2 } from "lucide-react";
import { supabaseOrThrow, currentUserId, dbErrorMessage } from "@/lib/workspace";
import type { ProjectRow } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label, Alert } from "@/components/ui/fields";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#09090b");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const sb = supabaseOrThrow();
      const [{ data: ps, error: e1 }, { data: ds, error: e2 }] = await Promise.all([
        sb.from("projects").select("*").order("created_at", { ascending: false }),
        sb.from("documents").select("project_id"),
      ]);
      if (e1) throw new Error(e1.message);
      if (e2) throw new Error(e2.message);
      setProjects((ps ?? []) as ProjectRow[]);
      const c: Record<string, number> = {};
      for (const d of (ds ?? []) as { project_id: string | null }[]) {
        if (d.project_id) c[d.project_id] = (c[d.project_id] ?? 0) + 1;
      }
      setCounts(c);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load projects.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void Promise.resolve().then(load); }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) { setError("Give the project a name."); return; }
    setBusy(true);
    try {
      const sb = supabaseOrThrow();
      if (editing) {
        const { error } = await sb.from("projects").update({ name: name.trim(), description: description.trim() || null, color, updated_at: new Date().toISOString() }).eq("id", editing);
        if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      } else {
        const userId = await currentUserId();
        const { error } = await sb.from("projects").insert({ user_id: userId, name: name.trim(), description: description.trim() || null, color });
        if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      }
      setEditing(null); setName(""); setDescription(""); setColor("#09090b");
      setNotice("Project saved.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the project.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(p: ProjectRow) {
    if (!window.confirm(`Delete project “${p.name}”? Its documents are kept (they become unfiled).`)) return;
    try {
      const sb = supabaseOrThrow();
      const { error } = await sb.from("projects").delete().eq("id", p.id);
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setProjects((l) => l.filter((x) => x.id !== p.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the project.");
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Writing Projects</h1>
      <p className="mt-1 text-sm text-zinc-500">Folders for documents and drafts — for example a book, a thesis, or a set of reports.</p>
      {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      {notice && <Alert tone="success" className="mt-4">{notice}</Alert>}

      <form onSubmit={save} className="mt-6 space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="font-semibold">{editing ? "Edit project" : "New project"}</h2>
        <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
          <div><Label htmlFor="p-name">Name *</Label><Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Novel — The Last Lighthouse" /></div>
          <div><Label htmlFor="p-color">Color</Label><Input id="p-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 p-1" /></div>
        </div>
        <div><Label htmlFor="p-desc">Description</Label><Textarea id="p-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
        <div className="flex gap-2">
          <Button type="submit" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} {editing ? "Save changes" : "Create project"}</Button>
          {editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); setName(""); setDescription(""); }}>Cancel</Button>}
        </div>
      </form>

      {loading ? (
        <p className="mt-8 flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading projects…</p>
      ) : projects.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">No projects yet. Create one above to organize long-form writing.</p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {projects.map((p) => (
            <li key={p.id} className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="flex items-center gap-2 font-semibold">
                <span className="h-3 w-3 rounded-full" style={{ background: p.color ?? "#09090b" }} aria-hidden />
                <FolderKanban className="h-4 w-4 text-zinc-400" aria-hidden /> {p.name}
              </p>
              {p.description && <p className="mt-1 text-sm text-zinc-500">{p.description}</p>}
              <p className="mt-2 text-xs text-zinc-400">{counts[p.id] ?? 0} document(s)</p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="outline" onClick={() => { setEditing(p.id); setName(p.name); setDescription(p.description ?? ""); setColor(p.color ?? "#09090b"); }}><Pencil className="h-4 w-4" aria-hidden /> Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => void remove(p)} aria-label={`Delete project ${p.name}`}><Trash2 className="h-4 w-4" aria-hidden /></Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-sm text-zinc-500">Assign a document to a project from <Link href="/app" className="text-zinc-600 underline dark:text-zinc-400">My Documents</Link> by opening it and using the project picker in the editor header area — projects also appear in Recent Files.</p>
    </div>
  );
}
