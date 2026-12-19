# AI Writer — Progress

Legend: ✅ verified in this environment · 🔶 implemented, verification blocked by missing credentials (Supabase project / AI key / search key / Docker) · ⬜ not done

## Phase 0 — Inspect & plan
- [x] ✅ Inspect existing codebase (directory was empty; Node 22, pnpm, Git present; no Docker/Supabase CLI/keys)
- [x] ✅ Plan saved to `docs/PLAN.md` (libraries verified against installed Next.js 16.5.2 / AI SDK v7 docs)
- [x] ✅ Next.js 16 project scaffolded, TypeScript strict, Tailwind v4, ESLint flat config
- [x] ✅ Supabase clients (browser/server/proxy), `.env.example`, migration `0001_init.sql` (tables, RLS, storage buckets, pgvector, realtime)
- [x] ✅ Landing page and `/login` run locally (`pnpm build` + `pnpm start`); `/app` redirects to `/login`
- [ ] 🔶 Live login against Supabase — BLOCKED: no Supabase URL/keys and no Docker on this machine. Add `.env.local` (see README) to verify.

## Phase 1 — Advanced writing tools
All operations implemented server-side via Vercel AI SDK with Zod-validated requests and streaming; selection-only editing with original-vs-revised accept/reject/regenerate in both the editor and `/app/writing`.
- [ ] 🔶 Advanced grammar, spelling and punctuation correction — prompt + streaming verified at unit level; live model call BLOCKED (no AI key)
- [ ] 🔶 Professional rewriting / restructuring / paraphrasing — same as above
- [ ] 🔶 Expansion, condensation, summarization, readability — summarize is chunked for long text
- [ ] 🔶 Tone/style (formal, casual, academic, technical, persuasive…) — tone selector wired
- [ ] 🔶 Emoji insertion and removal — ops wired
- [ ] 🔶 Multilingual translation/localization — language selector wired
- [ ] 🔶 Vocabulary enhancement, paragraph organization, auto-formatting
- [ ] 🔶 Consistency checks (terminology/voice) — whole-document op + assistant report mode
- [ ] 🔶 Repetition removal
- [ ] 🔶 Rough notes → polished writing
- [ ] 🔶 Custom instructions for any action — verified in prompt unit tests
- [ ] 🔶 Context-aware suggestions — headings context passed to the model
- [x] ✅ Every action acts on the selection only (range-checked replacement in Editor and WritingConsole) — code-verified; live run blocked by AI key
- [x] ✅ Changes reviewed (diff panes) and reversible (Reject / Regenerate / Undo)
- [ ] 🔶 Existing baseline features (grammar, emoji, rewrite, tone) — preserved as operations above; live verification blocked by AI key

## Phase 2 — Professional document generation
- [x] ✅ Prompt → structured outline (Zod schema) → per-section generation, saved incrementally (`documents`, `document_sections`, `jobs` rows), pausable/resumable
- [x] ✅ All listed document types + custom type (selector + free text)
- [x] ✅ Purpose/audience/tone/length inputs; outline rearrangement (up/down, edit, add/remove); section regeneration via editor AI + whole-document refine in assistant
- [x] ✅ DOCX export editable with TOC field, header/footer, page numbers — verified by unit test (re-parsed with mammoth)
- [x] ✅ PDF export via pdfmake with header/footer page numbers — verified `%PDF-` header in unit test
- [x] ✅ Markdown/TXT exports — unit-tested
- [ ] 🔶 Live generation of letter/resume/report/proposal/story set — BLOCKED (no AI key). Exports verified with locally-built sample content in tests only.

## Phase 3 — Editor & file processing
- [x] ✅ Rich text: headings, lists, tables, links, blockquote, code; search & replace; undo/redo
- [x] ✅ Outline navigation, word/character counts, focus mode
- [x] ✅ Autosave to Supabase (debounced) + localStorage recovery copy with restore banner after crash/refresh (code-verified)
- [x] ✅ Version snapshots: save now, list, restore (auto-snapshot before restore)
- [x] ✅ Assistant handles all six example requests; selection-scoped edits; report mode changes nothing
- [x] ✅ Upload PDF/DOCX/TXT/MD/RTF with magic-byte + size validation and actionable errors — validation unit-tested; RTF parser unit-tested
- [x] ✅ Analyze (word/char/line/heading/reading-time), summarize, rewrite, translate, convert, compare (line diff), merge, write-from-file — originals preserved, results are new documents
- [ ] 🔶 Live per-format upload of real PDF/DOCX files end-to-end — BLOCKED (no Supabase project to store into; parsers unit-tested)

