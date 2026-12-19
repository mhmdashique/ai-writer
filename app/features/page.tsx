"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText, FolderKanban, Globe, PenLine, Files, Sparkles } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/LandingSections";

const TABS = [
  {
    id: "writing",
    label: "Writing",
    title: "Writing Tools",
    desc: "Enhance your writing with AI-powered grammar, tone, and clarity tools.",
    icon: PenLine,
    href: "/app/writing",
    items: [
      "Grammar Fix",
      "Rewrite & Improve",
      "Expand Text",
      "Summarize",
      "Translate",
      "Change Tone",
    ],
  },
  {
    id: "documents",
    label: "Documents",
    title: "Document Creation",
    desc: "Create structured documents by type and export cleanly to PDF, DOCX, RTF, or TXT.",
    icon: FileText,
    href: "/app/documents/new",
    items: [
      "Document Type Picker",
      "AI Service Selection",
      "Rich Text Editor",
      "PDF, DOCX, RTF & TXT Export",
      "Auto-Save",
      "Version History",
    ],
  },
  {
    id: "research",
    label: "Research",
    title: "Research & Citations",
    desc: "Explore topics, build structured outlines, and format verified references.",
    icon: Globe,
    href: "/app/research",
    items: [
      "Research Topic",
      "Generate Outline",
      "Summarize Sources",
      "Reference List",
      "Citation Formatting",
      "Fact-Check Notes",
    ],
  },
  {
    id: "files",
    label: "File Tools",
    title: "File Tools",
    desc: "Upload PDF, DOCX, TXT, or RTF files to analyze, compare, convert, or merge.",
    icon: Files,
    href: "/app/files",
    items: [
      "Upload & Analyze",
      "Compare Documents",
      "Convert Formats",
      "Merge Documents",
      "Originals Stay Untouched",
      "Instant Text Extraction",
    ],
  },
  {
    id: "workspace",
    label: "Workspace",
    title: "Projects & Workspace",
    desc: "Organize every draft, project, template, and exported file in one calm place.",
    icon: FolderKanban,
    href: "/app/projects",
    items: [
      "My Documents",
      "Writing Projects",
      "Recent Files",
      "Saved Templates",
      "Workspace Preferences",
      "Quick Search",
    ],
  },
] as const;

export default function FeaturesPage() {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]["id"]>("writing");
  const current = TABS.find((t) => t.id === activeTab) ?? TABS[0];
  const ActiveIcon = current.icon;

  return (
    <div className="min-h-screen bg-white text-zinc-950">
      <Navbar />
      <main className="pt-16">
        <section className="relative overflow-hidden bg-gradient-to-b from-zinc-50/80 to-white px-6 py-16 sm:px-10 lg:px-14">
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-block rounded-full border border-zinc-200 bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-700">
                Our Features
              </span>
              <h1 className="mt-4 text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
                Explore Powerful AI Features
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-600">
                From writing and research to file conversion and export, AI Writer gives you everything needed to work smarter and faster.
              </p>
            </div>
            <div className="flex justify-center lg:col-span-5 lg:justify-end">
              <div className="flex h-44 w-44 items-center justify-center rounded-[2.25rem] bg-zinc-950 text-white shadow-2xl">
                <Sparkles className="h-16 w-16" aria-hidden />
              </div>
            </div>
          </div>

          <div className="mx-auto mt-12 max-w-5xl">
            <div className="flex flex-wrap justify-center gap-2">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-full px-5 py-2 text-sm font-medium transition-all ${activeTab === t.id
                    ? "bg-zinc-950 text-white shadow-sm"
                    : "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-950"
                    }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mt-8 grid items-center gap-8 rounded-3xl border border-zinc-200 bg-white p-6 shadow-card sm:p-10 md:grid-cols-12">
              <div className="flex h-52 items-center justify-center rounded-2xl bg-zinc-100 md:col-span-5">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-zinc-950 text-white shadow-lg">
                  <ActiveIcon className="h-9 w-9" aria-hidden />
                </div>
              </div>
              <div className="md:col-span-7">
                <h2 className="text-2xl font-bold text-zinc-950">{current.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">{current.desc}</p>
                <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {current.items.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-sm font-medium text-zinc-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-zinc-950" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-6">
                  <Link
                    href={current.href}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-zinc-950 px-5 text-xs font-semibold text-white transition hover:bg-zinc-800"
                  >
                    Use now <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
        <Footer />
      </main>
    </div>
  );
}
