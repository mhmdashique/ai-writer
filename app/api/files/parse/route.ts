import { requireAuth, errorJson } from "@/lib/server-auth";
import { parseFile, UploadValidationError } from "@/server/files/parse";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "No file received. Choose a file and try again." }, { status: 400 });
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parseFile(buffer, file.name);
    return Response.json({
      format: parsed.format,
      text: parsed.text,
      pages: parsed.pages ?? null,
      warnings: parsed.warnings,
      name: file.name,
      size: file.size,
      mimeType: file.type || null,
    });
  } catch (err) {
    if (err instanceof UploadValidationError) {
      return Response.json({ error: err.message }, { status: 400 });
    }
    return errorJson(err, "Could not read this file. It may be corrupted or in an unsupported format.");
  }
}
