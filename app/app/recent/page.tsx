"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Files, Loader2 } from "lucide-react";
import { supabaseOrThrow, dbErrorMessage } from "@/lib/workspace";
import { formatBytes } from "@/lib/utils";
import { Alert, Badge } from "@/components/ui/fields";

interface RecentItem {
  kind: "document" | "file";
  id: string; title: string; meta: string; updatedAt: string; href: string;
}

export default function RecentPage() {
  const [items, setItems] = useState<RecentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseOrThrow();
        const [{ data: docs, error: e1 }, { data: files, error: e2 }] = await Promise.all([
          sb.from("documents").select("id,title,doc_type,updated_at").order("updated_at", { ascending: false }).limit(30),
          sb.from("files").select("id,name,mime_type,size_bytes,kind,updated_at").order("updated_at", { ascending: false }).limit(30),
        ]);
        if (e1) throw new Error(dbErrorMessage(e1, "Database request failed."));
        if (e2) throw new Error(dbErrorMessage(e2, "Database request failed."));
        const merged: RecentItem[] = [
          ...(docs ?? []).map((d) => ({
            kind: "document" as const, id: d.id as string, title: d.title as string,
            meta: `Document · ${d.doc_type as string}`, updatedAt: d.updated_at as string,
            href: `/app/documents/${d.id}`,
          })),
          ...(files ?? []).map((f) => ({
            kind: "file" as const, id: f.id as string, title: f.name as string,
            meta: `File · ${f.kind as string} · ${formatBytes(Number(f.size_bytes))}`,
            updatedAt: f.updated_at as string, href: "/app/files",
          })),
        ].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)).slice(0, 40);
        setItems(merged);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load recent files.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Recent Files</h1>
      <p className="mt-1 text-sm text-zinc-500">Your most recently updated documents and uploaded files.</p>
      {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      {loading ? (
        <p className="mt-8 flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading recent files…</p>
      ) : items.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">Nothing here yet — documents and uploads you work on will appear here.</p>
      ) : (
        <ul className="mt-6 divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
          {items.map((it) => (
            <li key={it.kind + it.id}>
              <Link href={it.href} className="flex items-center gap-3 px-4 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
                {it.kind === "document" ? <FileText className="h-5 w-5 shrink-0 text-zinc-600" aria-hidden /> : <Files className="h-5 w-5 shrink-0 text-zinc-400" aria-hidden />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{it.title}</span>
                  <span className="block text-xs text-zinc-400">{it.meta}</span>
                </span>
                <Badge>{new Date(it.updatedAt).toLocaleDateString()}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
