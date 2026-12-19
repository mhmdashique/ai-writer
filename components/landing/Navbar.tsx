"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, PenLine, X } from "lucide-react";
import { landing } from "@/content/landing";
import { cn } from "@/lib/utils";

const DIRECT_LINKS = [
  { label: "Features", href: "/#services" },
  { label: "Pricing", href: "/pricing" },
  { label: "Contact", href: "/contact" },
  { label: "FAQ", href: "/faq" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const panel = mobilePanelRef.current;
    const focusables = () =>
      (panel?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []) as NodeListOf<HTMLElement>;
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      } else if (e.key === "Tab") {
        const items = Array.from(focusables());
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b border-zinc-950/[0.06] transition-all",
        scrolled ? "bg-white/95 shadow-sm backdrop-blur-md" : "bg-white/90 backdrop-blur-sm",
      )}
    >
      <nav aria-label="Main" className="mx-auto flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-8 lg:px-12">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 font-semibold text-zinc-950" aria-label={`${landing.brand} home`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950 text-white shadow-sm">
            <PenLine className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-lg tracking-tight">{landing.brand}</span>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {DIRECT_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-950"
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/app"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-zinc-950 px-5 font-sans text-sm font-semibold text-white shadow-sm shadow-zinc-900/20 transition-all hover:bg-zinc-800 active:scale-[0.98]"
          >
            Get Started <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <button
            ref={menuBtnRef}
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-zinc-100 lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div id="mobile-nav" ref={mobilePanelRef} className="border-t border-zinc-200 bg-white lg:hidden">
          <div className="mx-auto max-w-7xl space-y-1 px-4 py-4 sm:px-6">
            {DIRECT_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-2 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100"
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-2 border-t border-zinc-200 pt-3">
              <Link href="/app" onClick={() => setMenuOpen(false)} className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-zinc-950 text-sm font-semibold text-white">
                Get Started <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
