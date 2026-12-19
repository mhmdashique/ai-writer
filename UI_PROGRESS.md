# AI Writer — Dashboard UI Progress

## Design System & Shell
- [x] Design tokens in `app/globals.css` (`#EAE8E3` / `#14140F` bg, `#FFFFFF` / `#1D1D18` surface, `#DAD8D2` / `#33332C` border, selection/diff/verified/warning tokens, Inter font, `prefers-reduced-motion`)
- [x] Theme provider (`light` / `dark` / `system`) synced with Preferences
- [x] `AppShell` & `Sidebar` (272px desktop, collapsible groups with persisted state, active state by pathname + query string, distinct icon per item, account email + Sign out footer, mobile sticky top bar + slide-over drawer)
- [x] Shared components (`PageHeader`, `Card`, `Skeleton`, `EmptyState`, `ErrorState`, `ConfirmDialog`, `ProgressBar`)

## Pages
1. [ ] `/login` — Centered card on `#EAE8E3` background, email/password + magic link, inline errors, redirect to `/app`
2. [ ] `/app/writing` — Two-column Writing Tools (left: Your text + Proposed change diff card with Accept/Reject/Regenerate/Undo; right 370px: Action chips synced to `?op=`, contextual fields, Custom instruction)
3. [ ] `/app/documents/new` — Two-column Create Document (left 480px: Describe, Document type chips, Audience, Tone, Length, Template; right: Editable/reorderable Outline preview + section Regenerate + progress + export)
4. [ ] `/app` & `/app/documents/[id]` — Document picker at `/app` + Tiptap Editor at `/app/documents/[id]` (toolbar, outline nav, autosave, version history, export, focus mode, selection floating toolbar, Ask AI panel, document settings)
5. [ ] `/app/templates` — `Templates` and `Saved` (`?tab=saved`) tabs, Use template, Save current document as template, rename, delete with confirm dialog
6. [ ] `/app/files` — 4 modes bound to `?mode=`: Upload & Analyze, Compare, Convert, Merge
7. [ ] `/app/export` — Document picker, format + options (TOC, headers/footers, page numbers), preview, Download, past exports
8. [ ] `/app/research` — 5 modes bound to `?mode=`: Research Topic, Outline, Summarize Sources, References, Citations
9. [ ] `/app/documents` — My Documents (search, sort, open, rename, move to project, duplicate, delete with confirm)
10. [ ] `/app/projects` — Writing Projects (create, rename, delete, project documents + long-form outline view)
11. [ ] `/app/recent` — Recent Files (documents + uploaded files ordered by last use)
12. [ ] `/app/preferences` — Default tone, language, citation style, AI model, saved prompts, theme (`light`/`dark`/`system`), Sign out
