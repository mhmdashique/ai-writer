"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const HOME_FAQS = [
  {
    q: "What is AI Writer?",
    a: "AI Writer is an all-in-one AI writing and document creation workspace where you can generate, edit, research, organize, and export professional written content.",
  },
  {
    q: "Which file formats are supported for import and export?",
    a: "AI Writer supports PDF, DOCX, TXT, and RTF for both importing existing files and exporting finished documents.",
  },
  {
    q: "Are my original uploaded files ever modified?",
    a: "No. Original uploaded files remain untouched. Every AI edit, translation, or format conversion is saved as a new document version.",
  },
  {
    q: "How does creating a new document work?",
    a: "Click New document in your workspace to choose the document type you want (Report, Proposal, Letter, Essay, or Custom), then select the AI service you need.",
  },
  {
    q: "Who can access my workspace?",
    a: "AI Writer is a personal, sign-in protected workspace. Your documents, files and research are stored privately and are only accessible from your own account, with autosave and version history keeping every edit recoverable.",
  },
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" aria-labelledby="home-faq-heading" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-6 sm:px-6 lg:px-8">
      <div className="rounded-[2.5rem] bg-stone-100 px-4 py-12 shadow-card sm:px-8 lg:py-16">
        <div className="mx-auto max-w-3xl text-center">
          <p aria-hidden="true">
            <span className="-rotate-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-600 shadow-sm">
              FAQ
            </span>
          </p>
          <h2 id="home-faq-heading" className="mt-5 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-base">
            Quick answers about AI Writer, supported formats, and your workspace.
          </p>
        </div>

        <div className="mx-auto mt-10 max-w-3xl space-y-3">
          {HOME_FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className={cn(
                  "rounded-[1.75rem] border transition-all duration-300",
                  isOpen
                    ? "border-zinc-950 bg-white shadow-card"
                    : "border-transparent bg-white hover:border-zinc-300",
                )}
              >
                <button
                  type="button"
                  id={`faq-button-${idx}`}
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${idx}`}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 rounded-[1.75rem] px-6 py-5 text-left"
                >
                  <span className="flex items-center gap-4">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                        isOpen ? "bg-zinc-950 text-white" : "border border-zinc-200 bg-zinc-50 text-zinc-700",
                      )}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="text-sm font-semibold text-zinc-950 sm:text-base">{item.q}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300",
                      isOpen
                        ? "rotate-45 border-zinc-950 bg-zinc-950 text-white"
                        : "border-zinc-200 bg-white text-zinc-900",
                    )}
                  >
                    <Plus className="h-4 w-4" />
                  </span>
                </button>
                <div
                  id={`faq-panel-${idx}`}
                  role="region"
                  aria-labelledby={`faq-button-${idx}`}
                  className={cn(
                    "grid transition-all duration-300 ease-in-out",
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="mx-6 border-t border-zinc-100 pb-6 pl-[2.5rem] pt-4 text-sm leading-relaxed text-zinc-600 sm:pl-[3rem]">
                      {item.a}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/faq"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-5 text-xs font-semibold text-zinc-900 shadow-sm transition-all hover:border-zinc-950 active:scale-[0.98]"
          >
            View all FAQs <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
