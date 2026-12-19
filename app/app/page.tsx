"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FilePlus2, Search, Trash2, FileText, Loader2, FolderOpen } from "lucide-react";
import { supabaseOrThrow, dbErrorMessage } from "@/lib/workspace";
import type { DocumentRow } from "@/lib/supabase/types";
import { Input, Alert, Badge } from "@/components/ui/fields";

export default function MyDocumentsPage() {
  const [docs, setDocs] = useState<DocumentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  async function load() {
    try {
      const sb = supabaseOrThrow();
      const { data, error } = await sb.from("documents").select("*").order("updated_at", { ascending: false }).limit(200);
      if (error) throw new Error(dbErrorMessage(error, "Could not load your documents."));
      setDocs((data ?? []) as DocumentRow[]);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your documents.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void Promise.resolve().then(load); }, []);

{}  async function remove(id: string, title: string) {
    if (!window.confirm(`Delete "${title}"? This permanently removes the document and its versions.`)) return;
    try {
      const sb = supabaseOrThrow();
      const { error } = await sb.from("documents").delete().eq("id", id);
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setDocs((d) => d.filter((x) => x.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the document.");
    }
  }

  const filtered = docs.filter((d) => d.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Documents</h1>
          <p className="mt-1 text-sm text-zinc-500">Every document, draft and manuscript in your workspace.</p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <Link href="/app/files" className="inline-flex h-10 items-center gap-2 rounded-full border border-zinc-300 bg-white px-4 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800">
            <FolderOpen className="h-4 w-4" aria-hidden />
            Upload file
          </Link>
          <Link href="/app/documents/new" className="inline-flex h-10 items-center rounded-full border border-zinc-300 bg-white px-4 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800">
            Generate with AI
          </Link>
          <Link
            href="/app/documents/new"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-zinc-950 dark:bg-white dark:text-zinc-950 px-5 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800 dark:hover:bg-zinc-200"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden />
            New document
          </Link>
        </div>
      </div>

      <div className="relative mt-6 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search documents by title..." className="pl-9" aria-label="Search documents" />
      </div>

      {error && <Alert tone="error" className="mt-4">{error}</Alert>}

      {loading ? (
        <p className="mt-10 flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading your documents...</p>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
          <FileText className="mx-auto h-8 w-8 text-zinc-300" aria-hidden />
          <p className="mt-3 font-medium">{docs.length ? "No documents match your search." : "No documents yet."}</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-500">Create a blank document, generate one from a prompt, or import a file to get started.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link
              href="/app/documents/new"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-zinc-950 dark:bg-white dark:text-zinc-950 px-5 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800 dark:hover:bg-zinc-200"
            >
              New document
            </Link>
            <Link href="/app/documents/new" className="inline-flex h-10 items-center rounded-full border border-zinc-300 px-5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">Generate with AI</Link>
          </div>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((d) => (
            <li key={d.id} className="group rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <Link href={`/app/documents/${d.id}`} className="block">
                <span className="flex items-start justify-between gap-2">
                  <span className="font-semibold leading-snug group-hover:text-zinc-700 dark:group-hover:text-zinc-300">{d.title}</span>
                </span>
                <span className="mt-2 flex flex-wrap gap-1.5">
                  <Badge>{d.doc_type}</Badge>
                  <Badge>{d.status.replace("_", " ")}</Badge>
                </span>
                <span className="mt-3 block text-xs text-zinc-400">Updated {new Date(d.updated_at).toLocaleString()}</span>
              </Link>
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => void remove(d.id, d.title)}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-50 hover:text-zinc-600 dark:hover:bg-zinc-950"
                  aria-label={`Delete ${d.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

