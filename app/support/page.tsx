"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, HelpCircle, Mail, MessageSquare, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/LandingSections";

const HELP_TOPICS = [
  {
    title: "Creating & Editing Documents",
    desc: "Pick a document type, select an AI service, and draft with live grammar, tone, and structure controls.",
    href: "/app/documents/new",
    cta: "Create document",
  },
  {
    title: "Importing & Exporting Files",
    desc: "Upload PDF, DOCX, TXT, or RTF files without altering originals, and export clean documents anytime.",
    href: "/app/files",
    cta: "Open file tools",
  },
  {
    title: "Research & Citations",
    desc: "Generate outlines, summarize sources, and format references directly inside your writing workflow.",
    href: "/app/research",
    cta: "Open research",
  },
];

const FAQS = [
  {
    q: "Which file formats are supported for import and export?",
    a: "AI Writer supports PDF, DOCX, TXT, and RTF for both importing existing documents and exporting finished work.",
  },
  {
    q: "Are my original uploaded files modified?",
    a: "No. Uploaded files remain untouched. Any AI edits, translations, or conversions are saved as new document versions.",
  },
  {
    q: "Can I choose what kind of document and AI service to start with?",
    a: "Yes. Clicking New document lets you choose your document type first (e.g., Report, Proposal, Letter, Essay) and then pick the AI service you want to use.",
  },
  {
    q: "How do I reach support if something goes wrong with an export?",
    a: "Use the contact form on this page or email support@aiwriter.app with the file format and a brief description of the issue.",
  },
];

export default function SupportPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("General support");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  }

  return (
    <>
      <Navbar />
      <div className="bg-zinc-100 px-3 pb-4 pt-[4.75rem] sm:px-5">
        <main className="mx-auto max-w-[88rem] space-y-5">
          {/* Header & Support Information */}
          <section className="rounded-[2.75rem] border border-zinc-200 bg-white px-4 py-14 shadow-card sm:px-8">
            <div className="mx-auto max-w-4xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-700">
                <HelpCircle className="h-3.5 w-3.5" aria-hidden /> Contact &amp; Support
              </span>
              <h1 className="mt-5 text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
                How can we help with your workspace?
              </h1>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-zinc-600">
                Browse quick guides, check frequently asked questions, or send a message directly to our support team.
              </p>

              <div className="mt-8 grid gap-3 text-left sm:grid-cols-3">
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <Mail className="h-4 w-4 text-zinc-800" aria-hidden />
                  <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Email Support</p>
                  <p className="mt-1 text-sm font-semibold text-zinc-950">support@aiwriter.app</p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <MessageSquare className="h-4 w-4 text-zinc-800" aria-hidden />
                  <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Response Time</p>
                  <p className="mt-1 text-sm font-semibold text-zinc-950">Within 1 business day</p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                  <ShieldCheck className="h-4 w-4 text-zinc-800" aria-hidden />
                  <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Supported Formats</p>
                  <p className="mt-1 text-sm font-semibold text-zinc-950">PDF, DOCX, TXT, RTF</p>
                </div>
              </div>
            </div>
          </section>

          {/* Help Center */}
          <section id="help-center" className="rounded-[2.5rem] bg-white px-4 py-12 shadow-card sm:px-8">
            <div className="mx-auto max-w-6xl">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-zinc-800" aria-hidden />
                <h2 className="text-2xl font-bold tracking-tight text-zinc-950">Help Center</h2>
              </div>
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {HELP_TOPICS.map((item) => (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="group flex flex-col justify-between rounded-3xl border border-zinc-200 bg-zinc-50 p-6 transition-all hover:-translate-y-0.5 hover:border-zinc-950 hover:bg-white hover:shadow-card"
                  >
                    <div>
                      <h3 className="font-semibold text-zinc-950">{item.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-600">{item.desc}</p>
                    </div>
                    <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-zinc-800">
                      {item.cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          {/* Contact Form & FAQs */}
          <section className="grid gap-5 lg:grid-cols-2">
            <div id="contact-form" className="rounded-[2.5rem] bg-white p-6 shadow-card sm:p-8">
              <h2 className="text-2xl font-bold tracking-tight text-zinc-950">Send us a message</h2>
              <p className="mt-1.5 text-sm text-zinc-600">Tell us what you need help with and we’ll follow up by email.</p>

              {submitted ? (
                <div className="mt-6 rounded-2xl border border-zinc-200 bg-[#f6f5f2] p-6">
                  <div className="flex items-center gap-2 font-semibold text-zinc-950">
                    <CheckCircle2 className="h-5 w-5" aria-hidden /> Message received
                  </div>
                  <p className="mt-2 text-sm text-zinc-600">
                    Thanks, {name}. We’ve logged your request under <span className="font-medium text-zinc-900">{topic}</span> and will reply to {email}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage("");
                    }}
                    className="mt-4 rounded-full border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:border-zinc-900"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="support-name" className="block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                        Name
                      </label>
                      <input
                        id="support-name"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-[#f6f5f2] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="support-email" className="block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                        Email
                      </label>
                      <input
                        id="support-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-[#f6f5f2] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="support-topic" className="block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                      Topic
                    </label>
                    <select
                      id="support-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-[#f6f5f2] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                    >
                      <option>General support</option>
                      <option>PDF / DOCX / RTF / TXT import &amp; export</option>
                      <option>AI writing &amp; research tools</option>
                      <option>Account &amp; billing</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="support-message" className="block text-xs font-semibold uppercase tracking-wide text-zinc-600">
                      Message
                    </label>
                    <textarea
                      id="support-message"
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Describe how we can help..."
                      className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-[#f6f5f2] p-3.5 text-sm text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-zinc-950 px-6 text-sm font-semibold text-white transition hover:bg-zinc-800"
                  >
                    Send message <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                </form>
              )}
            </div>

            <div id="faqs" className="rounded-[2.5rem] bg-white p-6 shadow-card sm:p-8">
              <h2 className="text-2xl font-bold tracking-tight text-zinc-950">Frequently Asked Questions</h2>
              <p className="mt-1.5 text-sm text-zinc-600">Quick answers about formats, documents, and AI workflows.</p>
              <div className="mt-6 space-y-3">
                {FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className="rounded-2xl border border-zinc-200 bg-[#f6f5f2]">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-zinc-950"
                      >
                        <span>{item.q}</span>
                        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden />
                      </button>
                      {isOpen && (
                        <p className="border-t border-zinc-200/80 px-4 py-3 text-sm leading-relaxed text-zinc-600">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <div className="overflow-hidden rounded-[2.5rem] bg-white shadow-card">
            <Footer />
          </div>
        </main>
      </div>
    </>
  );
}
