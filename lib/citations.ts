export type CitationStyle = "APA" | "MLA" | "Chicago" | "IEEE";

export interface SourceLike {
  title: string;
  url: string;
  snippet?: string | null;
  publishedAt?: string | null;
  author?: string | null;
}

function hostname(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}
function yearOf(source: SourceLike): string {
  if (source.publishedAt) {
    const y = new Date(source.publishedAt).getFullYear();
    if (!Number.isNaN(y)) return String(y);
  }
  return "n.d.";
}

/**
 * Format a citation ONLY from retrieved source metadata.
 * Never invents authors/dates: missing fields are shown as unknown markers.
 */
export function formatCitation(source: SourceLike, style: CitationStyle): string {
  const title = source.title?.trim() || hostname(source.url);
  const host = hostname(source.url);
  const year = yearOf(source);
  const author = source.author?.trim();
  switch (style) {
    case "APA":
      return `${author ? author + " " : ""}(${year}). ${title}. ${host}. ${source.url}`;
    case "MLA":
      return `${author ? author + ". " : ""}“${title}.” ${host}, ${year}, ${source.url}.`;
    case "Chicago":
      return `${author ? author + ". " : ""}“${title}.” ${host}. ${year}. ${source.url}`;
    case "IEEE":
      return `${author ? author + ", " : ""}“${title},” ${host}, ${year}. [Online]. Available: ${source.url}`;
  }
}
