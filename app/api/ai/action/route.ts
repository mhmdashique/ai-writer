import { z } from "zod";
import { requireAuth, errorJson, textStreamResponse } from "@/lib/server-auth";
import { aiErrorResponse } from "@/server/ai/config";
import { runWritingAction, streamWritingAction } from "@/server/ai/actions";
import { OPERATIONS, type WritingOperation } from "@/lib/ai-operations";

export const runtime = "nodejs";
export const maxDuration = 120;

const Body = z.object({
  operation: z.enum(OPERATIONS.map((o) => o.id) as [WritingOperation, ...WritingOperation[]]),
  text: z.string().min(1).max(60000),
  tone: z.string().max(60).optional(),
  targetLanguage: z.string().max(60).optional(),
  customInstruction: z.string().max(2000).optional(),
  context: z.string().max(8000).optional(),
  stream: z.boolean().optional(),
});

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;
  try {
    const body = Body.parse(await req.json());
    const opts = {
      tone: body.tone,
      targetLanguage: body.targetLanguage,
      customInstruction: body.customInstruction,
      context: body.context,
    };
    if (body.stream) {
      const result = streamWritingAction(body.operation, body.text, opts);
      return textStreamResponse(result.textStream);
    }
    const result = await runWritingAction(body.operation, body.text, opts);
    return Response.json({ result });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return Response.json({ error: `Invalid request: ${err.issues.map((i) => i.message).join("; ")}` }, { status: 400 });
    }
    const { status, message } = aiErrorResponse(err);
    return status === 503 ? Response.json({ error: message }, { status }) : errorJson(err, message);
  }
}
