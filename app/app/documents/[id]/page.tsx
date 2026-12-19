"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { supabaseOrThrow, dbErrorMessage } from "@/lib/workspace";
import type { DocumentRow } from "@/lib/supabase/types";
import { Editor } from "@/features/editor/Editor";
import { Alert } from "@/components/ui/fields";
import { emptyDoc } from "@/lib/tiptap/blocks";

export default function DocumentEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [doc, setDoc] = useState<DocumentRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const sb = supabaseOrThrow();
        const { data, error } = await sb.from("documents").select("*").eq("id", id).single();
        if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
        if (!cancelled) setDoc(data as DocumentRow);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not open this document.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return <p className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Opening document…</p>;
  }
  if (error || !doc) {
    return (
      <Alert tone="error">
        {error ?? "Document not found."}{" "}
        <Link href="/app" className="underline">Back to My Documents</Link>
      </Alert>
    );
  }
  return (
    <Editor
      documentId={doc.id}
      docType={doc.doc_type}
      initialTitle={doc.title}
      initialContent={doc.content ?? emptyDoc()}
      serverUpdatedAt={doc.updated_at}
      initialProjectId={doc.project_id}
    />
  );
}
