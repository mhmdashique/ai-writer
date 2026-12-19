"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  ChevronDown,
  Clock,
  Download,
  FileEdit,
  FilePlus,
  FileText,
  Folder,
  FolderKanban,
  GitCompare,
  Globe,
  Languages,
  LayoutGrid,
  LayoutTemplate,
  Link2,
  ListTree,
  LogOut,
  Maximize2,
  Menu,
  Merge,
  PenLine,
  Quote,
  RefreshCw,
  ScanSearch,
  Settings,
  SlidersHorizontal,
  Smile,
  Sparkles,
  SpellCheck,
  Upload,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { applyTheme, getSavedTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}
interface NavGroup {
  title: string;
  items: NavItem[];
}

const GROUPS: NavGroup[] = [
  {
    title: "WRITING",
    items: [
      { label: "Grammar Fix", href: "/app/writing?op=grammar", icon: SpellCheck },
      { label: "Rewrite & Improve", href: "/app/writing?op=rewrite", icon: PenLine },
      { label: "Expand Text", href: "/app/writing?op=expand", icon: Maximize2 },
      { label: "Summarize", href: "/app/writing?op=summarize", icon: FileText },
      { label: "Translate", href: "/app/writing?op=translate", icon: Languages },
      { label: "Change Tone", href: "/app/writing?op=tone", icon: SlidersHorizontal },
      { label: "Emoji Enhancement", href: "/app/writing?op=emoji-add", icon: Smile },
      { label: "All writing tools", href: "/app/writing", icon: LayoutGrid },
    ],
  },
  {
    title: "DOCUMENTS",
    items: [
      { label: "Create Document", href: "/app/documents/new", icon: FilePlus },
      { label: "Edit Document", href: "/app", icon: FileEdit },
      { label: "Templates", href: "/app/templates", icon: LayoutTemplate },
      { label: "Import", href: "/app/files", icon: Upload },
      { label: "Export", href: "/app/export", icon: Download },
    ],
  },
  {
    title: "RESEARCH",
    items: [
      { label: "Research Topic", href: "/app/research", icon: Globe },
      { label: "Generate Outline", href: "/app/research?mode=outline", icon: ListTree },
      { label: "Summarize Sources", href: "/app/research?mode=summarize", icon: BookOpen },
      { label: "References", href: "/app/research?mode=references", icon: Link2 },
      { label: "Citations", href: "/app/research?mode=citations", icon: Quote },
    ],
  },
  {
    title: "FILE TOOLS",
    items: [
      { label: "Upload & Analyze", href: "/app/files", icon: ScanSearch },
      { label: "Compare Documents", href: "/app/files?mode=compare", icon: GitCompare },
      { label: "Convert Files", href: "/app/files?mode=convert", icon: RefreshCw },
      { label: "Merge Documents", href: "/app/files?mode=merge", icon: Merge },
    ],
  },
  {
    title: "WORKSPACE",
    items: [
      { label: "My Documents", href: "/app/documents", icon: Folder },
      { label: "Writing Projects", href: "/app/projects", icon: FolderKanban },
      { label: "Recent Files", href: "/app/recent", icon: Clock },
      { label: "Saved Templates", href: "/app/templates?tab=saved", icon: Bookmark },
      { label: "Preferences", href: "/app/preferences", icon: Settings },
    ],
  },
];

const QUICK_SERVICES = [
  { label: "Writing Tools", href: "/app/writing", icon: PenLine },
  { label: "Create Document", href: "/app/documents/new", icon: FilePlus },
  { label: "Research Topic", href: "/app/research", icon: Globe },
  { label: "Upload & Analyze", href: "/app/files", icon: ScanSearch },
];

const COLLAPSE_KEY = "aiw_sidebar_collapsed";

function SidebarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [servicesOpen, setServicesOpen] = useState(false);
  const [email, setEmail] = useState<string>("");

  useEffect(() => {
    applyTheme(getSavedTheme());
    try {
      const saved = window.localStorage.getItem(COLLAPSE_KEY);
      if (saved) setCollapsed(JSON.parse(saved) as Record<string, boolean>);
    } catch { /* ignore */ }

    const sb = createClient();
    if (sb) {
      sb.auth.getUser().then(({ data }) => {
        if (data.user?.email) setEmail(data.user.email);
        else if (document.cookie.includes("aiw_mock_user=1")) setEmail("demo@aiwriter.app");
      }).catch(() => {
        if (document.cookie.includes("aiw_mock_user=1")) setEmail("demo@aiwriter.app");
      });
    } else if (document.cookie.includes("aiw_mock_user=1")) {
      setEmail("demo@aiwriter.app");
    }
  }, []);

  function toggleGroup(title: string) {
    setCollapsed((prev) => {
      const next = { ...prev, [title]: !prev[title] };
      try {
        window.localStorage.setItem(COLLAPSE_KEY, JSON.stringify(next));
      } catch { /* ignore */ }
      return next;
    });
  }

  async function signOut() {
    document.cookie = "aiw_mock_user=; path=/; max-age=0";
    const sb = createClient();
    await sb?.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const isActive = (href: string) => {
    const [path, query] = href.split("?");
    if (path !== pathname) return false;
    if (!query) {
      if (pathname === "/app/writing" && searchParams.get("op")) return false;
      if (pathname === "/app/research" && searchParams.get("mode")) return false;
      if (pathname === "/app/files" && searchParams.get("mode")) return false;
      if (pathname === "/app/templates" && searchParams.get("tab") === "saved") return false;
      return true;
    }
    const qp = new URLSearchParams(query);
    for (const [k, v] of qp.entries()) {
      if (searchParams.get(k) !== v) return false;
    }
    return true;
  };

  const pageTitle = (() => {
    for (const g of GROUPS) {
      for (const item of g.items) {
        if (isActive(item.href)) return item.label;
      }
    }
    if (pathname.startsWith("/app/documents/new")) return "Create Document";
    if (pathname.startsWith("/app/documents/")) return "Edit Document";
    return "AI Writer";
  })();

  const content = (
    <div className="flex h-full flex-col bg-[var(--bg-surface)] text-[var(--text-main)]">
      <div className="flex items-center justify-between px-4 py-4">
        <Link href="/" className="flex items-center gap-2.5 font-semibold" onClick={() => setMobileOpen(false)}>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-bg)] text-[var(--primary-fg)]">
            <PenLine className="h-4 w-4" aria-hidden />
          </span>
          <span className="text-[17px] tracking-tight">AI Writer</span>
        </Link>
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      {/* AI Creation Services quick-jump pill */}
      <div
        className="relative px-3 pb-3"
        onKeyDown={(e) => { if (e.key === "Escape") setServicesOpen(false); }}
      >
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={servicesOpen}
          onClick={() => setServicesOpen((v) => !v)}
          className="flex h-10 w-full items-center gap-2 rounded-full bg-[var(--primary-bg)] px-4 text-sm font-semibold text-[var(--primary-fg)] transition-opacity hover:opacity-90"
        >
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
          AI Creation Services
          <ChevronDown className={cn("ml-auto h-4 w-4 shrink-0 transition-transform", servicesOpen && "rotate-180")} aria-hidden />
        </button>
        {servicesOpen && (
          <>
            <button
              type="button"
              aria-hidden="true"
              tabIndex={-1}
              className="fixed inset-0 z-20 cursor-default"
              onClick={() => setServicesOpen(false)}
            />
            <div
              role="menu"
              aria-label="AI Creation Services"
              className="absolute inset-x-3 top-full z-30 mt-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-xl"
            >
              {QUICK_SERVICES.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    role="menuitem"
                    href={item.href}
                    onClick={() => { setServicesOpen(false); setMobileOpen(false); }}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text-main)] hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </div>

      <nav aria-label="Workspace" className="flex-1 space-y-4 overflow-y-auto px-3 pb-4">
        {GROUPS.map((group) => (
          <div key={group.title}>
            <button
              type="button"
              className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              aria-expanded={!collapsed[group.title]}
              onClick={() => toggleGroup(group.title)}
            >
              {group.title}
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", collapsed[group.title] && "-rotate-90")} aria-hidden />
            </button>
            {!collapsed[group.title] && (
              <ul className="mt-1 space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <li key={item.label + item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-[38px] items-center gap-2.5 px-3 py-2 text-sm transition-colors",
                          active
                            ? "rounded-full bg-[var(--primary-bg)] font-semibold text-[var(--primary-fg)]"
                            : "rounded-xl text-[var(--text-muted)] hover:bg-zinc-100 hover:text-[var(--text-main)] dark:hover:bg-zinc-800/70",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border-subtle)] px-4 py-3">
        {email && <p className="mb-2 truncate text-xs font-medium text-[var(--text-muted)]">{email}</p>}
        <button
          type="button"
          onClick={() => void signOut()}
          className="flex min-h-[36px] w-full items-center gap-2 rounded-xl px-2 text-sm font-medium text-[var(--text-muted)] hover:bg-zinc-100 hover:text-[var(--text-main)] dark:hover:bg-zinc-800/70"
        >
          <LogOut className="h-4 w-4" aria-hidden /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile sticky top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 lg:hidden">
        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)]"
          aria-label="Open navigation"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>
        <span className="truncate text-base font-semibold text-[var(--text-main)]">{pageTitle}</span>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[272px] border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-transform lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
        {content}
      </aside>
    </>
  );
}

export function Sidebar() {
  return (
    <Suspense fallback={<aside className="fixed inset-y-0 left-0 hidden w-[272px] border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:block" />}>
      <SidebarInner />
    </Suspense>
  );
}
