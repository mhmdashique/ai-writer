import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  FileUp,
  Globe,
  ListOrdered,
  MousePointerClick,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { landing, type ServiceDef } from "@/content/landing";
import { SERVICE_ICONS } from "./service-icons";
import { cn } from "@/lib/utils";

function Visual({ kind }: { kind: ServiceDef["visual"] }) {
  const box = "rounded-3xl border border-zinc-200 bg-stone-100 p-5 shadow-sm";
  if (kind === "before-after") {
    return (
      <div className={box} aria-hidden="true">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-400">Before</p>
        <p className="mt-1 text-sm text-zinc-500 line-through decoration-zinc-300">me and team thinks the plan is kinda good but maybe we can improve it a bit soon</p>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-zinc-700">After — grammar, tone & clarity</p>
        <p className="mt-1 text-sm text-zinc-800 dark:text-zinc-200">Our team believes the plan is strong; with a few refinements, it can be excellent.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {["Grammar Fix", "Make formal", "Expand", "Translate"].map((c) => (
            <span key={c} className="rounded-full bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">{c}</span>
          ))}
        </div>
      </div>
    );
  }
  if (kind === "outline") {
    return (
      <div className={box} aria-hidden="true">
        <p className="mb-3 text-sm font-semibold">Annual report — outline</p>
        <ul className="space-y-2 text-sm text-zinc-600 dark:text-zinc-300">
          <li className="flex items-center gap-2"><ListOrdered className="h-4 w-4 text-zinc-500" /> 1. Executive summary</li>
          <li className="flex items-center gap-2"><ListOrdered className="h-4 w-4 text-zinc-500" /> 2. Market analysis</li>
          <li className="ml-6 flex items-center gap-2"><ListOrdered className="h-4 w-4 text-zinc-300" /> 2.1 Competitors</li>
          <li className="ml-6 flex items-center gap-2"><ListOrdered className="h-4 w-4 text-zinc-300" /> 2.2 Pricing trends</li>
          <li className="flex items-center gap-2"><ListOrdered className="h-4 w-4 text-zinc-500" /> 3. Recommendations</li>
        </ul>
        <p className="mt-4 rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">Table of contents, headers, footers and page numbers are generated automatically.</p>
      </div>
    );
  }
  if (kind === "diff") {
    return (
      <div className={cn(box, "space-y-3")} aria-hidden="true">
        <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-900">
          <p className="text-xs font-semibold uppercase text-zinc-700">Original</p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">This chapter talks about the history and stuff.</p>
        </div>
        <div className="rounded-xl border border-zinc-950 bg-zinc-950 p-3 text-white dark:border-white dark:bg-white dark:text-zinc-950">
          <p className="flex items-center justify-between text-xs font-semibold uppercase text-zinc-300 dark:text-zinc-700">Revised
            <span className="flex gap-1">
              <span className="inline-flex items-center gap-0.5 rounded-full bg-white px-2 py-0.5 normal-case text-zinc-950 dark:bg-zinc-950 dark:text-white"><Check className="h-3 w-3" />Accept</span>
              <span className="inline-flex items-center gap-0.5 rounded-full border border-zinc-500 px-2 py-0.5 normal-case text-zinc-200 dark:border-zinc-400 dark:text-zinc-700"><X className="h-3 w-3" />Reject</span>
            </span>
          </p>
          <p className="mt-1 text-sm text-zinc-100 dark:text-zinc-900">This chapter traces the history of the technology and its turning points.</p>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Assistant: “Rewrite this chapter in a formal style” — applied to the selection only.</p>
      </div>
    );
  }
  if (kind === "citations") {
    return (
      <div className={cn(box, "space-y-3")} aria-hidden="true">
        <div className="flex items-start gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950">
          <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-zinc-700" />
          <p className="text-sm text-zinc-800 dark:text-zinc-200"><span className="font-medium">Verified source</span><br /><span className="text-xs text-zinc-500 dark:text-zinc-400">World Health Organization — “Remote work and mental health” · who.int · APA citation generated from retrieved metadata</span></p>
        </div>
        <div className="flex items-start gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-950">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600" />
          <p className="text-sm text-zinc-800 dark:text-zinc-200"><span className="font-medium">AI suggestion — unverified</span><br /><span className="text-xs text-zinc-500 dark:text-zinc-400">Flagged for your review. Shown separately from verified sources.</span></p>
        </div>
      </div>
    );
  }
  if (kind === "files") {
    return (
      <div className={box} aria-hidden="true">
        <ul className="space-y-2.5 text-sm">
          {[
            ["report.pdf", "PDF · 1.2 MB · summarized"],
            ["contract.docx", "DOCX · 340 KB · translated"],
            ["notes.md", "Markdown · 48 KB · converted to DOCX"],
          ].map(([n, d]) => (
            <li key={n} className="flex items-center justify-between rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-zinc-800">
              <span className="font-medium text-zinc-800 dark:text-zinc-100">{n}</span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{d}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400"><ShieldCheck className="h-3.5 w-3.5 text-zinc-700" /> Originals preserved — results saved as new versions.</p>
      </div>
    );
  }
  if (kind === "chapters") {
    return (
      <div className={box} aria-hidden="true">
        <ul className="space-y-2 text-sm text-zinc-700 dark:text-zinc-200">
          <li className="font-medium">Chapter 1 — Introduction <span className="ml-2 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">Done</span></li>
          <li className="ml-4">1.1 Background</li>
          <li className="ml-4">1.2 Research questions</li>
          <li className="font-medium">Chapter 2 — Literature review <span className="ml-2 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300">Regenerate section</span></li>
          <li className="font-medium">Chapter 3 — Conclusions <span className="ml-2 rounded-full bg-zinc-200 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">Generated from content</span></li>
        </ul>
      </div>
    );
  }
  return (
    <div className={box} aria-hidden="true">
      <ul className="space-y-2.5 text-sm">
        {["My Documents", "Writing Projects", "Recent Files", "Saved Templates", "Preferences"].map((n) => (
          <li key={n} className="flex items-center gap-2 rounded-xl bg-zinc-50 px-3 py-2.5 font-medium text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100">
            <Check className="h-4 w-4 text-zinc-600" /> {n}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">Autosave, version history and recovery keep every draft safe.</p>
    </div>
  );
}

const SERVICE_HREFS: Record<string, string> = {
  "writing-tools": "/app/writing",
  "document-creation": "/app/documents/new",
  "editor": "/app",
  "research": "/app/research",
  "file-tools": "/app/files",
  "projects": "/app/projects",
  "workspace": "/app",
};

export function ServicesOverview() {
  const mainTools = landing.services.filter((s) =>
    ["writing-tools", "document-creation", "research", "file-tools", "workspace"].includes(s.id),
  );
  const featured = mainTools[0];
  const rest = mainTools.slice(1);
  const FeaturedIcon = featured ? SERVICE_ICONS[featured.id] : null;

  return (
    <section id="services" aria-labelledby="services-heading" className="border-t border-zinc-200/70 bg-transparent px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-block rounded-full border border-zinc-200 bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-700">
              Main Tools
            </span>
            <h2 id="services-heading" className="mt-3 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
              Powerful Features for Every Document
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600 sm:text-base">
              {landing.servicesOverviewIntro}
            </p>
          </div>
          <Link
            href="/app"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-zinc-950 px-5 text-xs font-semibold text-white transition hover:bg-zinc-800"
          >
            Open All Tools <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* Featured primary tool card */}
          {featured && (
            <div className="group flex flex-col justify-between rounded-[2rem] bg-zinc-950 p-7 text-white shadow-2xl transition-all duration-300 hover:-translate-y-1 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-zinc-950">
                    {FeaturedIcon ? <FeaturedIcon className="h-6 w-6" aria-hidden /> : null}
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-200">
                    Core Tool
                  </span>
                </div>
                <h3 className="mt-6 text-2xl font-bold tracking-tight">{featured.navLabel}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">{featured.intro}</p>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {["Grammar Fix", "Rewrite", "Expand", "Summarize", "Translate", "Tone"].map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-zinc-200"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-8">
                <Link
                  href={SERVICE_HREFS[featured.id] ?? "/app/writing"}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
                >
                  Use now <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </div>
            </div>
          )}

          {/* 2x2 grid of remaining main tools */}
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            {rest.map((s, idx) => {
              const Icon = SERVICE_ICONS[s.id];
              return (
                <div
                  key={s.id}
                  className="group flex flex-col justify-between rounded-[1.75rem] border border-zinc-200 bg-white p-6 shadow-card transition-all duration-300 ease-out hover:-translate-y-1 hover:border-zinc-950 hover:shadow-lifted"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-sm">
                        {Icon ? <Icon className="h-5 w-5" aria-hidden /> : null}
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-zinc-300" aria-hidden>
                        0{idx + 2}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-zinc-950">{s.navLabel}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{s.tagline}</p>
                  </div>
                  <div className="mt-6">
                    <Link
                      href={SERVICE_HREFS[s.id] ?? "/app"}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-zinc-950 px-4 text-xs font-semibold text-white transition-all hover:bg-zinc-800"
                    >
                      Use now <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

const STEP_ICONS = [Upload, Sparkles, MousePointerClick, FileUp];

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="rounded-[2.5rem] bg-white px-4 py-14 shadow-card sm:px-8">
      <div className="mx-auto max-w-6xl">
        <h2 id="how-heading" className="text-center text-3xl font-bold tracking-tight">{landing.howItWorks.title}</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {landing.howItWorks.steps.map((step, i) => {
            const Icon = STEP_ICONS[i];
            return (
              <li key={step.title} className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-zinc-900 to-zinc-700 dark:from-white dark:to-zinc-300 dark:text-zinc-950 text-white shadow-sm shadow-zinc-900/25">
                    {Icon ? <Icon className="h-5 w-5" aria-hidden /> : null}
                  </span>
                  <span className="text-3xl font-bold text-zinc-200 dark:text-zinc-800" aria-hidden>{i + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{step.text}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export function ServiceSections() {
  return (
    <>
      {landing.services.map((s, i) => {
        const Icon = SERVICE_ICONS[s.id];
        const flip = i % 2 === 1;
        return (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-heading`} className="rounded-[2.5rem] bg-white px-4 py-12 shadow-card sm:px-8 lg:py-16">
            <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
              <div className={cn(flip && "lg:order-2")}>
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-700 dark:from-white dark:to-zinc-300 dark:text-zinc-950 text-white shadow-sm shadow-zinc-900/25">
                  {Icon ? <Icon className="h-6 w-6" aria-hidden /> : null}
                </span>
                <h2 id={`${s.id}-heading`} className="mt-4 text-3xl font-bold tracking-tight">{s.title}</h2>
                <p className="mt-3 leading-relaxed text-zinc-600 dark:text-zinc-300">{s.intro}</p>
                <ul className="mt-5 space-y-2.5">
                  {s.bullets.map((b) => (
                    <li key={b} className="flex gap-2.5 text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600" aria-hidden />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={cn(flip && "lg:order-1")}>
                <Visual kind={s.visual} />
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}

export function DocumentTypes() {
  const { documentTypes } = landing;
  return (
    <section id="document-types" aria-labelledby="types-heading" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <h2 id="types-heading" className="text-center text-3xl font-bold tracking-tight">{documentTypes.title}</h2>
      <p className="mx-auto mt-3 max-w-xl text-center text-zinc-600">{documentTypes.intro}</p>
      <ul className="mt-6 flex flex-wrap justify-center gap-2.5">
        {documentTypes.types.map((t) => (
          <li key={t} className="rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100">
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}

function FormatCol({ title, items, isImport }: { title: string; items: string[]; isImport: boolean }) {
  return (
    <div className="rounded-3xl border border-zinc-200 bg-stone-100 p-6">
      <h3 className="flex items-center gap-2 font-semibold">
        {isImport ? <Upload className="h-5 w-5 text-zinc-600" aria-hidden /> : <FileUp className="h-5 w-5 text-zinc-600" aria-hidden />}
        {title}
      </h3>
      <ul className="mt-4 space-y-2.5">
        {items.map((f) => (
          <li key={f} className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-200">
            <Check className="h-4 w-4 text-zinc-600" aria-hidden /> {f}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Formats() {
  return (
    <section id="formats" aria-labelledby="formats-heading" className="rounded-[2.5rem] bg-white px-4 py-6 shadow-card sm:px-8">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
        <div>
          <span className="inline-block rounded-full border border-zinc-200 bg-[#f6f5f2] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-widest text-zinc-700">
            Special Note
          </span>
          <p id="formats-heading" className="mt-1.5 text-sm text-zinc-600">
            Full import &amp; export support for <span className="font-semibold text-zinc-950">PDF, DOCX, TXT, and RTF</span> — originals stay untouched.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Supported formats">
          {["PDF", "DOCX", "TXT", "RTF"].map((fmt) => (
            <span
              key={fmt}
              className="rounded-full border border-zinc-200 bg-[#f6f5f2] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-zinc-900"
            >
              {fmt}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Trust() {
  const { trust } = landing;
  return (
    <section id="trust" aria-labelledby="trust-heading" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <h2 id="trust-heading" className="flex items-center justify-center gap-2 text-center text-3xl font-bold tracking-tight">
        <ShieldCheck className="h-7 w-7 text-zinc-600" aria-hidden /> {trust.title}
      </h2>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {trust.points.map((p) => (
          <div key={p.title} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="font-semibold">{p.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{p.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ProductIntro() {
  return (
    <section aria-labelledby="intro-heading" className="rounded-[2.5rem] bg-white px-4 py-10 shadow-card sm:px-8">
      <div className="mx-auto grid max-w-6xl items-center gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <span className="inline-block rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-800">
            Product Introduction
          </span>
          <h2 id="intro-heading" className="mt-3 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            One calm workspace for drafting, researching, and exporting.
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 sm:text-base">
            Instead of jumping between chat tabs, grammar checkers, and file converters, AI Writer keeps your outline, sources, revisions, and exports in one place—with full support for PDF, DOCX, TXT, and RTF.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[
            ["4 Formats", "PDF, DOCX, TXT, RTF"],
            ["Live Editor", "Rich formatting & diffs"],
            ["Citations", "Source-backed research"],
            ["History", "Originals stay intact"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-2xl border border-zinc-200 bg-zinc-50 p-3.5">
              <p className="text-sm font-bold text-zinc-950">{k}</p>
              <p className="mt-0.5 text-xs text-zinc-500">{v}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section aria-labelledby="cta-heading" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-[2.5rem] bg-zinc-950 px-6 py-14 text-white shadow-2xl sm:px-12 lg:px-16 lg:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10 bg-white/[0.04]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full border border-white/10 bg-white/[0.03]"
        />

        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> Ready to Write
            </span>
            <h2 id="cta-heading" className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {landing.finalCta.headline}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
              Your documents, research, and drafts are waiting in one calm workspace—with clean export for PDF, DOCX, TXT, and RTF.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
            <Link
              href="/app"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-zinc-950 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-zinc-200 active:scale-[0.98]"
            >
              {landing.finalCta.button}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/app/documents/new"
              className="inline-flex h-12 items-center rounded-full border border-white/25 px-6 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-white/10 active:scale-[0.98]"
            >
              Create Document
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-zinc-200/80 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center lg:px-8">
        <p className="text-xs text-zinc-500">© {new Date().getFullYear()} {landing.brand}. All rights reserved.</p>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs text-zinc-500">
          {landing.services.map((s, idx) => (
            <span key={s.id} className="inline-flex items-center gap-2">
              {idx > 0 && <span className="text-zinc-300" aria-hidden>/</span>}
              <a href={`#${s.id}`} className="transition-colors hover:text-zinc-950">
                {s.navLabel}
              </a>
            </span>
          ))}
          <span className="inline-flex items-center gap-2">
            <span className="text-zinc-300" aria-hidden>/</span>
            <Link href="/support" className="transition-colors hover:text-zinc-950">
              Contact &amp; Support
            </Link>
          </span>
        </nav>
      </div>
    </footer>
  );
}
