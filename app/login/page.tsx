"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { PenLine } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { Button } from "@/components/ui/button";
import { Input, Label, Alert } from "@/components/ui/fields";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const configured = isSupabaseConfigured();
  const [mode, setMode] = useState<"password" | "magic" | "signup">(
    params.get("mode") === "signup" ? "signup" : "password",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dbMissing, setDbMissing] = useState(false);

  // If Supabase is configured but the migration was never applied, documents
  // inserts fail with HTTP 404 — warn up front with the exact fix.
  useEffect(() => {
    if (!configured) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        const data = (await res.json()) as { database?: string };
        if (!cancelled && data.database === "missing") setDbMissing(true);
      } catch { /* health banner is best-effort */ }
    })();
    return () => { cancelled = true; };
  }, [configured]);

  async function loginAsMockUser() {
    document.cookie = "aiw_mock_user=1; path=/; max-age=86400; SameSite=Lax";
    router.replace("/app");
    router.refresh();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setNotice(null);
    if (mode === "password" && email.trim().toLowerCase() === "demo@aiwriter.app" && password === "demo1234") {
      await loginAsMockUser();
      return;
    }
    if (!configured) {
      setError("Supabase is not configured yet. Use the Mock Test Login below or configure .env.local.");
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    try {
      if (mode === "password") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/app");
        router.refresh();
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setNotice("Account created. If email confirmation is enabled in Supabase, check your inbox, then sign in.");
        setMode("password");
      } else {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: `${window.location.origin}/app` },
        });
        if (error) throw error;
        setNotice("Magic link sent — check your inbox to sign in.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-[18px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-[var(--text-main)]">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-700 dark:from-white dark:to-zinc-300 dark:text-zinc-950 text-white shadow-sm shadow-zinc-900/30">
          <PenLine className="h-5 w-5" aria-hidden />
        </span>
        <span className="text-lg font-semibold">AI Writer</span>
      </div>
      <h1 className="mt-6 text-2xl font-bold tracking-tight">Sign in to your workspace</h1>
      <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">A personal workspace for writing, research and documents.</p>

      {!configured && params.get("error") === "not-configured" && (
        <Alert tone="info" className="mt-4">
          Supabase is not configured yet. Add your project URL and anon key to <code>.env.local</code> (see <code>.env.example</code> and README), then restart.
        </Alert>
      )}
      {dbMissing && (
        <Alert tone="error" className="mt-4">
          Database tables not found (this causes “Could not create document (404)”). Open your Supabase project → SQL Editor → run <code>supabase/migrations/0001_init.sql</code> from this project, then refresh. See README.md.
        </Alert>
      )}
      {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      {notice && <Alert tone="success" className="mt-4">{notice}</Alert>}

      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </div>
        {mode !== "magic" && (
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
        )}
        <Button type="submit" className="w-full" disabled={busy || !configured}>
          {busy ? "Please wait…" : mode === "magic" ? "Send magic link" : mode === "signup" ? "Create account" : "Sign in"}
        </Button>
      </form>

      <div className="mt-5 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-700">Mock Test Login</p>
            <p className="mt-0.5 text-xs text-zinc-500">demo@aiwriter.app · demo1234</p>
          </div>
          <Button type="button" size="sm" onClick={() => void loginAsMockUser()}>
            Test Login →
          </Button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2 text-sm">
        <button type="button" onClick={() => setMode("password")} className={mode === "password" ? "font-semibold text-zinc-600" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"}>Password</button>
        <span aria-hidden className="text-zinc-300">·</span>
        <button type="button" onClick={() => setMode("magic")} className={mode === "magic" ? "font-semibold text-zinc-600" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"}>Magic link</button>
        <span aria-hidden className="text-zinc-300">·</span>
        <button type="button" onClick={() => setMode("signup")} className={mode === "signup" ? "font-semibold text-zinc-600" : "text-zinc-500 hover:text-zinc-900 dark:hover:text-white"}>First-time setup</button>
      </div>
      <p className="mt-4 text-xs text-zinc-400">After creating the owner account, turn off public sign-ups in Supabase (Authentication → Providers).</p>
      <Link href="/" className="mt-5 inline-block text-sm text-zinc-600 hover:underline dark:text-zinc-400">← Back to AI Writer</Link>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] px-4 py-12">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
