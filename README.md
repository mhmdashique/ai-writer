# AI Writer

A personal AI-powered writing workspace: fix, rewrite and translate text; generate structured
documents; research with real citations; edit and convert your files; export clean DOCX/PDF.
Built with Next.js 16, Supabase (Postgres + Auth + Storage + pgvector), Tiptap and the Vercel AI SDK.

Public landing page at `/`, login at `/login`, protected workspace under `/app`.

## Quick start (hosted Supabase — recommended)

1. **Install**
   ```bash
   pnpm install
   ```
2. **Create a Supabase project** at [supabase.com](https://supabase.com), then apply the schema:
   - Dashboard → SQL Editor → paste `supabase/migrations/0001_init.sql` → Run, **or**
   - with the Supabase CLI linked: `supabase db push`
3. **Create the owner account**: Supabase → Authentication → Users → Add user (confirm email), or use
   “First-time setup” on `/login`. Afterwards turn OFF public sign-ups
   (Authentication → Providers → Email → disable “Allow new users to sign up”).
4. **Configure environment**
   ```bash
   cp .env.example .env.local
   ```
   Fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → API)
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only; never expose it)
   - `AI_PROVIDER=openai|anthropic`, `AI_MODEL=...`, `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`
   - `TAVILY_API_KEY` and/or `BRAVE_SEARCH_API_KEY` (for web research)
   - `NEXT_PUBLIC_SITE_URL` (your public URL, used for sitemap/SEO)
5. **Run**
   ```bash
   pnpm dev        # http://localhost:3000
   ```
   Open `/login`, sign in, and you land in `/app`.

## Local Supabase (optional, needs Docker)

```bash
supabase start          # local Postgres/Auth/Storage on ports 54321/54322
supabase db reset       # applies migrations + seed
pnpm db:types           # regenerate lib/supabase/database.types.ts
```
Then copy the local URL/keys printed by `supabase start` into `.env.local`
(local URL `http://127.0.0.1:54321`, keys from `supabase status`).

> Note: this machine had no Docker/Supabase CLI when the project was scaffolded,
> so local DB verification is documented in `docs/PLAN.md` and
> `supabase/tests/rls.test.sql` ready to run.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Development server |
| `pnpm build && pnpm start` | Production build & serve |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript strict check |
| `pnpm test` | Vitest unit tests (exporters, parsers, prompts, landing content) |
| `pnpm test:e2e` | Playwright smoke tests (builds + starts the app on port 3100) |

## Deploy

Deploy to Vercel (or any Node host) with the same environment variables.
`pdfmake` is used for PDF so export works in serverless environments.
Set `NEXT_PUBLIC_SITE_URL` to your production URL.

## Project layout

- `app/` — routes: `/` landing, `/login`, `/app/...` workspace, `/api/...` server routes
- `content/landing.ts` — all landing-page copy (edit here, not in components)
- `components/landing/`, `components/app/`, `components/ui/`
- `features/editor/`, `features/writing/`
- `lib/supabase/` (clients), `lib/tiptap/` (document model + serializers), `lib/ai-client.ts`
- `server/ai/` (Vercel AI SDK actions), `server/search/`, `server/files/`, `server/export/`
- `supabase/migrations/`, `supabase/tests/` (RLS isolation test)
- `docs/PLAN.md`, `PROGRESS.md`, `docs/ACCEPTANCE.md`

## Configuration notes

- **AI**: server-only keys. Without a key, AI endpoints return a clear
  “AI is not configured” error — the app never generates fake output.
- **Search**: Tavily or Brave. Without a key, research returns a clear configuration error.
- **Security**: every table has RLS (owner-only via `auth.uid() = user_id`);
  storage buckets are private with owner-folder policies; uploads are validated
  by type, size (25 MB default) and magic bytes.
