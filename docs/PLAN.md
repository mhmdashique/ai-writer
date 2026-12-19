# AI Writer — Technical Plan (Phase 0)

## 1. Existing codebase inspection
- The project directory was **empty** (no existing app, no "My Editor" code present to extend).
- Toolchain found: Node 22.20.0, npm 11.x, pnpm 10.28.1, Git 2.46.
- **Not present:** Docker, Supabase CLI, and any API keys (Supabase URL/anon/service keys, AI provider key, search key).
- Consequence: a new project was scaffolded with the exact stack from the brief.
Local Supabase (via Docker) cannot run on this machine until Docker + the Supabase CLI are installed;
the app is therefore built to run against a **hosted** Supabase project via `.env`, and the local
migration files still apply cleanly with `supabase db push`. Live AI/search verification is blocked
until keys are provided — everything that needs a key returns a clear, actionable configuration
error. No fake/mock AI output is ever generated.

## 2. Stack decisions (verified against installed package docs, Next.js 16.5.2)
- **Next.js 16.5.2** App Router, TypeScript strict. Note v16 conventions: `proxy.ts` replaces
  `middleware.ts`; route `params`/`searchParams` are Promises; metadata/sitemap/robots file conventions unchanged.
- **Tailwind CSS v4** (`@tailwindcss/postcss`) + hand-rolled shadcn-style components (cva variants),
  Lucide icons, Inter via `next/font/google`.
- **Editor:** Tiptap 3 (`@tiptap/react`, StarterKit, Link, Table family, Placeholder, CharacterCount).
- **AI:** Vercel AI SDK v7 (`ai`, `@ai-sdk/openai`, `@ai-sdk/anthropic`). Provider/model are env-driven
  (`AI_PROVIDER=openai|anthropic`, `AI_MODEL`), keys server-only. `streamText` for short actions,
  `generateObject` (Zod schemas) for outlines/research planning, `generateText` for section/merge jobs.
  AI SDK v7 deprecates `result.toTextStreamResponse()` — we stream `result.textStream` manually.
- **Search:** replaceable interface in `server/search/` — Tavily (`TAVILY_API_KEY`) or Brave
  (`BRAVE_SEARCH_API_KEY`). Results are the *only* source of citations; nothing is invented.
- **Parsing:** `unpdf` (PDF text), `mammoth` (DOCX text/HTML), `marked` (Markdown), built-in RTF extractor.
- **Export:** `docx` (editable DOCX, real TOC field, header/footer with `PageNumber.CURRENT`),
  `pdfmake` (serverless-safe PDF with page numbers), hand-written Markdown/TXT serializers.
  All four exporters share one Tiptap-JSON → block-model converter (`lib/tiptap/blocks.ts`) so layout is consistent.
- **Testing:** Vitest (unit), Playwright (e2e smoke), SQL-level RLS tests documented for the hosted/local DB.

## 3. Supabase design
Extensions: `pgcrypto` (uuid), `vector` (pgvector).
Tables (all: `id uuid PK`, `user_id uuid → auth.users`, `created_at`, `updated_at`; RLS on, owner-only policies):
- `projects` — folders/projects (name, description, color)
- `documents` — title, doc_type, content JSONB (Tiptap), project_id, status, outline JSONB
- `document_sections` — document_id, parent_id, title, order_index, content JSONB, status
- `document_versions` — document_id, label, content JSONB, author_note
- `files` — name, storage_path, bucket, mime_type, size_bytes, kind (upload|export), extracted_text, document_id
- `templates` — name, doc_type, content JSONB/outline, description
- `saved_prompts` — name, operation, instruction, options JSONB
- `user_preferences` — key/value JSONB singleton per user (user_id unique)
- `research_sources` — query, title, url, snippet, published_at, fetched_at
- `research_notes` — source_id, note, summary
- `citations` — document_id/source_id, style, formatted_text, verified boolean
- `document_chunks` — document/file ref, chunk_index, text, embedding vector(1536) nullable
- `jobs` — type, status, progress, result JSONB, error (polled + Realtime-ready)
Storage buckets (private): `uploads`, `exports`. Paths prefixed with `{user_id}/…`; storage policies enforce ownership.
`updated_at` maintained by trigger. Realtime enabled on `jobs` and `documents`.

### Long-running jobs
Short AI actions stream directly. Long work (whole-document generation, full-file translation,
merging) is split into steps: outline → one section per request, each step saved to
`document_sections`/`documents` and a `jobs` row with progress. The client drives the steps and
polls job progress, so a timeout never loses completed sections and work can resume.

## 4. Routes
- `/` public landing page (Phase 6), `/login`, `/sitemap.xml`, `/robots.txt`
- `/app` My Documents (protected), `/app/writing`, `/app/documents/new`, `/app/documents/[id]` (editor),
  `/app/templates`, `/app/projects`, `/app/recent`, `/app/files`, `/app/research`, `/app/preferences`
- API (auth-required, server-only keys): `/api/ai/action` (streaming writing ops),
  `/api/ai/assistant`, `/api/ai/outline`, `/api/ai/section`, `/api/ai/research`,
  `/api/files/parse`, `/api/export`, `/api/health`

## 5. Editor integration
Tiptap JSON is the single document model. AI actions operate on the current selection
(sentence/paragraph/section = ProseMirror selection), stream a proposal, and render an
original-vs-revised diff with Accept / Reject / Regenerate. Accept replaces only the selection.
Autosave debounces to Supabase `documents.content`; a `localStorage` recovery copy is written on
every change so a crash/refresh restores text even before the server save lands. Version snapshots
are explicit + automatic on generation/import.

## 6. Limitations & compatibility
- Serverless request time limits: mitigated by chunked, resumable generation (above).
- PDF export via pdfmake cannot embed arbitrary images/tables perfectly; tables and headings are
  supported, images from the web editor are exported as captions (documented, not faked).
- RTF extraction is best-effort (text + paragraphs); complex RTF objects are dropped with a notice.
- Embeddings require an OpenAI key; without one, chunks are stored without vectors and semantic
  search is unavailable (keyword fallback in UI).

## 7. Testing strategy
- Unit (Vitest): Tiptap→blocks, MD/TXT serializers, DOCX zip validity, PDF header/validity, RTF parser,
  chunking, word-diff compare, citation formatting, AI prompt construction, upload validation.
- E2E (Playwright): landing page integrity (no forbidden buttons, all sections/links), login/config states,
  `/app` protection.
- DB: RLS policy tests as SQL in `supabase/tests/` to run against local/hosted Supabase.
- Export validation: generated DOCX re-parsed with mammoth; PDF checked for `%PDF` header + non-trivial size.
