"use client";

import { Crown } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/LandingSections";
import { PricingSection } from "@/components/landing/PricingSection";

export default function PricingPage() {
  return (
    <div className="bg-editorial-grid min-h-screen text-zinc-950">
      <Navbar />
      <main className="pt-16">
        {/* Top Dark Banner (same style & alignment as Contact & FAQ) */}
        <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-zinc-950 px-6 py-14 text-white shadow-2xl sm:px-12 lg:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10 bg-white/[0.04]"
            />
            <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-200">
                  <Crown className="h-3.5 w-3.5" aria-hidden /> Pricing
                </span>
                <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
                  Plans built for every writer and team.
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                  Start free with core AI writing tools and PDF, DOCX, TXT, and RTF export. Upgrade anytime as your workspace grows.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-zinc-200">
                  No lock-in
                </span>
                <span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-zinc-200">
                  Save 20% yearly
                </span>
              </div>
            </div>
          </div>
        </section>

        <PricingSection />

        <Footer />
      </main>
    </div>
  );
}
