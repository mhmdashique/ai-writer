// Hand-maintained row types matching supabase/migrations/0001_init.sql.
// Regenerate with: pnpm db:types  (writes lib/supabase/database.types.ts)
import type { JSONContent } from "@tiptap/core";

export type { JSONContent };

export interface ProjectRow {
  id: string; user_id: string; name: string; description: string | null;
  color: string | null; created_at: string; updated_at: string;
}
export type DocumentStatus = "draft" | "in_progress" | "complete" | "archived";
export interface DocumentRow {
  id: string; user_id: string; title: string; doc_type: string;
  content: JSONContent | null; outline: unknown[] | null;
  project_id: string | null; status: DocumentStatus;
  created_at: string; updated_at: string;
}
export interface DocumentSectionRow {
  id: string; user_id: string; document_id: string; parent_id: string | null;
  title: string; order_index: number; content: JSONContent | null;
  status: "empty" | "generating" | "done" | "error";
  created_at: string; updated_at: string;
}
export interface DocumentVersionRow {
  id: string; user_id: string; document_id: string; label: string | null;
  content: JSONContent | null; created_at: string; updated_at: string;
}
export type FileKind = "upload" | "export";
export interface FileRow {
  id: string; user_id: string; name: string; storage_path: string; bucket: string;
  mime_type: string; size_bytes: number; kind: FileKind;
  extracted_text: string | null; document_id: string | null;
  created_at: string; updated_at: string;
}
export interface TemplateRow {
  id: string; user_id: string; name: string; doc_type: string;
  description: string | null; content: JSONContent | null; outline: unknown[] | null;
  created_at: string; updated_at: string;
}
export interface SavedPromptRow {
  id: string; user_id: string; name: string; operation: string;
  instruction: string; options: Record<string, unknown> | null;
  created_at: string; updated_at: string;
}
export interface ResearchSourceRow {
  id: string; user_id: string; query: string; title: string; url: string;
  snippet: string | null; published_at: string | null; fetched_at: string;
  created_at: string; updated_at: string;
}
export interface ResearchNoteRow {
  id: string; user_id: string; source_id: string | null; note: string;
  summary: string | null; created_at: string; updated_at: string;
}
export interface CitationRow {
  id: string; user_id: string; source_id: string | null; document_id: string | null;
  style: string; formatted_text: string; verified: boolean;
  created_at: string; updated_at: string;
}
export type JobStatus = "queued" | "running" | "done" | "error";
export interface JobRow {
  id: string; user_id: string; type: string; status: JobStatus;
  progress: number; result: Record<string, unknown> | null; error: string | null;
  created_at: string; updated_at: string;
}
export interface UserPreferences {
  defaultTone?: string;
  defaultLanguage?: string;
  aiModel?: string;
  [key: string]: unknown;
}
