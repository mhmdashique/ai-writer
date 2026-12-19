"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, Monitor, Moon, Sun, Trash2 } from "lucide-react";
import { LANGUAGES, OPERATIONS, TONES, type WritingOperation } from "@/lib/ai-operations";
import { supabaseOrThrow, currentUserId, dbErrorMessage } from "@/lib/workspace";
import { createClient } from "@/lib/supabase/client";
import { applyTheme, getSavedTheme, type ThemeMode } from "@/lib/theme";
import type { SavedPromptRow, UserPreferences } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Select, Label, Alert } from "@/components/ui/fields";
import { Card, PageHeader } from "@/components/shared/WorkspacePrimitives";
import { cn } from "@/lib/utils";

export default function PreferencesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tone, setTone] = useState("professional");
  const [language, setLanguage] = useState("English");
  const [model, setModel] = useState("");
  const [theme, setTheme] = useState<ThemeMode>("system");
  const [prompts, setPrompts] = useState<SavedPromptRow[]>([]);
  const [pName, setPName] = useState("");
  const [pOp, setPOp] = useState<WritingOperation>("custom");
  const [pInstruction, setPInstruction] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTheme(getSavedTheme());
  }, []);

  function changeTheme(next: ThemeMode) {
    setTheme(next);
    applyTheme(next);
    setNotice(`Theme set to ${next}.`);
  }

  async function signOut() {
    document.cookie = "aiw_mock_user=; path=/; max-age=0";
    const sb = createClient();
    await sb?.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function load() {
    try {
      const sb = supabaseOrThrow();
      const userId = await currentUserId();
      const [{ data: pref }, { data: ps, error: e2 }] = await Promise.all([
        sb.from("user_preferences").select("preferences").eq("user_id", userId).maybeSingle(),
        sb.from("saved_prompts").select("*").order("created_at", { ascending: false }),
      ]);
      if (e2) throw new Error(e2.message);
      const prefs = (pref?.preferences ?? {}) as UserPreferences;
      if (prefs.defaultTone) setTone(String(prefs.defaultTone));
      if (prefs.defaultLanguage) setLanguage(String(prefs.defaultLanguage));
      if (prefs.aiModel) setModel(String(prefs.aiModel));
      setPrompts((ps ?? []) as SavedPromptRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your preferences.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void Promise.resolve().then(load); }, []);

  async function savePrefs(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setBusy(true);
    try {
      const sb = supabaseOrThrow();
      const userId = await currentUserId();
      const preferences: UserPreferences = { defaultTone: tone, defaultLanguage: language, aiModel: model.trim() || undefined };
      const { error } = await sb.from("user_preferences").upsert(
        { user_id: userId, preferences, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      );
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setNotice("Preferences saved. They are applied as defaults in the writing tools.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save preferences.");
    } finally {
      setBusy(false);
    }
  }

  async function savePrompt(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!pName.trim()) { setError("Give the saved prompt a name."); return; }
    try {
      const sb = supabaseOrThrow();
      const userId = await currentUserId();
      const { error } = await sb.from("saved_prompts").insert({
        user_id: userId, name: pName.trim(), operation: pOp, instruction: pInstruction.trim(), options: {},
      });
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setPName(""); setPInstruction("");
      setNotice("Saved prompt created.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the prompt.");
    }
  }

  async function removePrompt(p: SavedPromptRow) {
    try {
      const sb = supabaseOrThrow();
      const { error } = await sb.from("saved_prompts").delete().eq("id", p.id);
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setPrompts((l) => l.filter((x) => x.id !== p.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete the prompt.");
    }
  }

  if (loading) return <p className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading preferences…</p>;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Preferences"
        subtitle="Your default writing settings, appearance, and reusable saved prompts."
        actions={
          <Button variant="outline" onClick={() => void signOut()}>
            <LogOut className="h-4 w-4" aria-hidden /> Sign out
          </Button>
        }
      />
      {error && <Alert tone="error">{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <Card>
        <h2 className="text-[17px] font-semibold">Appearance</h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Choose light, dark, or match your system setting.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {([
            { id: "light", label: "Light", icon: Sun },
            { id: "dark", label: "Dark", icon: Moon },
            { id: "system", label: "System", icon: Monitor },
          ] as const).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => changeTheme(id)}
              className={cn(
                "inline-flex h-[38px] items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors",
                theme === id
                  ? "border-[var(--primary-bg)] bg-[var(--primary-bg)] text-[var(--primary-fg)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:border-[var(--text-main)]",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </button>
          ))}
        </div>
      </Card>

      <form onSubmit={savePrefs} className="mt-6 space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="font-semibold">Writing defaults</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="def-tone">Default tone</Label>
            <Select id="def-tone" value={tone} onChange={(e) => setTone(e.target.value)}>{TONES.map((t) => <option key={t}>{t}</option>)}</Select></div>
          <div><Label htmlFor="def-lang">Default language</Label>
            <Select id="def-lang" value={language} onChange={(e) => setLanguage(e.target.value)}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</Select></div>
        </div>
        <div><Label htmlFor="def-model">Preferred AI model (note for your deployment)</Label>
          <Input id="def-model" value={model} onChange={(e) => setModel(e.target.value)} placeholder="Set AI_MODEL in .env.local — this field records your preference" />
          <p className="mt-1 text-xs text-zinc-400">The active model is configured on the server via AI_PROVIDER / AI_MODEL. Your stored preference is shown here for reference.</p></div>
        <Button type="submit" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} Save preferences</Button>
      </form>

      <form onSubmit={savePrompt} className="mt-4 space-y-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="font-semibold">New saved prompt</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="sp-name">Name</Label><Input id="sp-name" value={pName} onChange={(e) => setPName(e.target.value)} placeholder="e.g. Shorten for LinkedIn" /></div>
          <div><Label htmlFor="sp-op">Operation</Label>
            <Select id="sp-op" value={pOp} onChange={(e) => setPOp(e.target.value as WritingOperation)}>{OPERATIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</Select></div>
        </div>
        <div><Label htmlFor="sp-ins">Instruction</Label><Textarea id="sp-ins" rows={3} value={pInstruction} onChange={(e) => setPInstruction(e.target.value)} placeholder="e.g. Condense to at most 60 words; keep a friendly tone" /></div>
        <Button type="submit">Save prompt</Button>
      </form>

      <h2 className="mt-8 font-semibold">Your saved prompts</h2>
      {prompts.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-500">None yet — saved prompts appear here and in the Writing Tools panel.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {prompts.map((p) => (
            <li key={p.id} className="flex items-start gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <span className="flex-1">
                <span className="font-medium">{p.name}</span>
                <span className="block text-xs text-zinc-400">{p.operation}</span>
                {p.instruction && <span className="mt-1 block text-sm text-zinc-600 dark:text-zinc-300">{p.instruction}</span>}
              </span>
              <button type="button" onClick={() => void removePrompt(p)} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-50 hover:text-zinc-600 dark:hover:bg-zinc-950" aria-label={`Delete prompt ${p.name}`}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