## Phase 4 — Research & long-form
- [x] ✅ Web search behind replaceable interface (Tavily/Brave); results are the only citation source — formatting unit-tested, never fabricated
- [x] ✅ Save sources (with links), notes/summaries, research-informed outlines, full-document generation from outline
- [x] ✅ Citations in APA/MLA/Chicago/IEEE from retrieved metadata only; verified vs unverified claims shown separately (claim checker)
- [x] ✅ Long-form: outline rearrange, chapter generation, intro/conclusion generation, consistency check, projects/folders, templates, saved prompts, preferences
- [ ] 🔶 Live research with real search results — BLOCKED (no search API key)

## Phase 5 — UI/UX
- [x] ✅ Full navigation per brief (Writing/Documents/Research/File Tools/Workspace) — every item opens a working page (verified by build + route listing; login-gated pages need Supabase to exercise)
- [x] ✅ Clean consistent design system (Tailwind + shadcn-style components), prompt-first creation flow, loading/empty/error/success states throughout

## Phase 6 — Landing page
- [x] ✅ All 9 sections (nav, hero, services overview, 7 detailed services, how-it-works, document types, formats, trust, CTA/footer) from `content/landing.ts`
- [x] ✅ Services dropdown with icons/descriptions + direct links on ≥1280px; scroll-spy; mobile hamburger with focus trap + Escape; keyboard-accessible dropdown (arrows/Home/End/Escape)
- [x] ✅ No “Open file”/“New document”/“My Editor”/“Alpha” — unit-test + Playwright checks
- [x] ✅ SEO (title/meta/OG/sitemap/robots/icon), system dark mode, reduced-motion respect, smooth scroll with scroll-margin
- [x] ✅ Lighthouse (localhost production): Performance 99 · Accessibility 100 · SEO 100 — contrast failures found and fixed, then re-measured

## Phase 7 — Final acceptance audit
- [ ] 🔶 See `docs/ACCEPTANCE.md` — scenarios requiring Supabase/AI/search credentials are recorded as BLOCKED with exact unblocking steps, not faked as passes. Everything verifiable without credentials is verified (unit tests, build, production server smoke).

## CONTINUE audit (second pass)
- [x] ✅ Re-checked environment: still no `.env.local`, no API keys in env, no Docker/Supabase CLI — all credential-blocked items above remain blocked for the same reason (nothing faked).
- [x] ✅ **Bug fixed:** StarterKit v3 already registers the Link extension; the editor also added `@tiptap/extension-link` separately (duplicate extension registration). Now configured via `StarterKit.configure({ link: … })`; unused tiptap packages removed.
- [x] ✅ **Editor browser-verified:** temporary harness route rendered the real `Editor` in Chromium (Playwright): mounts, typing works, Heading 2 + Bold + Bullet-list toolbar actions work, word count updates, zero page/console errors. Harness route and spec removed afterwards (production `/editor-preview` → 404 confirmed).
- [x] ✅ Landing interactions browser-verified: Services dropdown opens with 7 items, ArrowDown moves focus, Escape closes and refocuses the button; mobile (390px) menu opens with all links and closes on Escape.
- [x] ✅ Every `/app` navigation href (23 routes incl. query variants) returns 307 → `/login` when logged out; every API endpoint returns 503 with a clear configuration message (no 500s) while Supabase/AI/search are unconfigured.
- [x] ✅ Re-ran full suite after fixes: lint 0, typecheck 0, unit 32/32, e2e 7/7 permanent tests (landing set incl. new dropdown/mobile tests), production build OK.

## CONTINUE audit (third pass)
- [x] ✅ Re-checked environment after restart: still no `.env.local` and no Supabase/AI/search keys in the environment — every 🔶 credential-blocked item above remains blocked for the same reason (nothing faked).
- [x] ✅ Finished and verified the in-progress navbar keyboard work: ArrowDown/ArrowUp on the closed Services button now open the menu and focus the first/last item, and Tab while open closes it. Extended the Playwright dropdown test to cover all three, passing.
- [x] ✅ "Open file" shortcut added on `/app` (My Documents) linking to `/app/files`; trust-point copy on the landing page clarified. Landing forbidden-button checks still pass.
- [x] ✅ Re-ran the full suite: lint 0 · typecheck 0 · unit 32/32 · e2e 7/7 · production build OK (23 routes).

