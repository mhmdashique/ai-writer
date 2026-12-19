import { isSupabaseConfigured } from "@/lib/supabase/config";
import { probeDocumentsTable } from "@/lib/supabase/probe";
import { isAiConfigured } from "@/server/ai/config";
import { isSearchConfigured } from "@/server/search";

export const dynamic = "force-dynamic";

export async function GET() {
  const database = await probeDocumentsTable();
  return Response.json({
    ok: true,
    supabase: isSupabaseConfigured(),
    database,
    ai: isAiConfigured(),
    search: isSearchConfigured(),
  });
}
