"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, HelpCircle, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/LandingSections";

const CATEGORIES = ["All", "Workspace", "Formats & Export", "Pricing", "Security"] as const;

const FAQS = [
  {
    category: "Workspace",
    q: "What is AI Writer?",
    a: "AI Writer is an all-in-one AI writing and document creation workspace where you can generate, edit, research, organize, and export professional written content.",
  },
  {
    category: "Workspace",
    q: "How does creating a new document work?",
    a: "Click New document in your workspace to choose the document type you want (Report, Proposal, Letter, Essay, or Custom), then select the AI service you need.",
  },
  {
    category: "Formats & Export",
    q: "Which file formats are supported for import and export?",
    a: "AI Writer supports PDF, DOCX, TXT, and RTF for both importing existing files and exporting finished documents.",
  },
  {
    category: "Formats & Export",
    q: "Are my original uploaded files ever modified?",
    a: "No. Original uploaded files remain untouched. Every AI edit, translation, or format conversion is saved as a new document version.",
  },
  {
    category: "Pricing",
    q: "Is there a free plan?",
    a: "Yes. You can start for free with access to core AI writing tools, the rich editor, and PDF, DOCX, TXT, and RTF export.",
  },
  {
    category: "Pricing",
    q: "Can I upgrade or cancel my subscription anytime?",
    a: "Yes. You can switch between Free, Pro, and Enterprise plans or cancel anytime with no lock-in.",
  },
  {
    category: "Security",
    q: "How is my document data handled?",
    a: "Your documents and drafts are stored securely in your personal workspace, and autosave with version history keeps every edit recoverable.",
  },
];

export default function FaqPage() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [query, setQuery] = useState("");
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const filtered = FAQS.filter((item) => {
    const matchCat = category === "All" || item.category === category;
    const matchQuery =
      !query.trim() ||
      item.q.toLowerCase().includes(query.toLowerCase()) ||
      item.a.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQuery;
  });

  return (
    <div className="bg-editorial-grid min-h-screen text-zinc-950">
      <Navbar />
      <main className="pt-16">
        {/* Top Dark Banner */}
        <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-zinc-950 px-6 py-14 text-white shadow-2xl sm:px-12 lg:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10 bg-white/[0.04]"
            />
            <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-200">
                  <HelpCircle className="h-3.5 w-3.5" aria-hidden /> FAQ
                </span>
                <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
                  Frequently Asked Questions
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                  Quick answers about AI Writer, supported formats, pricing, and workspace security.
                </p>
              </div>

              <div className="relative w-full max-w-sm">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search questions..."
                  aria-label="Search questions"
                  className="h-12 w-full rounded-full border border-white/15 bg-white/10 pl-11 pr-4 text-sm text-white placeholder:text-zinc-400 focus:border-white focus:bg-white/15 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Category Filter + Accordion */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setCategory(c);
                  setOpenIdx(0);
                }}
                className={`rounded-full px-5 py-2 text-xs font-semibold transition-all ${
                  category === c
                    ? "bg-zinc-950 text-white shadow-sm"
                    : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-950"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Questions — editorial hairline list (redesigned) */}
          <div className="mx-auto mt-10 max-w-4xl divide-y divide-zinc-200 border-y border-zinc-200">
            {filtered.length === 0 ? (
              <div className="py-14 text-center">
                <p className="font-semibold text-zinc-900">No matching questions found.</p>
                <p className="mt-1 text-sm text-zinc-500">Try clearing your search or selecting another category.</p>
              </div>
            ) : (
              filtered.map((item, idx) => {
                const isOpen = openIdx === idx;
                return (
                  <div key={item.q}>
                    <h3>
                      <button
                        type="button"
                        id={`faq-q-${idx}`}
                        aria-expanded={isOpen}
                        aria-controls={`faq-a-${idx}`}
                        onClick={() => setOpenIdx(isOpen ? null : idx)}
                        className="group flex w-full items-center gap-4 py-6 text-left sm:gap-6"
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "w-10 shrink-0 text-sm font-bold tabular-nums transition-colors",
                            isOpen ? "text-zinc-950" : "text-zinc-400 group-hover:text-zinc-700",
                          )}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="flex-1 text-base font-semibold tracking-tight text-zinc-950 sm:text-lg">
                          {item.q}
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300",
                            isOpen
                              ? "rotate-45 border-zinc-950 bg-zinc-950 text-white"
                              : "border-zinc-300 bg-white text-zinc-800 group-hover:border-zinc-950",
                          )}
                        >
                          <Plus className="h-4 w-4" />
                        </span>
                      </button>
                    </h3>
                    <div
                      id={`faq-a-${idx}`}
                      role="region"
                      aria-labelledby={`faq-q-${idx}`}
                      className={cn(
                        "grid transition-all duration-300 ease-in-out",
                        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                      )}
                    >
                      <div className="overflow-hidden">
                        <p className="max-w-2xl pb-7 pl-14 pr-4 text-sm leading-relaxed text-zinc-600 sm:pl-16 sm:text-[15px]">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom CTA */}
          <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-3xl border border-zinc-200 bg-zinc-50 p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 className="text-lg font-bold text-zinc-950">Still have questions?</h2>
              <p className="mt-1 text-sm text-zinc-600">Can’t find what you’re looking for? Reach out to our team directly.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/contact"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-zinc-950 px-5 text-xs font-semibold text-white transition hover:bg-zinc-800"
              >
                Contact Us <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
              <Link
                href="/app"
                className="inline-flex h-10 items-center rounded-full border border-zinc-300 bg-white px-5 text-xs font-semibold text-zinc-900 transition hover:border-zinc-950"
              >
                Open Workspace
              </Link>
            </div>
          </div>
        </section>

        <Footer />
      </main>
    </div>
  );
}
