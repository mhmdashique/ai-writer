"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, HelpCircle, Mail, MessageSquare, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/LandingSections";

const TOPICS = [
  "General Inquiry",
  "PDF / DOCX / RTF / TXT",
  "AI Writing Tools",
  "Billing & Enterprise",
] as const;

export default function ContactPage() {
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>("General Inquiry");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSent(true);
  }

  return (
    <div className="bg-editorial-grid min-h-screen text-zinc-950">
      <Navbar />
      <main className="pt-16">
        {/* Top Banner */}
        <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-zinc-950 px-6 py-14 text-white shadow-2xl sm:px-12 lg:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10 bg-white/[0.04]"
            />
            <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-200">
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden /> Contact Us
                </span>
                <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
                  Let’s talk about your writing workflow.
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                  Questions about AI Writer, document formats, or team plans? Send us a note and our team will reply within one business day.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-zinc-200">
                  support@aiwriter.app
                </span>
                <span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-zinc-200">
                  &lt; 24h Response
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left Info Column */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-3xl border border-zinc-200 bg-zinc-50/70 p-6">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-zinc-950 text-white">
                    <Mail className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-zinc-950">Email Support</h2>
                    <p className="mt-1 text-sm text-zinc-600">For product help, account questions, or feedback.</p>
                    <p className="mt-2 text-sm font-semibold text-zinc-950">support@aiwriter.app</p>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-zinc-200 bg-zinc-50/70 p-6">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-zinc-950 text-white">
                    <Clock className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-zinc-950">Response Window</h2>
                    <p className="mt-1 text-sm text-zinc-600">Monday – Friday · Replies within 1 business day.</p>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-zinc-200 bg-zinc-50/70 p-6">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-zinc-950 text-white">
                    <ShieldCheck className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-zinc-950">Supported Document Formats</h2>
                    <p className="mt-1 text-sm text-zinc-600">Full import and export support for PDF, DOCX, TXT, and RTF.</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-3xl border border-zinc-200 bg-white p-6 shadow-card">
                <div className="flex items-center gap-3">
                  <HelpCircle className="h-5 w-5 text-zinc-950" aria-hidden />
                  <div>
                    <p className="text-sm font-bold text-zinc-950">Looking for quick answers?</p>
                    <p className="text-xs text-zinc-500">Check our frequently asked questions.</p>
                  </div>
                </div>
                <Link
                  href="/faq"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-zinc-950 px-4 text-xs font-semibold text-white transition hover:bg-zinc-800"
                >
                  FAQ <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
            </div>

            {/* Right Form Column */}
            <div className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-card sm:p-10 lg:col-span-7">
              <h2 className="text-2xl font-bold tracking-tight text-zinc-950">Send a Message</h2>
              <p className="mt-1 text-sm text-zinc-500">Pick a topic below and tell us how we can help.</p>

              {sent ? (
                <div className="mt-8 rounded-2xl border border-zinc-200 bg-zinc-50 p-6">
                  <p className="flex items-center gap-2 text-base font-bold text-zinc-950">
                    <CheckCircle2 className="h-5 w-5" aria-hidden /> Message received
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                    Thanks, {name}. Your <span className="font-semibold text-zinc-900">{topic}</span> enquiry has been logged and we’ll reply to {email}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSent(false);
                      setMessage("");
                    }}
                    className="mt-5 rounded-full bg-zinc-950 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={submit} className="mt-6 space-y-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Topic</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {TOPICS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTopic(t)}
                          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                            topic === t
                              ? "bg-zinc-950 text-white shadow-sm"
                              : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-950"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="block text-xs font-semibold uppercase tracking-wide text-zinc-500">
                        Name
                      </label>
                      <input
                        id="contact-name"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="mt-1.5 w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-900 focus:border-zinc-950 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-semibold uppercase tracking-wide text-zinc-500">
                        Email
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1.5 w-full rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-900 focus:border-zinc-950 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-xs font-semibold uppercase tracking-wide text-zinc-500">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="How can we help?"
                      className="mt-1.5 w-full rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-900 focus:border-zinc-950 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-zinc-950 text-sm font-semibold text-white shadow-md shadow-zinc-950/15 transition hover:bg-zinc-800"
                  >
                    Send Message <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        <Footer />
      </main>
    </div>
  );
}
