import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./config";

export type DatabaseStatus = "ok" | "missing" | "unconfigured" | "unreachable";

/**
 * Classify a PostgREST probe of the `documents` table.
 * Missing migration → HTTP 404 with code PGRST205 ("Could not find the table …").
 * Existing table → anything else (200, or 401/403 for anon under RLS) means present.
 */
export function classifyTableProbe(httpStatus: number, code?: string | null): "missing" | "present" {
  if (httpStatus === 404 || code === "PGRST205") return "missing";
  return "present";
}

export async function probeDocumentsTable(): Promise<DatabaseStatus> {
  if (!isSupabaseConfigured()) return "unconfigured";
  try {
    const res = await fetch(`${supabaseUrl()}/rest/v1/documents?select=id&limit=1`, {
      headers: {
        apikey: supabaseAnonKey()!,
        Authorization: `Bearer ${supabaseAnonKey()!}`,
      },
      cache: "no-store",
    });
    let code: string | null = null;
    if (!res.ok) {
      try {
        const body = (await res.clone().json()) as { code?: string };
        code = body.code ?? null;
      } catch { /* non-JSON error body */ }
    }
    return classifyTableProbe(res.status, code) === "missing" ? "missing" : "ok";
  } catch {
    return "unreachable";
  }
}

export const MIGRATION_HINT =
  "Database tables not found. Run supabase/migrations/0001_init.sql in your Supabase project's SQL Editor, then refresh this page. See README.md.";
