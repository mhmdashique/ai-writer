import { z } from "zod";
import { requireAuth, errorJson } from "@/lib/server-auth";
import { exportDocument, EXPORT_FORMATS, type ExportFormat } from "@/server/export";
import { slugify } from "@/lib/utils";
import type { JSONContent } from "@tiptap/core";

export const runtime = "nodejs";
export const maxDuration = 120;

const Body = z.object({
  content: z.custom<JSONContent>((v) => typeof v === "object" && v !== null),
  format: z.enum(["docx", "pdf", "rtf", "txt"]),
  title: z.string().max(300).default("Document"),
  documentId: z.string().uuid().optional(),
  saveToStorage: z.boolean().optional(),
});

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;
  try {
    const body = Body.parse(await req.json());
    const buffer = await exportDocument(body.content, body.format as ExportFormat, body.title);
    const meta = EXPORT_FORMATS.find((f) => f.id === body.format)!;
    const filename = `${slugify(body.title) || "document"}.${meta.ext}`;

    let storedPath: string | null = null;
    if (body.saveToStorage) {
      const path = `${auth.ctx.userId}/exports/${crypto.randomUUID()}-${filename}`;
      const { error } = await auth.ctx.supabase.storage
        .from("exports")
        .upload(path, buffer, { contentType: meta.mime, upsert: false });
      if (!error) {
        storedPath = path;
        await auth.ctx.supabase.from("files").insert({
          user_id: auth.ctx.userId,
          name: filename,
          storage_path: path,
          bucket: "exports",
          mime_type: meta.mime,
          size_bytes: buffer.byteLength,
          kind: "export",
          document_id: body.documentId ?? null,
        });
      }
    }

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": meta.mime,
        "Content-Disposition": `attachment; filename="${filename}"`,
        ...(storedPath ? { "X-Stored-Path": storedPath } : {}),
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return Response.json({ error: `Invalid export request: ${err.issues.map((i) => i.message).join("; ")}` }, { status: 400 });
    }
    return errorJson(err, "Export failed. Please try again.");
  }
}
