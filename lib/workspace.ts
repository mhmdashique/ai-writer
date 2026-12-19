"use client";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured, SUPABASE_NOT_CONFIGURED } from "@/lib/supabase/config";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { JSONContent } from "@tiptap/core";
import { emptyDoc, sectionsToTiptap } from "@/lib/tiptap/blocks";

export function supabaseOrThrow(): SupabaseClient {
  if (!isSupabaseConfigured()) throw new Error(SUPABASE_NOT_CONFIGURED);
  const sb = createClient();
  if (!sb) throw new Error(SUPABASE_NOT_CONFIGURED);
  return sb;
}

export async function currentUserId(): Promise<string> {
  const sb = supabaseOrThrow();
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new Error("Your session has expired. Please sign in again.");
  return data.user.id;
}

export async function createDocument(args: {
  title: string; docType?: string; content?: JSONContent; projectId?: string | null; outline?: unknown;
}): Promise<string> {
  const sb = supabaseOrThrow();
  const userId = await currentUserId();
  const { data, error } = await sb
    .from("documents")
    .insert({
      user_id: userId,
      title: args.title.trim() || "Untitled document",
      doc_type: args.docType ?? "Document",
      content: args.content ?? emptyDoc(),
      project_id: args.projectId ?? null,
      outline: args.outline ?? null,
      status: "draft",
    })
    .select("id")
    .single();
  if (error) throw new Error(dbErrorMessage(error, "Could not create the document."));
  return data.id as string;
}

/**
 * Turn raw PostgREST errors into actionable messages.
 * The classic 404 here is PGRST205 "Could not find the table … in the schema cache":
 * it means the SQL migration has not been applied to this Supabase project yet,
 * so inserts fail with HTTP 404 instead of a database error.
 */
export function dbErrorMessage(
  error: { message: string; code?: string; status?: number } | null,
  fallback = "Database request failed.",
): string {
  if (!error) return fallback;
  const msg = error.message ?? "";
  const tableMissing =
    error.code === "PGRST205" ||
    error.status === 404 ||
    /could not find the table/i.test(msg) ||
    /schema cache/i.test(msg) ||
    /bucket not found/i.test(msg);
  if (tableMissing) {
    return "Database table not found (404). Your Supabase project is missing the AI Writer tables — open the Supabase SQL Editor, run supabase/migrations/0001_init.sql from this project, then try again. See README.md.";
  }
  if (/row-level security|42501/i.test(msg) || error.code === "42501") {
    return "Permission denied by row-level security. Make sure you are signed in and that the migration (supabase/migrations/0001_init.sql) has been applied. See README.md.";
  }
  return msg || fallback;
}

export async function createDocumentFromSections(args: {
  title: string; docType?: string;
  sections: { title: string; level?: number; text: string }[];
}): Promise<string> {
  return createDocument({
    title: args.title,
    docType: args.docType,
    content: sectionsToTiptap(args.title, args.sections),
  });
}

/**
 * Explain a failed file-import request (/api/files/parse).
 * A 404 here means the deployed build is stale and lacks the route —
 * the fix is a rebuild/restart, not a different file.
 */
export function explainImportFailure(status: number, serverMessage: string | undefined, fileName: string): string {
  if (status === 404) {
    return `Import endpoint not found (404) for ${fileName}. The running app build is out of date — rebuild and restart it from the latest code (pnpm build && pnpm start), then try again.`;
  }
  if (serverMessage) return dbErrorMessage({ message: serverMessage }, `Could not read ${fileName}.`);
  return `Could not read ${fileName} (HTTP ${status}). Please try again.`;
}

export function formatDbError(
  error: { message: string; code?: string; status?: number } | null,
  fallback: string,
): string {
  return error ? dbErrorMessage(error, fallback) : fallback;
}
