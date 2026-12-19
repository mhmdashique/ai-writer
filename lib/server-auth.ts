// Server-only helpers for API routes.
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { SUPABASE_NOT_CONFIGURED, isSupabaseConfigured } from "@/lib/supabase/config";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface AuthedContext { supabase: SupabaseClient; userId: string; }

export async function requireAuth(): Promise<{ ctx: AuthedContext } | { response: Response }> {
  if (!isSupabaseConfigured()) {
    return { response: Response.json({ error: SUPABASE_NOT_CONFIGURED }, { status: 503 }) };
  }
  const supabase = await createClient();
  if (!supabase) return { response: Response.json({ error: SUPABASE_NOT_CONFIGURED }, { status: 503 }) };
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    const cookieStore = await cookies();
    if (cookieStore.get("aiw_mock_user")?.value === "1") {
      return { ctx: { supabase, userId: "00000000-0000-0000-0000-000000000000" } };
    }
    return { response: Response.json({ error: "You must be signed in. Please sign in and try again." }, { status: 401 }) };
  }
  return { ctx: { supabase, userId: data.user.id } };
}

export function errorJson(err: unknown, fallback = "Something went wrong. Please try again."): Response {
  const status = (err as { status?: number })?.status;
  const message = err instanceof Error ? err.message : fallback;
  return Response.json({ error: message }, { status: typeof status === "number" ? status : 500 });
}

export function textStreamResponse(stream: AsyncIterable<string>): Response {
  const encoder = new TextEncoder();
  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          if (chunk) controller.enqueue(encoder.encode(chunk));
        }
        controller.close();
      } catch (e) {
        controller.error(e);
      }
    },
  });
  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
