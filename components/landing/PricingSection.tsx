"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

export function PricingSection() {
  const [yearly, setYearly] = useState(false);
  const proPrice = yearly ? "$7.99" : "$9.99";

  return (
    <section id="pricing" aria-labelledby="pricing-heading" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-block rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-zinc-700">
            Pricing
          </span>
          <h2 id="pricing-heading" className="mt-3 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            Simple &amp; Transparent Pricing
          </h2>
          <p className="mt-2 max-w-xl text-sm text-zinc-600 sm:text-base">
            Choose the plan that fits your writing workflow. Upgrade or cancel anytime.
          </p>
        </div>

        <div className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-100 p-1">
          <button
            type="button"
            onClick={() => setYearly(false)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              !yearly ? "bg-zinc-950 text-white" : "text-zinc-700"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setYearly(true)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              yearly ? "bg-zinc-950 text-white" : "text-zinc-700"
            }`}
          >
            Yearly · Save 20%
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Free Plan */}
        <div className="flex flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-7 shadow-card">
          <div>
            <h3 className="text-lg font-bold text-zinc-950">Free Plan</h3>
            <p className="mt-1 text-xs text-zinc-500">Perfect for getting started</p>
            <p className="mt-6 text-4xl font-extrabold text-zinc-950">
              $0 <span className="text-sm font-medium text-zinc-500">/ month</span>
            </p>
            <ul className="mt-6 space-y-3 text-sm text-zinc-700">
              {["Access to core AI writing tools", "PDF, DOCX, TXT & RTF export", "Rich editor & document types"].map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-zinc-950" aria-hidden /> {f}
                </li>
              ))}
            </ul>
          </div>
          <Link
            href="/app"
            className="mt-8 inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-zinc-950 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            Get Started <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        {/* Pro Plan */}
        <div className="relative flex flex-col justify-between rounded-3xl border-2 border-zinc-950 bg-zinc-950 p-7 text-white shadow-2xl">
          <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full border border-zinc-200 bg-white px-3 py-0.5 text-[11px] font-bold uppercase tracking-wide text-zinc-950">
            Most Popular
          </span>
          <div>
            <h3 className="text-lg font-bold">Pro Plan</h3>
            <p className="mt-1 text-xs text-zinc-400">For professionals &amp; creators</p>
            <p className="mt-6 text-4xl font-extrabold">
              {proPrice} <span className="text-sm font-medium text-zinc-400">/ month</span>
            </p>
            <ul className="mt-6 space-y-3 text-sm text-zinc-200">
              {[
                "Unlimited AI writing & rewrites",
                "Deep research & source citations",
                "Compare, convert & merge files",
                "Priority support & version history",
              ].map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-white" aria-hidden /> {f}
                </li>
              ))}
            </ul>
          </div>
          <Link
            href="/app"
            className="mt-8 inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-white text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
          >
            Upgrade Now <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>

        {/* Enterprise */}
        <div className="flex flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-7 shadow-card">
          <div>
            <h3 className="text-lg font-bold text-zinc-950">Enterprise</h3>
            <p className="mt-1 text-xs text-zinc-500">For teams &amp; organizations</p>
            <p className="mt-6 text-3xl font-extrabold text-zinc-950">Contact Us</p>
            <ul className="mt-6 space-y-3 text-sm text-zinc-700">
              {["Custom workflows & templates", "Dedicated account support", "Flexible team billing"].map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-zinc-950" aria-hidden /> {f}
                </li>
              ))}
            </ul>
          </div>
          <Link
            href="/contact"
            className="mt-8 inline-flex h-11 items-center justify-center rounded-full border border-zinc-300 bg-white text-sm font-semibold text-zinc-950 transition hover:border-zinc-950"
          >
            Contact Sales
          </Link>
        </div>
      </div>
    </section>
  );
}
