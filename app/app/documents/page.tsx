"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, FileEdit, FilePlus, Folder, FolderInput, Search, Trash2, Upload } from "lucide-react";
import { supabaseOrThrow, createDocument, currentUserId, dbErrorMessage } from "@/lib/workspace";
import type { DocumentRow, ProjectRow } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Input, Badge } from "@/components/ui/fields";
import {
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
} from "@/components/shared/WorkspacePrimitives";

export default function MyDocumentsPage() {
  const router = useRouter();
  const [docs, setDocs] = useState<DocumentRow[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"updated" | "title">("updated");
  const [deleteTarget, setDeleteTarget] = useState<DocumentRow | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const sb = supabaseOrThrow();
      const [{ data: docData, error: e1 }, { data: projData, error: e2 }] = await Promise.all([
        sb.from("documents").select("*").order("updated_at", { ascending: false }).limit(200),
        sb.from("projects").select("*").order("name", { ascending: true }),
      ]);
      if (e1) throw new Error(dbErrorMessage(e1, "Could not load documents."));
      if (e2) throw new Error(dbErrorMessage(e2, "Could not load projects."));
      setDocs((docData ?? []) as DocumentRow[]);
      setProjects((projData ?? []) as ProjectRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your documents.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function renameDoc(doc: DocumentRow) {
    const nextTitle = window.prompt("Rename document", doc.title)?.trim();
    if (!nextTitle || nextTitle === doc.title) return;
    try {
      const sb = supabaseOrThrow();
      const { error } = await sb
        .from("documents")
        .update({ title: nextTitle, updated_at: new Date().toISOString() })
        .eq("id", doc.id);
      if (error) throw new Error(dbErrorMessage(error, "Could not rename document."));
      setDocs((list) => list.map((d) => (d.id === doc.id ? { ...d, title: nextTitle } : d)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not rename document.");
    }
  }

  async function duplicateDoc(doc: DocumentRow) {
    try {
      const id = await createDocument({
        title: `${doc.title} (Copy)`,
        docType: doc.doc_type,
        content: doc.content ?? undefined,
      });
      router.push(`/app/documents/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not duplicate document.");
    }
  }

  async function moveToProject(doc: DocumentRow, projectId: string) {
    try {
      const sb = supabaseOrThrow();
      const { error } = await sb
        .from("documents")
        .update({ project_id: projectId || null, updated_at: new Date().toISOString() })
        .eq("id", doc.id);
      if (error) throw new Error(dbErrorMessage(error, "Could not move document."));
      setDocs((list) => list.map((d) => (d.id === doc.id ? { ...d, project_id: projectId || null } : d)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not move document.");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      const sb = supabaseOrThrow();
      await currentUserId();
      const { error } = await sb.from("documents").delete().eq("id", deleteTarget.id);
      if (error) throw new Error(dbErrorMessage(error, "Could not delete document."));
      setDocs((list) => list.filter((d) => d.id !== deleteTarget.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete document.");
    } finally {
      setDeleteTarget(null);
    }
  }

  const projectNameById = new Map(projects.map((p) => [p.id, p.name]));

  const filtered = docs
    .filter((d) => d.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) =>
      sortBy === "title"
        ? a.title.localeCompare(b.title)
        : new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
    );

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Documents"
        subtitle="Every document, draft, and manuscript in your workspace."
        actions={
          <>
            <Link
              href="/app/files"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-main)] hover:border-[var(--text-main)]"
            >
              <Upload className="h-4 w-4" aria-hidden /> Import
            </Link>
            <Link
              href="/app/documents/new"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--primary-bg)] px-5 text-sm font-semibold text-[var(--primary-fg)] hover:opacity-90"
            >
              <FilePlus className="h-4 w-4" aria-hidden /> New document
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search documents by title…"
            className="pl-10"
            aria-label="Search documents"
          />
        </div>
        <select
          aria-label="Sort documents"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "updated" | "title")}
          className="h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-main)]"
        >
          <option value="updated">Sort: Recently updated</option>
          <option value="title">Sort: Title (A–Z)</option>
        </select>
      </div>

      {error && <ErrorState message={error} onRetry={() => void load()} />}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Folder}
          title={docs.length ? "No documents match your search." : "No documents yet."}
          description="Create a new document from scratch or with AI, or import an existing PDF, DOCX, TXT, or RTF file."
          action={
            <>
              <Link
                href="/app/documents/new"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--primary-bg)] px-5 text-sm font-semibold text-[var(--primary-fg)]"
              >
                <FilePlus className="h-4 w-4" aria-hidden /> New document
              </Link>
              <Link
                href="/app/files"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-main)]"
              >
                <Upload className="h-4 w-4" aria-hidden /> Import
              </Link>
            </>
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((doc) => (
            <li key={doc.id}>
              <Card className="flex h-full flex-col justify-between gap-4">
                <div>
                  <Link
                    href={`/app/documents/${doc.id}`}
                    className="block text-[17px] font-semibold leading-snug text-[var(--text-main)] hover:underline"
                  >
                    {doc.title}
                  </Link>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <Badge>{doc.doc_type}</Badge>
                    {doc.project_id && projectNameById.get(doc.project_id) && (
                      <Badge>{projectNameById.get(doc.project_id)}</Badge>
                    )}
                  </div>
                  <p className="mt-3 text-xs text-[var(--text-muted)]">
                    Updated {new Date(doc.updated_at).toLocaleString()}
                  </p>
                </div>

                <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                  {projects.length > 0 && (
                    <label className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                      <FolderInput className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      <select
                        aria-label={`Move ${doc.title} to project`}
                        value={doc.project_id ?? ""}
                        onChange={(e) => void moveToProject(doc, e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-main)]"
                      >
                        <option value="">No project</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => void renameDoc(doc)}>
                      <FileEdit className="h-3.5 w-3.5" aria-hidden /> Rename
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => void duplicateDoc(doc)}>
                      <Copy className="h-3.5 w-3.5" aria-hidden /> Duplicate
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(doc)}>
                      <Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete
                    </Button>
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete document?"
        description={`This permanently removes “${deleteTarget?.title ?? ""}” and its version history.`}
        confirmLabel="Delete document"
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
