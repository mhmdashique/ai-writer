// Replaceable web-search interface. Only real API results are ever returned.
export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  publishedAt: string | null;
}

export class SearchNotConfiguredError extends Error {
  status = 503;
  constructor() {
    super("Web search is not configured: set TAVILY_API_KEY or BRAVE_SEARCH_API_KEY in .env.local. See README.md.");
    this.name = "SearchNotConfiguredError";
  }
}

export function isSearchConfigured(): boolean {
  return Boolean(process.env.TAVILY_API_KEY || process.env.BRAVE_SEARCH_API_KEY);
}

async function tavilySearch(query: string, maxResults: number): Promise<SearchResult[]> {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.TAVILY_API_KEY}` },
    body: JSON.stringify({ query, max_results: maxResults, include_answer: false, search_depth: "basic" }),
  });
  if (!res.ok) throw new Error(`Tavily search failed (${res.status}). Check TAVILY_API_KEY.`);
  const data = (await res.json()) as {
    results?: { title?: string; url?: string; content?: string; published_date?: string }[];
  };
  return (data.results ?? [])
    .filter((r) => r.title && r.url)
    .map((r) => ({
      title: r.title!,
      url: r.url!,
      snippet: (r.content ?? "").slice(0, 1200),
      publishedAt: r.published_date ?? null,
    }));
}

async function braveSearch(query: string, maxResults: number): Promise<SearchResult[]> {
  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.searchParams.set("q", query);
  url.searchParams.set("count", String(maxResults));
  const res = await fetch(url, {
    headers: { "X-Subscription-Token": process.env.BRAVE_SEARCH_API_KEY!, Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Brave search failed (${res.status}). Check BRAVE_SEARCH_API_KEY.`);
  const data = (await res.json()) as {
    web?: { results?: { title?: string; url?: string; description?: string; age?: string }[] };
  };
  return (data.web?.results ?? [])
    .filter((r) => r.title && r.url)
    .map((r) => ({
      title: r.title!,
      url: r.url!,
      snippet: (r.description ?? "").slice(0, 1200),
      publishedAt: r.age ?? null,
    }));
}

export async function searchWeb(query: string, maxResults = 8): Promise<SearchResult[]> {
  if (!query.trim()) throw new Error("Enter a search query.");
  if (process.env.TAVILY_API_KEY) return tavilySearch(query, maxResults);
  if (process.env.BRAVE_SEARCH_API_KEY) return braveSearch(query, maxResults);
  throw new SearchNotConfiguredError();
}
