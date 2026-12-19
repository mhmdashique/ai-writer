import { z } from "zod";
import { requireAuth } from "@/lib/server-auth";
import { aiErrorResponse } from "@/server/ai/config";
import { runAssistant } from "@/server/ai/actions";
import { isReportRequest } from "@/server/ai/prompts";

export const runtime = "nodejs";
export const maxDuration = 120;

const Body = z.object({
  instruction: z.string().min(1).max(2000),
  documentText: z.string().max(120000).default(""),
  selection: z.string().max(30000).optional(),
});

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;
  try {
    const body = Body.parse(await req.json());
    const result = await runAssistant(body.instruction, body.documentText, body.selection);
    return Response.json({ result, isReport: !body.selection?.trim() && isReportRequest(body.instruction) });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return Response.json({ error: `Invalid request: ${err.issues.map((i) => i.message).join("; ")}` }, { status: 400 });
    }
    const { status, message } = aiErrorResponse(err);
    return Response.json({ error: message }, { status });
  }
}
