"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, CheckCircle2, FileText, Sparkles } from "lucide-react";

const SAMPLES: Record<string, { label: string; text: string }> = {
  proposal: {
    label: "Project Proposal",
    text: "Our Q3 product roadmap focuses on reducing onboarding friction and improving document export reliability across PDF, DOCX, and RTF formats. By automating initial draft structure and source verification, teams can ship client-ready deliverables in half the time.",
  },
  report: {
    label: "Research Summary",
    text: "Recent studies show that structured writing workflows improve reader comprehension by 34%. Clear section headings, concise paragraphs, and verified citations remain the strongest predictors of executive engagement.",
  },
  letter: {
    label: "Cover Letter",
    text: "I am writing to express my interest in the Senior Product Writer role. Over the past five years, I have led technical documentation, editorial strategy, and cross-functional content systems for fast-growing software teams.",
  },
};

export function AnalyzerShowcase() {
  const [sampleKey, setSampleKey] = useState<string>("proposal");
  const [text, setText] = useState<string>(SAMPLES.proposal.text);

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
    const chars = trimmed.length;
    const readingMin = Math.max(1, Math.ceil(words / 200));
    const avgWordsPerSentence = sentences ? Math.round(words / sentences) : 0;
    const clarity =
      words === 0
        ? "—"
        : avgWordsPerSentence <= 18
          ? "High · Crisp"
          : avgWordsPerSentence <= 26
            ? "Balanced"
            : "Dense · Consider splitting";

    return { words, sentences, chars, readingMin, clarity };
  }, [text]);

  function selectSample(key: string) {
    setSampleKey(key);
    setText(SAMPLES[key].text);
  }

  return (
    <section id="analyzer" aria-labelledby="analyzer-heading" className="rounded-[2.5rem] bg-white px-4 py-12 shadow-card sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-[#f6f5f2] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-700">
              <BarChart3 className="h-3.5 w-3.5" aria-hidden /> Live Document Analyzer
            </span>
            <h2 id="analyzer-heading" className="mt-3 text-3xl font-bold tracking-tight text-zinc-950">
              Analyze clarity, length, and structure before you export.
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(SAMPLES).map(([k, s]) => (
              <button
                key={k}
                type="button"
                onClick={() => selectSample(k)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  sampleKey === k
                    ? "bg-zinc-950 text-white"
                    : "border border-zinc-200 bg-[#f6f5f2] text-zinc-700 hover:bg-zinc-200/70"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <label htmlFor="landing-analyzer-input" className="sr-only">
              Text to analyze
            </label>
            <textarea
              id="landing-analyzer-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={6}
              placeholder="Paste or type a paragraph to analyze readability, word count, and reading time..."
              className="w-full rounded-2xl border border-zinc-200 bg-[#f6f5f2] p-4 text-sm leading-6 text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-[#f6f5f2] p-5 lg:col-span-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Analysis Summary</p>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-zinc-200/80 bg-white p-3">
                  <dt className="text-[11px] font-medium text-zinc-500">Words</dt>
                  <dd className="mt-0.5 text-xl font-bold text-zinc-950">{stats.words}</dd>
                </div>
                <div className="rounded-xl border border-zinc-200/80 bg-white p-3">
                  <dt className="text-[11px] font-medium text-zinc-500">Reading time</dt>
                  <dd className="mt-0.5 text-xl font-bold text-zinc-950">{stats.readingMin} min</dd>
                </div>
                <div className="rounded-xl border border-zinc-200/80 bg-white p-3">
                  <dt className="text-[11px] font-medium text-zinc-500">Sentences</dt>
                  <dd className="mt-0.5 text-xl font-bold text-zinc-950">{stats.sentences}</dd>
                </div>
                <div className="rounded-xl border border-zinc-200/80 bg-white p-3">
                  <dt className="text-[11px] font-medium text-zinc-500">Clarity</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-zinc-950">{stats.clarity}</dd>
                </div>
              </dl>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-zinc-600">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-zinc-800" aria-hidden />
                Ready for PDF, DOCX, RTF, or TXT export.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                href="/app/writing"
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-zinc-950 px-4 text-xs font-semibold text-white transition hover:bg-zinc-800"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden /> Improve with AI
              </Link>
              <Link
                href="/app/files"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-zinc-300 bg-white px-4 text-xs font-semibold text-zinc-800 transition hover:border-zinc-900"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden /> Upload File <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
