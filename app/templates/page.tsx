"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText, Search } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/LandingSections";

const CATEGORIES = ["All", "Business", "Academic", "Marketing", "Personal", "Technical"] as const;

const TEMPLATES = [
  { title: "Business Proposal", category: "Business", desc: "Structured scope, value proposition, and next steps." },
  { title: "Blog Post", category: "Marketing", desc: "SEO-friendly article with clear headings and takeaways." },
  { title: "Resume", category: "Personal", desc: "Clean, scannable summary of experience and skills." },
  { title: "Cover Letter", category: "Personal", desc: "Tailored introduction for job applications." },
  { title: "Research Paper", category: "Academic", desc: "Evidence-based structure with citations and sections." },
  { title: "Report", category: "Business", desc: "Executive findings, analysis, and recommendations." },
  { title: "Technical Documentation", category: "Technical", desc: "Clear instructions and reference for technical work." },
  { title: "Essay", category: "Academic", desc: "Structured argument and exploration of a topic." },
];

export default function TemplatesPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");

  const filtered = TEMPLATES.filter((t) => {
    const matchesCat = category === "All" || t.category === category;
    const matchesQuery =
      !query.trim() ||
      t.title.toLowerCase().includes(query.toLowerCase()) ||
      t.desc.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesQuery;
  });

  return (
    <div className="min-h-screen bg-white text-zinc-950">
      <Navbar />
      <main className="pt-16">
        <section className="bg-gradient-to-b from-zinc-50/80 to-white px-6 py-16 sm:px-10 lg:px-14">
          <div className="mx-auto max-w-6xl text-center">
            <span className="inline-block rounded-full border border-zinc-200 bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-700">
              Templates
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
              Ready-to-Use Templates
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-base text-zinc-600">
              Start faster with professionally structured document templates for every purpose.
            </p>

            <div className="relative mx-auto mt-8 max-w-md">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search templates..."
                aria-label="Search templates"
                className="h-11 w-full rounded-full border border-zinc-200 bg-white pl-10 pr-4 text-sm text-zinc-900 shadow-sm focus:border-zinc-950 focus:outline-none"
              />
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${category === c
                    ? "bg-zinc-950 text-white"
                    : "border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-950"
                    }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="mt-10 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
              {filtered.map((t) => (
                <Link
                  key={t.title}
                  href={`/app/documents/new/services?type=${encodeURIComponent(t.title)}`}
                  className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-zinc-950 hover:shadow-lifted"
                >
                  <div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-950 text-white">
                      <FileText className="h-5 w-5" aria-hidden />
                    </span>
                    <h2 className="mt-4 font-bold text-zinc-950">{t.title}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-600">{t.desc}</p>
                  </div>
                  <div className="mt-5 flex items-center justify-between text-xs font-semibold text-zinc-950">
                    <span>Use template</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
        <Footer />
      </main>
    </div>
  );
}
