import * as React from "react";
import { cn } from "@/lib/utils";

const inputCls =
  "flex min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 font-sans text-sm text-[var(--text-main)] transition placeholder:text-[var(--text-muted)] focus-visible:border-[var(--text-main)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--text-main)]/20 disabled:cursor-not-allowed disabled:opacity-60";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(inputCls, className)} {...props} />,
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(inputCls, "h-auto min-h-24 py-2.5 leading-relaxed", className)} {...props} />
  ),
);
Textarea.displayName = "Textarea";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block font-sans text-[13px] font-semibold text-[var(--text-main)]", className)} {...props} />;
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(inputCls, "appearance-none pr-8", className)} {...props} />;
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-[22px]",
        className,
      )}
      {...props}
    />
  );
}

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-zinc-300 bg-zinc-100 px-2.5 py-0.5 font-sans text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200",
        className,
      )}
      {...props}
    />
  );
}

export function Alert({ tone = "info", className, ...props }: React.HTMLAttributes<HTMLDivElement> & { tone?: "info" | "error" | "success" }) {
  const tones = {
    info: "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-main)]",
    error: "border-[#f2c4c4] bg-[var(--removed-bg)] text-[var(--removed-fg)]",
    success: "border-[#bde5c9] bg-[var(--added-bg)] text-[var(--added-fg)]",
  };
  return (
    <div role={tone === "error" ? "alert" : "status"} aria-live={tone === "error" ? "assertive" : "polite"} className={cn("rounded-2xl border px-4 py-3 font-sans text-sm leading-relaxed", tones[tone], className)} {...props} />
  );
}
