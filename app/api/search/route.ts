import { z } from "zod";
import { requireAuth } from "@/lib/server-auth";
import { searchWeb, SearchNotConfiguredError } from "@/server/search";

export const runtime = "nodejs";

const Body = z.object({ query: z.string().min(2).max(300), maxResults: z.number().int().min(1).max(20).optional() });

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;
  try {
    const { query, maxResults } = Body.parse(await req.json());
    const results = await searchWeb(query, maxResults ?? 8);
    return Response.json({ results });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return Response.json({ error: "Enter a search query (at least 2 characters)." }, { status: 400 });
    }
    if (err instanceof SearchNotConfiguredError) {
      return Response.json({ error: err.message }, { status: 503 });
    }
    return Response.json({ error: err instanceof Error ? err.message : "Search failed. Please try again." }, { status: 502 });
  }
}
