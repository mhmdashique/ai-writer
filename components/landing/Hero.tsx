import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { landing } from "@/content/landing";

export function Hero() {
  const { hero } = landing;

  return (
    <section
      className="relative overflow-hidden border-b border-zinc-200/70 bg-transparent px-4 pb-20 pt-14 sm:px-8 lg:px-12 lg:pb-24 lg:pt-20"
      aria-labelledby="hero-heading"
    >
      {/* Minimalist dot-grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#e4e4e7_1px,transparent_1px)] [background-size:22px_22px] opacity-60 [mask-image:radial-gradient(ellipse_75%_60%_at_50%_20%,#000_50%,transparent_100%)]"
      />

      <div className="relative mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-700">
          <Sparkles className="h-3.5 w-3.5 text-zinc-950" aria-hidden />
          All-in-One AI Writing Workspace
        </span>

        <h1
          id="hero-heading"
          className="animate-fade-up mt-6 text-4xl font-extrabold leading-[1.06] tracking-tight text-zinc-950 sm:text-5xl lg:text-[3.75rem]"
        >
          Write, research, and export{" "}
          <span className="text-zinc-400">professional documents.</span>
        </h1>

        <p
          className="animate-fade-up mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg"
          style={{ animationDelay: "70ms" }}
        >
          {hero.subheading}
        </p>

        <div
          className="animate-fade-up mt-8 flex flex-wrap items-center justify-center gap-3"
          style={{ animationDelay: "130ms" }}
        >
          <Link
            href="/app"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-zinc-950 px-7 text-sm font-semibold text-white shadow-lg shadow-zinc-950/15 transition-all hover:-translate-y-0.5 hover:bg-zinc-800 active:scale-[0.98]"
          >
            Start Writing <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <a
            href="#services"
            className="inline-flex h-12 items-center rounded-full border border-zinc-300 bg-white px-7 text-sm font-semibold text-zinc-900 transition-all hover:-translate-y-0.5 hover:border-zinc-950 active:scale-[0.98]"
          >
            Explore Features
          </a>
        </div>
      </div>
    </section>
  );
}
