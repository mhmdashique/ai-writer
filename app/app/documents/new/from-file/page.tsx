"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, FileUp, Loader2, UploadCloud } from "lucide-react";
import { supabaseOrThrow, currentUserId, createDocument, dbErrorMessage, explainImportFailure } from "@/lib/workspace";
import { plainTextToTiptap } from "@/lib/tiptap/blocks";
import { formatBytes } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Alert, Badge } from "@/components/ui/fields";
import { cn } from "@/lib/utils";

const ACCEPT = ".pdf,.docx,.rtf,.txt";

function FromFileInner() {
  const router = useRouter();
  const params = useSearchParams();
  const docType = (params.get("type") || "Document").trim() || "Document";

  const [file, setFile] = useState<File | null>(null);
  const [docName, setDocName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function pickFile(f: File | null) {
    setError(null);
    if (!f) return;
    setFile(f);
    // Auto-fill the document name from the file name (without extension), editable by the user.
    setDocName((prev) => prev.trim() || f.name.replace(/\.[^.]+$/, ""));
  }

  async function createFromFile() {
    setError(null);
    if (!file) {
      setError("Choose a file first (PDF, DOCX, RTF or TXT).");
      return;
    }
    const name = docName.trim() || file.name.replace(/\.[^.]+$/, "");
    if (!name) {
      setError("Add a document name for the new document.");
      return;
    }
    setBusy(true);
    try {
      // 1) Parse the upload on the server (validates type/size/content, extracts text).
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/files/parse", { method: "POST", body: form });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string; text?: string; warnings?: string[]; format?: string;
      };
      if (!res.ok) throw new Error(explainImportFailure(res.status, payload.error, file.name));
      const text = (payload.text ?? "").trim();
      if (!text) {
        throw new Error("No extractable text was found in this file. Scanned/image-only PDFs need OCR first (not supported).");
      }

      // 2) Create the document from the extracted text.
      const id = await createDocument({
        title: name,
        docType,
        content: plainTextToTiptap(text),
      });

      // 3) Best-effort: keep the original upload in Storage + File Tools (original preserved unchanged).
      try {
        const sb = supabaseOrThrow();
        const userId = await currentUserId();
        const path = `${userId}/uploads/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]+/g, "_")}`;
        const { error: upErr } = await sb.storage.from("uploads").upload(path, file, { contentType: file.type || undefined });
        if (!upErr) {
          await sb.from("files").insert({
            user_id: userId, name: file.name, storage_path: path, bucket: "uploads",
            mime_type: file.type || "application/octet-stream", size_bytes: file.size,
            kind: "upload", extracted_text: text, document_id: id,
          });
        }
      } catch { /* document already created — storage copy is best-effort */ }

      router.push(`/app/documents/${id}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the document. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/app/documents/new/services?type=${encodeURIComponent(docType)}`} className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to services
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-600 dark:text-zinc-400">Step 3 of 3</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Create from a file</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Select a PDF, DOCX, RTF or TXT file, give the new document a name, and we’ll create it from the file’s content. The original file is kept unchanged.
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">Document type</p>
          <p className="mt-1 font-semibold">{docType}</p>
        </div>
      </div>

      {error && <Alert tone="error" className="mt-5">{error}</Alert>}

      <div className="mt-6 space-y-5 rounded-3xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <Label htmlFor="doc-name">Document name *</Label>
          <Input
            id="doc-name"
            value={docName}
            onChange={(e) => setDocName(e.target.value)}
            placeholder="e.g. Quarterly report"
            className="mt-1.5"
          />
          <p className="mt-1.5 text-xs text-zinc-500">This becomes the document’s title in My Documents. It is pre-filled from the file name — edit it to anything you like.</p>
        </div>

        <div>
          <Label htmlFor="doc-file">Upload file (PDF, DOCX, RTF, TXT)</Label>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); pickFile(e.dataTransfer.files?.[0] ?? null); }}
            className={cn("mt-1.5 rounded-2xl border-2 border-dashed p-6 text-center", dragOver ? "border-zinc-500 bg-zinc-50 dark:bg-zinc-950" : "border-zinc-300 dark:border-zinc-700")}
          >
            <UploadCloud className="mx-auto h-8 w-8 text-zinc-600" aria-hidden />
            <p className="mt-2 text-sm font-medium">
              {file ? file.name : "Drag a file here, or choose one"}
            </p>
            <p className="text-xs text-zinc-500">
              {file ? `${formatBytes(file.size)} selected${docName ? "" : ""}` : "PDF, DOCX, RTF or TXT — up to 25 MB. Invalid or oversized files are rejected with an explanation."}
            </p>
            <input
              ref={inputRef}
              id="doc-file"
              type="file"
              accept={ACCEPT}
              className="hidden"
              aria-label="Choose a PDF, DOCX, RTF or TXT file"
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
            />
            <Button type="button" variant="outline" className="mt-3" onClick={() => inputRef.current?.click()}>
              <FileUp className="h-4 w-4" aria-hidden /> {file ? "Choose a different file" : "Choose file"}
            </Button>
          </div>
          {file && (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-zinc-500">
              Ready to create: <Badge>{docName.trim() || file.name.replace(/\.[^.]+$/, "")}</Badge>
              <span>from {file.name} ({formatBytes(file.size)})</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => void createFromFile()} disabled={busy || !file || !docName.trim()}>
            {busy ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Creating document…</> : <><FileUp className="h-4 w-4" aria-hidden /> Create document from file</>}
          </Button>
          <Link href={`/app/documents/new/services?type=${encodeURIComponent(docType)}`} className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200">
            Use a different service
          </Link>
        </div>
        <p className="text-xs text-zinc-400">
          The file’s text becomes an editable document. You can then rewrite, summarize, translate or export it from the editor and File Tools.
        </p>
      </div>
    </div>
  );
}

export default function FromFilePage() {
  return (
    <Suspense fallback={<p className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading…</p>}>
      <FromFileInner />
    </Suspense>
  );
}

// Re-exported for tests/callers that prefer the shared mapper from this module.
export { dbErrorMessage };