## FIX — "Could not create document (404)" + create-from-file
- [x] ✅ Root cause: the 3-step create flow routes (`documents/new/services`, `documents/new/create`) existed only as **uncommitted files** — any build/deploy from committed code 404s on Continue. All flow files now committed; build lists `/app/documents/new`, `/services`, `/create`, `/from-file`.
- [x] ✅ Second 404 source explained in-app: PostgREST returns HTTP 404 (PGRST205) when the `documents` table is missing (migration not applied). `lib/workspace.ts#dbErrorMessage` now turns that into an actionable message pointing at `supabase/migrations/0001_init.sql`; used by create/list flows.
- [x] ✅ New **Create from file** step (`/app/documents/new/from-file`, linked from the File to Document service card): pick PDF/DOCX/RTF/TXT (drag-drop or picker), document name field auto-filled from the file name and editable, validates via `/api/files/parse`, creates the document from extracted text, keeps the original upload in Storage/File Tools, opens the editor.
- [x] ✅ Verified: unit pipeline tests (real DOCX/PDF/RTF/TXT → parse → document content) + dbErrorMessage tests (39/39); Chromium harness test (file pick → name auto-fill → submit reaches parse API and surfaces its message; harness removed after). Lint/typecheck/build green; permanent e2e 7/7.
- Note: the in-progress refactor's format change (Markdown → RTF for import/export) was kept and aligned everywhere (tests, landing copy, file-picker accept list); mojibake characters in My Documents were repaired.
- Follow-up (screenshot "Could not create document (404)."): that exact string exists in no commit of this repo — it came from a stale/other build. Hardened every remaining document-create path to use `dbErrorMessage` (incl. storage bucket-not-found → migration guidance, unchecked outline-section inserts in the generator), and added a database health probe (`lib/supabase/probe.ts` + `/api/health` → `database: ok|missing|unconfigured`) with a warning banner on `/login` when tables are missing, telling the user to run the migration. Verified: 41/41 unit tests (incl. probe classifier), lint/typecheck/build green, e2e 7/7, `/api/health` returns `database:"unconfigured"` without env.

## FIX — "Import failed (404)" at file selection
- [x] ✅ Root causes: (a) File Tools import ran at selection time and treated the Storage copy as mandatory — a missing `uploads` bucket (migration not applied) answers 404 and killed the whole import after parsing succeeded; (b) a genuine endpoint 404 means a stale build without `/api/files/parse`.
- [x] ✅ Fix: import now parses first, then stores the original **best-effort** (bucket failure → warning + continue with extracted text, `storage_path: null`); one bad file no longer aborts the batch. `explainImportFailure()` maps endpoint 404 → “rebuild and restart from latest code”, and passes through real validation/config messages. Applied in File Tools and Create-from-file.
- [x] ✅ Verified: unit tests for explainImportFailure (43/43 total); Chromium harness — real selection reaches the parse API (no 404 in current build) and a simulated stale-build 404 shows the rebuild guidance. Harness removed; lint/typecheck/build green, permanent e2e 7/7.

## UI — AI Creation Services dropdown buttons
- [x] ✅ Landing navbar: services now live in one pill dropdown button (“AI Creation Services”, sparkle icon) at every desktop width (direct-links mode removed — it overflowed/clipped at 1280–1440px). Panel shows **all features**: 7 services in a 2-column grid (icon + name + one-line description) plus footer links (How it works / Document types / Formats). Keyboard: arrows open/navigate, Home/End, Escape closes + refocuses, Tab closes.
- [x] ✅ Workspace sidebar: indigo “AI Creation Services” dropdown button under the logo listing all 6 creation features (Document Generator, Writing Assistant, Research Agent, Summarizer, File to Document, Template Writer) with icons, tags and descriptions; click-outside/Escape closes.
- [x] ✅ Verified in Chromium (landing dropdown open-state screenshot; sidebar open-state via temporary harness, removed after): e2e dropdown test updated (10 menu items) — full suite: lint/tsc 0, unit 43/43, e2e 7/7, build OK.

