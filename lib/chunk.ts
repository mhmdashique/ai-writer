/** Split long text into overlapping chunks for context/embedding (nothing is dropped). */
export function chunkText(text: string, opts?: { maxChars?: number; overlap?: number }): string[] {
  const max = opts?.maxChars ?? 1800;
  const overlap = opts?.overlap ?? 200;
  const clean = text.replace(/\s+\n/g, "\n").trim();
  if (!clean) return [];
  if (clean.length <= max) return [clean];

  const chunks: string[] = [];
  const paragraphs = clean.split(/\n{2,}/);
  let current = "";
  const push = () => { if (current.trim()) chunks.push(current.trim()); };

  for (const p of paragraphs) {
    if (p.length > max) {
      push(); current = "";
      for (let i = 0; i < p.length; i += max - overlap) {
        chunks.push(p.slice(i, i + max).trim());
      }
      continue;
    }
    if (current && current.length + p.length + 2 > max) {
      push();
      current = overlap > 0 ? current.slice(-overlap) + "\n\n" + p : p;
    } else {
      current = current ? current + "\n\n" + p : p;
    }
  }
  push();
  return chunks.filter(Boolean);
}

/** Word-level diff summary used by file compare. Returns unified-ish lines. */
export function compareTexts(a: string, b: string): { added: string[]; removed: string[]; changed: boolean } {
  const aLines = a.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const bLines = b.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const aSet = new Set(aLines);
  const bSet = new Set(bLines);
  const added = bLines.filter((l) => !aSet.has(l));
  const removed = aLines.filter((l) => !bSet.has(l));
  return { added, removed, changed: added.length > 0 || removed.length > 0 };
}
