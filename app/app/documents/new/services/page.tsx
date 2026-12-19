"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { DOCUMENT_SERVICES } from "@/lib/document-services";
import { cn } from "@/lib/utils";

function ServicesInner() {
  const params = useSearchParams();
  const type = (params.get("type") || "Document").trim() || "Document";

  return (
    <div className="mx-auto max-w-6xl">
      <Link href={`/app/documents/new?type=${encodeURIComponent(type)}`} className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to document type
      </Link>

      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-600 dark:text-zinc-400">Step 2 of 3</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Choose an AI service</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          Select how you want to work on your <span className="font-medium text-zinc-900 dark:text-zinc-100">{type}</span>. You can switch tools later.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-200 bg-zinc-50/80 px-4 py-3 text-sm dark:border-zinc-800 dark:bg-zinc-900/60">
        <CheckCircle2 className="h-4 w-4 text-zinc-600" aria-hidden />
        <span className="text-zinc-500">Document type:</span>
        <span className="font-medium text-zinc-900 dark:text-zinc-100">{type}</span>
        <Link href="/app/documents/new" className="ml-auto text-zinc-600 hover:underline dark:text-zinc-400">Change</Link>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DOCUMENT_SERVICES.map((service) => {
          const Icon = service.icon;
          const primary = service.id === "generate";
          return (
            <Link
              key={service.id}
              href={service.href(type)}
              className={cn(
                "group flex flex-col rounded-3xl border p-5 transition-all hover:-translate-y-0.5 hover:shadow-md",
                primary
                  ? "border-zinc-200 bg-gradient-to-b from-zinc-50/80 to-white dark:border-zinc-900 dark:from-zinc-950/30 dark:to-zinc-900"
                  : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className={cn("flex h-11 w-11 items-center justify-center rounded-xl", primary ? "bg-zinc-950 dark:bg-white dark:text-zinc-950 text-white" : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200")}>
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide", primary ? "bg-zinc-100 text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300")}>
                  {service.tag}
                </span>
              </div>
              <h2 className="mt-5 text-lg font-semibold text-zinc-900 dark:text-zinc-100">{service.name}</h2>
              <p className="mt-2 flex-1 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{service.description}</p>
              <span className={cn("mt-5 inline-flex items-center gap-1.5 text-sm font-medium", primary ? "text-zinc-700 dark:text-zinc-300" : "text-zinc-700 dark:text-zinc-300")}>
                Use this service <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default function ServicesPage() {
  return (
    <Suspense fallback={<p className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading services…</p>}>
      <ServicesInner />
    </Suspense>
  );
}