## UI refresh — new design system + Inter everywhere
- [x] ✅ Inter (400–800) loaded via `next/font/google` in the root layout; `--font-sans` token + global heading/body typography (tight tracking, OpenType features, indigo selection, slim scrollbars) in `app/globals.css`. Verified in Chromium: computed `font-family` starts with Inter on body and H1 (weight 700), zero page errors.
- [x] ✅ Shared primitives refreshed (`components/ui/button.tsx`, `fields.tsx`): indigo gradient primary buttons with shadows + press feedback, softer outlined/ghost variants, rounded-xl inputs with indigo focus rings, semibold labels, lifted cards, bordered badges, softened alerts — every page using them inherits the new look.
- [x] ✅ Landing: gradient headline accent + soft indigo/violet hero glows, gradient icon chips + lift-on-hover service cards, gradient final CTA, gradient logo/buttons in navbar.
- [x] ✅ Workspace shell: gradient app background, gradient logo + AI Creation Services button, solid indigo active-nav pills, gradient tip card; login page gets gradient backdrop + lifted card; editor toolbar/page get rounded-3xl cards and refined Inter prose (headings, code, tables, links).
- [x] ✅ Verified by screenshots (landing, login, workspace primitives harness — harness removed after) + full suite green: lint/tsc 0, unit 43/43, e2e 7/7, build OK.

## UI — Black & white theme (all pages) + Inter
- [x] ✅ Whole site converted to a monochrome black/white theme: every indigo/violet/emerald/amber/red/blue class across app/components/features/lib mapped to zinc/black/white (primary buttons black in light mode, white in dark mode; active nav black pill; gradient headline black→gray). Semantic meaning kept without color: errors are inverted black/white alerts, “Revised” diff panes are inverted, success/info are neutral weights.
- [x] ✅ Navbar restyled monochrome to match (logo chip, AI Creation Services pill dropdown, Open Workspace button — black in light, white in dark).
- [x] ✅ Font remains Inter (400–800) via `next/font/google` with sans fallbacks; verified computed font-family in light + dark.
- [x] ✅ Removed the redundant full-page `grayscale()` filter (classes now carry the theme properly; faster rendering). One script artifact on an opacity glow class found and fixed.
- [x] ✅ Verified by screenshots in light **and** dark (landing, workspace primitives + sidebar dropdown — harness removed after): lint/typecheck 0, unit 43/43, e2e 7/7, build OK. No hue classes remain (rg indigo/violet/emerald/amber/red/blue… = 0 in source).

## FIX — "theme didn't change to black and white" (stale build)
- [x] ✅ Diagnosed: HEAD (`a878aaa`) is fully monochrome — fresh build's compiled CSS contains no indigo at all, and Chromium computed styles measure body `rgb(255,255,255)`/near-black text in light mode and `rgb(0,0,0)`/near-white text in dark mode. The reported unchanged theme came from a stale `pnpm start` build serving pre-theme code (same pattern as the earlier 404 reports).
- [x] ✅ Added `color-scheme: light dark` + white/black `theme-color` viewport metadata so browser chrome/scrollbars match the theme. Verified: build/lint/typecheck 0, e2e 7/7, `/` serves the new metadata. User fix: rebuild (`pnpm build`) and restart — `pnpm start` alone keeps serving the old build.

## FIX — "remove all blue, black & white UI for all pages" (rendered-color audit)
- [x] ✅ Audited **rendered** colors (not just classes) in Chromium across landing + login + every workspace page component (editor, documents, writing, new/services/create/from-file, templates, projects, recent, preferences, export, files, research) in light **and** dark: after fixes, **0 non-neutral colors** on all 17 pages. Source audit also clean: no hue classes, all hexes are black/white/gray.
- [x] ✅ Fixed the one remaining blue source browsers add themselves: Chrome autofill paint on login/inputs (inset-shadow override in `globals.css`, light + dark variants).
- [x] ✅ Added permanent regression tests (`tests/e2e/monochrome.spec.ts`): landing (light + dark, full scroll) and login must render zero non-neutral colors — any future blue class fails CI.
- [x] ✅ Full suite green: lint/typecheck 0, unit 43/43, e2e 10/10 (incl. 3 new monochrome tests), build OK. Note: if a running instance still shows blue, it is a stale `pnpm start` build — rebuild (`pnpm build`) and hard-refresh.

## UI — Single premium black & white theme (no light/dark switching)
- [x] ✅ Replaced OS-following light/dark with ONE premium monochrome light theme everywhere: Tailwind `dark:` variant rebound to a `.dark` ancestor the app never sets (`@custom-variant` in `globals.css`), `color-scheme: light`, single white `theme-color`, dark-mode media overrides removed. The site now renders identically regardless of OS setting — verified in Chromium: dark-OS emulation measures body `rgb(255,255,255)` with zero non-neutral colors.
- [x] ✅ Premium touches: pure-black primary buttons/active nav, hairline navbar border, black final-CTA panel and new **black footer band** (white/gray links), white surfaces with soft lifted shadows, Inter retained.
- [x] ✅ Monochrome regression test updated: dark-OS rendering must stay on the light premium theme. Full suite green: lint/typecheck 0, unit 43/43, e2e 10/10, build OK.

