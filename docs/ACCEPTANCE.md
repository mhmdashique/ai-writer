# Phase 7 — Acceptance audit

Environment: this machine has **no Docker, no Supabase CLI, and no API keys**
(Supabase URL/keys, AI provider key, search key were all absent). Per the brief,
live scenarios that need those credentials are recorded as **Blocked**, never
faked as passes. Everything verifiable without credentials was run for real:
production build, production server over HTTP, Playwright browser tests,
Vitest unit tests (including generating real DOCX/PDF files and re-parsing
them), and Lighthouse.

## Results

| # | Scenario | Result | Evidence |
|---|---|---|---|
| 1 | Login & security | **Blocked (credentials)** — `/app` protection verified | `GET /app` → `307 /login?error=not-configured` (proxy), Playwright test passes. Live login + cross-user RLS test need a Supabase project; SQL proof-test provided at `supabase/tests/rls.test.sql` ready to run. |
| 2 | Writing tools (all actions, selection-only, undo) | **Blocked (AI key)** — logic verified | Prompt-construction unit tests pass (tone/language/custom instruction included, system forbids invented facts). Selection-range replacement + Accept/Reject/Regenerate implemented in `features/editor/Editor.tsx` and `features/writing/WritingConsole.tsx`. Needs `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` in `.env.local`. |
| 3 | Document generation (letter/resume/report/proposal/story) | **Blocked (AI key + Supabase)** | Outline (Zod) → per-section generation with incremental saves to `documents`/`document_sections`/`jobs`, pause/resume implemented. Export formats verified (see #5). |
| 4 | Editor (headings/lists/tables/search-replace, accept/reject/regenerate, assistant examples) | **Partially verified** — core editing **Pass**, AI parts blocked (AI key) | CONTINUE audit: real `Editor` rendered in Chromium via a temporary harness route — mounts, typing, Heading 2/Bold/Bullet-list toggles and word count all work with zero page errors; harness removed after (route now 404). AI proposal flow still needs a live model + login to exercise end-to-end. |
| 5 | Export DOCX/PDF/TXT/MD validity | **Pass** | `tests/unit/export.test.ts`: DOCX is a ZIP re-parsed successfully by mammoth with content intact (editable); PDF starts with `%PDF-` and is non-trivial; MD/TXT contain headings/content. DOCX includes TOC field, header, footer page numbers (`server/export/docx.ts`). |
| 6 | File tools (upload formats, analyze/summarize/rewrite/translate/convert/compare/merge, invalid & oversized) | **Pass (parsers/validation)** / **Blocked (live storage)** | Validation + RTF + chunk/compare unit tests pass (magic bytes, size limit, actionable messages). Live upload needs Supabase Storage; originals-preserved design stores uploads read-only and writes results as new documents. |
| 7 | Research (real links, citations, unverified flags) | **Blocked (search key)** — citation logic **Pass** | Citation formatting unit tests pass (built only from retrieved metadata, `n.d.` when undated). Search requires `TAVILY_API_KEY` or `BRAVE_SEARCH_API_KEY`. |
| 8 | Long-form (outline→generate→regenerate→intro/conclusion→consistency) | **Blocked (AI key + Supabase)** | Flow implemented (create page + editor assistant + research outline). Chunked summarization prevents silent omission. |
| 9 | Recovery (refresh mid-edit, restore older version) | **Blocked (login required)** — implemented | localStorage recovery copy + restore banner, debounced Supabase autosave, version snapshots with pre-restore snapshot (`features/editor/Editor.tsx`). |
| 10 | Workspace (projects, recent, templates, prompts, preferences) | **Blocked (login required)** — implemented | All pages CRUD against Supabase tables with RLS. |
| 11 | Landing page (nav scrolls, services real, no forbidden buttons) | **Pass** | Playwright: all 7 service sections + how-it-works/types/formats visible, navbar anchor clicks land in viewport, zero “Open file”/“New document”/“My Editor” text. Unit test asserts content integrity. CONTINUE audit added: Services dropdown keyboard flow (arrows/Escape/focus return) and mobile menu (390px, Escape close) verified in Chromium. |
| 12 | Production (build, prod server, Lighthouse) | **Pass** | `pnpm build` ✅ (23 routes), `pnpm start` serves `/` 200, `/api/health` reports configuration honestly. Lighthouse (localhost prod): **Performance 99 · Accessibility 100 · SEO 100** (contrast failures found by Lighthouse were fixed and re-measured). |

## Automated checks (final run)

- `pnpm lint` — exit 0
- `pnpm typecheck` — exit 0 (TypeScript strict)
- `pnpm test` — 32/32 unit tests pass (blocks/serializers, DOCX/PDF/TXT/MD exporters,
  upload validation, RTF parser, chunking/compare, citations, AI prompts, landing content)
- `pnpm test:e2e` — 5/5 Playwright tests pass (landing structure, navbar scrolling,
  `/app` logged-out redirect, login page, sitemap/robots)
- `pnpm build` — succeeds, all routes generated

## Bugs found & fixed during audit

1. **Next 16 proxy signature**: `NextResponse.next(request)` threw at runtime (HTTP 500 on
   `/login`). Fixed to `NextResponse.next()` per Next 16 docs; rebuild re-verified (`/login` 200).
2. **pdfmake font access**: local-access policy initially blocked pdfmake's own bundled fonts
   (PDF export failed). Policy now allows only `pdfmake/fonts` + `standard-fonts`.
3. **Lighthouse contrast**: small red-500/emerald-600/zinc-400 labels failed WCAG AA;
   darkened to red-700/emerald-700/zinc-600(+dark zinc-400) and emerald chips to 700.
   Accessibility 96 → 100.
4. **Duplicate Link extension (CONTINUE audit)**: Tiptap StarterKit v3 already registers
   Link; the editor also added `@tiptap/extension-link` explicitly. Removed the duplicate
   (now `StarterKit.configure({ link: … })`) and dropped the unused tiptap packages.
   Verified clean in Chromium with zero page errors.

## To turn every Blocked into Pass

1. Create a hosted Supabase project, run `supabase/migrations/0001_init.sql`
   (SQL Editor or `supabase db push`), create the owner user, disable public sign-ups.
2. Copy `.env.example` → `.env.local` with Supabase URL/anon/service keys,
   `OPENAI_API_KEY` (or Anthropic), and `TAVILY_API_KEY` (or Brave).
3. `pnpm dev`, sign in at `/login`, then re-run scenarios 1–4, 6–10 in the browser
   (and `supabase/tests/rls.test.sql` against a dev database for the cross-user proof).
   Update this file from Blocked → Pass with the observed evidence.
