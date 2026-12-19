"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { landing } from "@/content/landing";
import { SERVICE_ICONS } from "./service-icons";

const SERVICE_HREFS: Record<string, string> = {
  "writing-tools": "/app/writing",
  "document-creation": "/app/documents/new",
  "editor": "/app",
  "research": "/app/research",
  "file-tools": "/app/files",
  "projects": "/app/projects",
  "workspace": "/app",
};

const HOW_IT_WORKS_STEPS: Record<string, string> = {
  "writing-tools": "1. Paste or select text → 2. Pick Grammar, Rewrite, Tone, or Translate → 3. Review diff & apply.",
  "document-creation": "1. Choose document type → 2. Select AI service & prompt → 3. Edit outline & export.",
  "editor": "1. Open any draft → 2. Highlight text & instruct the assistant → 3. Accept or reject changes.",
  "research": "1. Enter a topic or URL → 2. Generate outline & verified citations → 3. Insert into your draft.",
  "file-tools": "1. Upload PDF, DOCX, TXT, or RTF → 2. Summarize, compare, or convert → 3. Save as new version.",
  "projects": "1. Create a multi-chapter project → 2. Track sections & drafts → 3. Compile & export cleanly.",
  "workspace": "1. Manage drafts & recent files → 2. Search across documents → 3. Export anytime.",
};

export function FeaturesSection() {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const tools = landing.services.filter((s) => s.id !== "workspace");

  function toggle(id: string) {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <section id="services" aria-labelledby="services-heading" className="border-t border-zinc-200/70 bg-transparent px-4 py-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-block rounded-full border border-zinc-200 bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-700">
              Powerful Features
            </span>
            <h2 id="services-heading" className="mt-3 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
              Main Tools &amp; How They Work
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600 sm:text-base">
              {landing.servicesOverviewIntro}
            </p>
          </div>
          <Link
            href="/app"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-zinc-950 px-5 text-xs font-semibold text-white transition hover:bg-zinc-800"
          >
            Open Workspace <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {tools.map((s, idx) => {
            const Icon = SERVICE_ICONS[s.id];
            const isOpen = Boolean(expanded[s.id]);
            const how = HOW_IT_WORKS_STEPS[s.id] ?? s.intro;

            return (
              <div
                key={s.id}
                className="flex flex-col justify-between rounded-[2rem] border border-zinc-200 bg-white p-6 shadow-card transition-all duration-300 hover:border-zinc-950 hover:shadow-lifted"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-zinc-950 text-white shadow-sm">
                      {Icon ? <Icon className="h-5 w-5" aria-hidden /> : null}
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-zinc-300" aria-hidden>
                      0{idx + 1}
                    </span>
                  </div>

                  <h3 className="mt-5 text-xl font-bold tracking-tight text-zinc-950">{s.title}</h3>
                  <p className="mt-1 text-sm text-zinc-600">{s.tagline}</p>

                  {/* How it works box */}
                  <div className="mt-4 rounded-2xl border border-zinc-200/80 bg-zinc-50 p-3.5">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">How it works</p>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-800">{how}</p>
                  </div>

                  {/* Expanded details */}
                  {isOpen && (
                    <div className="mt-4 space-y-3 border-t border-zinc-100 pt-4">
                      <p className="text-xs leading-relaxed text-zinc-600">{s.intro}</p>
                      <ul className="space-y-2">
                        {s.bullets.slice(0, 5).map((b) => (
                          <li key={b} className="flex items-start gap-2 text-xs leading-relaxed text-zinc-800">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-950" aria-hidden />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between gap-2 border-t border-zinc-100 pt-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggle(s.id)}
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-zinc-300 bg-white px-4 text-xs font-semibold text-zinc-800 transition hover:border-zinc-950"
                  >
                    {isOpen ? "Show less" : "View more"}
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                      aria-hidden
                    />
                  </button>

                  <Link
                    href={SERVICE_HREFS[s.id] ?? "/app"}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-zinc-950 px-4 text-xs font-semibold text-white transition hover:bg-zinc-800"
                  >
                    Use now <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