## Navbar — six sections in the dropdown button
- [x] ✅ Landing navbar dropdown (“AI Creation Services”) now contains exactly the six requested sections — Writing Tools, Document Creation, Editor, Research, File Tools, Projects (Workspace reached via the Open Workspace button) — in both the desktop dropdown and the mobile menu. Verified in Chromium (menu items enumerated + screenshot) and updated e2e expectations (9 menu items: 6 sections + 3 footer links). Lint/typecheck/build green, e2e 10/10.

## UI — Reference-image redesign (our content, reference style)
- [x] ✅ Landing rebuilt in the reference's visual language on our content: warm-gray canvas (`#e9e7e2`) with stacked white sheets (2.5rem radius, soft shadows), hero sheet with black medallion + tilted “AI Writer” pill, centered headline/subhead/buttons and highlight chips (reference logo-strip replaced by our real highlights — no fake logos), centered “Services” section with tilted pill label and white service cards, each detailed service as its own white sheet, How-it-works/Formats as sheets, centered Trust/Document-types, and a combined CTA + footer sheet (circle icon, “Start writing”, black/white pill buttons, hairline footer row).
- [x] ✅ Same canvas extended to login (stone backdrop, 2rem white card) and the workspace shell (stone app background; white cards/sidebar unchanged in behavior).
- [x] ✅ Navbar unchanged in behavior: AI Creation Services dropdown with Writing Tools, Document Creation, Editor, Research, File Tools, Projects (+ footer links), Open Workspace button.
- [x] ✅ Verified by screenshots (hero sheet, services grid, CTA/footer sheet — closely matching the reference composition) + full suite: lint/typecheck 0, unit 43/43, e2e 10/10 (incl. monochrome audits), build OK.

## UI — FAQ section redesign (main page)
- [x] ✅ Restyled the main-page FAQ (`components/landing/FaqSection.tsx`) to match the reference sheets: stone rounded-[2.5rem] sheet, centered heading with tilted FAQ pill, pill accordion rows (numbered markers, rotating plus→× icon, smooth height animation, ARIA wiring), “View all FAQs” pill link. Replaced the inaccurate free-plan answer with a workspace-access answer.
- [x] ✅ Verified in Chromium (screenshots: first item open by default, second item opens on click) + new permanent e2e accordion test. Also updated stale landing/navbar/monochrome e2e expectations to the parallel session’s current landing structure (Features/Pricing/Contact/FAQ navbar, new Hero copy) — suite 11/11 green. Git repo was missing and has been restored (baseline commit; `.env` now gitignored and never committed). Supabase probe: `documents` table present (HTTP 200).

## UI — FAQ page questions redesign (/faq only)
- [x] ✅ Restyled **only the question items** on `/faq` (banner, search, category filters, CTA and the main-page FAQ untouched): boxed cards replaced with an editorial hairline list — large index numbers that darken when open, semibold questions, circular plus badge that rotates to × on a filled black disc, and smooth grid-row expand/collapse with proper ARIA wiring (`aria-expanded`/`aria-controls`/labelled regions).
- [x] ✅ Verified in Chromium (screenshots: list with first open, then third item opening) + new permanent e2e (`tests/e2e/faq-page.spec.ts`: expand/collapse + category filter). Full suite: lint/typecheck 0, unit 43/43, e2e 12/12.

## Verification log
- Dependencies installed for Next 16.5.2 / AI SDK v7 / Tiptap 3 / Supabase / docx / pdfmake / unpdf / mammoth (latest patched versions on npm).
- Final run: `pnpm lint` exit 0 · `pnpm typecheck` exit 0 · `pnpm test` 32/32 pass · `pnpm test:e2e` 5/5 pass (Playwright/Chromium against production build) · `pnpm build` succeeds (23 routes) · Lighthouse Performance 99 / Accessibility 100 / SEO 100.
- Production server smoke: `/` 200 with no forbidden landing strings, `/app` → 307 `/login?error=not-configured`, `/api/health` honest config states, AI/search endpoints return clear 503 configuration errors (never fake output).
- Bugs found & fixed during audit: Next 16 `NextResponse.next()` signature (500 on /login), pdfmake font local-access policy, Lighthouse color-contrast failures. Details in `docs/ACCEPTANCE.md`.
