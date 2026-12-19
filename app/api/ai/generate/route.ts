import { z } from "zod";
import { requireAuth } from "@/lib/server-auth";
import { aiErrorResponse } from "@/server/ai/config";
import {
  generateOutline,
  generateSectionText,
  refineDocument,
  summarizeLongText,
  verifyClaims,
} from "@/server/ai/actions";

export const runtime = "nodejs";
export const maxDuration = 180;

const Source = z.object({
  title: z.string(),
  url: z.string(),
  snippet: z.string().nullable().optional(),
});

const Body = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("outline"),
    prompt: z.string().min(1).max(4000),
    docType: z.string().min(1).max(120),
    audience: z.string().max(500).optional(),
    tone: z.string().max(120).optional(),
    length: z.string().max(200).optional(),
    customInstruction: z.string().max(2000).optional(),
    sources: z.array(Source).max(20).optional(),
  }),
  z.object({
    kind: z.literal("section"),
    docTitle: z.string().max(300),
    docType: z.string().max(120),
    sectionTitle: z.string().min(1).max(300),
    sectionSummary: z.string().max(1000).optional(),
    keyPoints: z.array(z.string()).max(20).optional(),
    prompt: z.string().max(4000),
    audience: z.string().max(500).optional(),
    tone: z.string().max(120).optional(),
    previousHeadings: z.array(z.string()).max(30).optional(),
    sources: z.array(Source).max(20).optional(),
  }),
  z.object({ kind: z.literal("refine"), documentText: z.string().min(1).max(120000), instruction: z.string().min(1).max(2000) }),
  z.object({ kind: z.literal("summarize"), text: z.string().min(1).max(300000), instruction: z.string().max(1000).optional() }),
  z.object({ kind: z.literal("intro-conclusion"), documentText: z.string().min(1).max(120000), part: z.enum(["introduction", "conclusion"]), tone: z.string().max(120).optional() }),
  z.object({ kind: z.literal("verify-claims"), draft: z.string().min(1).max(60000), sources: z.array(Source).min(1).max(20) }),
]);

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;
  try {
    const body = Body.parse(await req.json());
    switch (body.kind) {
      case "outline":
        return Response.json({ outline: await generateOutline(body) });
      case "section":
        return Response.json({ text: await generateSectionText(body) });
      case "refine":
        return Response.json({ text: await refineDocument(body.documentText, body.instruction) });
      case "summarize":
        return Response.json({ text: await summarizeLongText(body.text, body.instruction) });
      case "intro-conclusion": {
        const instruction = body.part === "introduction"
          ? "Write ONLY an introduction for this document based on its existing content. Do not repeat the whole document."
          : "Write ONLY a conclusion for this document based on its existing content. Do not repeat the whole document.";
        const text = await refineDocument(
          body.documentText,
          `${instruction} ${body.tone ? `Tone: ${body.tone}.` : ""}`.trim(),
        );
        return Response.json({ text });
      }
      case "verify-claims":
        return Response.json(await verifyClaims(body.draft, body.sources));
    }
  } catch (err) {
    if (err instanceof z.ZodError) {
      return Response.json({ error: `Invalid request: ${err.issues.map((i) => i.message).join("; ")}` }, { status: 400 });
    }
    const { status, message } = aiErrorResponse(err);
    return Response.json({ error: message }, { status });
  }
}
