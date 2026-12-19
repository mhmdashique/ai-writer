"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileDown, Loader2 } from "lucide-react";
import { supabaseOrThrow, dbErrorMessage } from "@/lib/workspace";
import { exportDocument } from "@/lib/ai-client";
import { EXPORT_FORMATS } from "@/lib/export-formats";
import type { DocumentRow } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Alert, Badge } from "@/components/ui/fields";

export default function ExportPage() {
  const [docs, setDocs] = useState<DocumentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseOrThrow();
        const { data, error } = await sb.from("documents").select("*").order("updated_at", { ascending: false }).limit(100);
        if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
        setDocs((data ?? []) as DocumentRow[]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load documents.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function doExport(doc: DocumentRow, format: (typeof EXPORT_FORMATS)[number]["id"]) {
    setBusyId(doc.id + format);
    setError(null);
    try {
      const filename = await exportDocument({ content: doc.content, format, title: doc.title, documentId: doc.id });
      setNotice(`Exported ${filename} — also saved to your files (exports bucket).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed. Please retry.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">Export</h1>
      <p className="mt-1 text-sm text-zinc-500">Download any document as editable DOCX, PDF, RTF or plain text. DOCX files stay fully editable and include a table of contents, header and page numbers.</p>
      {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      {notice && <Alert tone="success" className="mt-4">{notice}</Alert>}
      {loading ? (
        <p className="mt-8 flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading documents…</p>
      ) : docs.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">No documents to export yet. <Link href="/app/documents/new" className="underline">Create one</Link> first.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {docs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <span className="min-w-0 flex-1">
                <Link href={`/app/documents/${d.id}`} className="font-medium hover:text-zinc-700 dark:hover:text-zinc-300">{d.title}</Link>
                <span className="mt-0.5 flex gap-1.5"><Badge>{d.doc_type}</Badge><span className="text-xs text-zinc-400">Updated {new Date(d.updated_at).toLocaleDateString()}</span></span>
              </span>
              <span className="flex flex-wrap gap-1.5">
                {EXPORT_FORMATS.map((f) => (
                  <Button key={f.id} size="sm" variant="outline" disabled={busyId === d.id + f.id} onClick={() => void doExport(d, f.id)}>
                    {busyId === d.id + f.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <FileDown className="h-3.5 w-3.5" aria-hidden />}
                    {f.label.replace(/ \(.*\)/, "")}
                  </Button>
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
