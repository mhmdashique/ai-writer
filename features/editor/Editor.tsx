"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useEditor, EditorContent, type Editor as TiptapEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import type { JSONContent } from "@tiptap/core";
import {
  Bold, Italic, Strikethrough, Code, Heading1, Heading2, Heading3,
  List, ListOrdered, Quote, Link2, Undo2, Redo2, Table2, Search, X,
  Sparkles, Bot, History, Download, Focus, PanelRight, Check, RefreshCw,
  FileText, ChevronRight, Save, Loader2,
} from "lucide-react";
import { OPERATIONS, TONES, LANGUAGES, type WritingOperation } from "@/lib/ai-operations";
import { extractText, plainTextToTiptap } from "@/lib/tiptap/blocks";
import { runActionStream, runAssistant, aiIntroConclusion, exportDocument } from "@/lib/ai-client";
import { supabaseOrThrow, currentUserId, dbErrorMessage } from "@/lib/workspace";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Select, Label, Alert, Badge } from "@/components/ui/fields";
import { cn } from "@/lib/utils";

const WHOLE_DOC_OPS: WritingOperation[] = ["summarize", "consistency"];
const ASSISTANT_EXAMPLES = [
  "Make this paragraph more professional.",
  "Expand this section with more detail.",
  "Rewrite this chapter in a formal style.",
  "Improve transitions between these paragraphs.",
  "Check the document for inconsistencies.",
  "Create a conclusion based on the existing content.",
];

interface Proposal {
  from: number; to: number; original: string; revised: string;
  instruction: string; streaming: boolean;
}
interface VersionRow { id: string; label: string | null; created_at: string; }

export function Editor({ documentId, docType, initialTitle, initialContent, serverUpdatedAt, initialProjectId }: {
  documentId: string;
  docType: string;
  initialTitle: string;
  initialContent: JSONContent;
  serverUpdatedAt: string;
  initialProjectId?: string | null;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [counts, setCounts] = useState({ words: 0, characters: 0 });
  const [selectionText, setSelectionText] = useState("");
  const [focusMode, setFocusMode] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [find, setFind] = useState("");
  const [replace, setReplace] = useState("");
  const [findCount, setFindCount] = useState(0);
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [assistantText, setAssistantText] = useState("");
  const [assistantReport, setAssistantReport] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [tone, setTone] = useState<string>("formal");
  const [language, setLanguage] = useState<string>("Spanish");
  const [customInstruction, setCustomInstruction] = useState("");
  const [versions, setVersions] = useState<VersionRow[]>([]);
  const [recovered, setRecovered] = useState<JSONContent | null>(null);
  const [headings, setHeadings] = useState<{ level: number; text: string; pos: number }[]>([]);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [projectId, setProjectId] = useState<string>(initialProjectId ?? "");

  useEffect(() => {
    (async () => {
      try {
        const sb = supabaseOrThrow();
        const { data } = await sb.from("projects").select("id,name").order("name");
        setProjects((data ?? []) as { id: string; name: string }[]);
      } catch { /* picker is optional enrichment */ }
    })();
  }, []);

  async function changeProject(next: string) {
    setProjectId(next);
    try {
      const sb = supabaseOrThrow();
      const { error } = await sb.from("documents").update({ project_id: next || null }).eq("id", documentId);
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setNotice(next ? "Document moved to project." : "Document removed from project.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change the project.");
    }
  }
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const userIdRef = useRef<string | null>(null);
  const latestContent = useRef<JSONContent>(initialContent);
  const latestTitle = useRef(initialTitle);

  const refreshHeadings = useCallback((ed: TiptapEditor) => {
    const list: { level: number; text: string; pos: number }[] = [];
    ed.state.doc.descendants((node, pos) => {
      if (node.type.name === "heading") {
        list.push({ level: Number(node.attrs.level ?? 2), text: node.textContent, pos });
      }
    });
    setHeadings(list);
  }, []);

  const persistLocal = useCallback((content: JSONContent, t: string) => {
    try {
      localStorage.setItem(`aiwriter-doc-${documentId}`, JSON.stringify({ content, title: t, savedAt: Date.now() }));
    } catch { /* storage full/unavailable — server autosave still applies */ }
  }, [documentId]);

  const saveToServer = useCallback(async () => {
    setSaveState("saving");
    try {
      const sb = supabaseOrThrow();
      const { error } = await sb.from("documents").update({
        content: latestContent.current,
        title: latestTitle.current.trim() || "Untitled document",
        updated_at: new Date().toISOString(),
      }).eq("id", documentId);
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }, [documentId]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      // StarterKit v3 already registers Link — configure it there instead of adding it twice.
      StarterKit.configure({ link: { openOnClick: false, autolink: true } }),
      TableKit.configure({ table: { resizable: true } }),
      Placeholder.configure({ placeholder: "Start writing… select text to use AI actions." }),
      CharacterCount,
    ],
    content: initialContent,
    editorProps: { attributes: { class: "tiptap" } },
    onCreate: ({ editor: ed }) => {
      refreshHeadings(ed);
      const cc = (ed.storage as { characterCount?: { words: () => number; characters: () => number } }).characterCount;
      if (cc) setCounts({ words: cc.words(), characters: cc.characters() });
      currentUserId().then((id) => { userIdRef.current = id; }).catch(() => undefined);
      // Recovery: a newer local copy (crash/refresh before server save) is offered.
      try {
        const raw = localStorage.getItem(`aiwriter-doc-${documentId}`);
        if (raw) {
          const parsed = JSON.parse(raw) as { content: JSONContent; title: string; savedAt: number };
          if (parsed.savedAt > new Date(serverUpdatedAt).getTime() &&
              JSON.stringify(parsed.content) !== JSON.stringify(latestContent.current)) {
            setRecovered(parsed.content);
          }
        }
      } catch { /* ignore corrupt local copy */ }
    },
    onUpdate: ({ editor: ed }) => {
      latestContent.current = ed.getJSON();
      persistLocal(latestContent.current, latestTitle.current);
      refreshHeadings(ed);
      const cc = (ed.storage as { characterCount?: { words: () => number; characters: () => number } }).characterCount;
      if (cc) setCounts({ words: cc.words(), characters: cc.characters() });
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => { void saveToServer(); }, 1200);
    },
    onSelectionUpdate: ({ editor: ed }) => {
      const { from, to, empty } = ed.state.selection;
      setSelectionText(empty ? "" : ed.state.doc.textBetween(from, to, "\n"));
    },
  });

  useEffect(() => {
    latestTitle.current = title;
    if (editor) persistLocal(latestContent.current, title);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { void saveToServer(); }, 1200);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title]);

  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    abortRef.current?.abort();
    // Final local persist for recovery (server save may not complete on unmount).
    persistLocal(latestContent.current, latestTitle.current);
  }, [persistLocal]);

{}  function selectionRange(ed: TiptapEditor) {
    const { from, to, empty } = ed.state.selection;
    return { from, to, empty };
  }

  async function runOp(op: WritingOperation) {
    if (!editor) return;
    setError(null); setNotice(null); setAssistantReport(null);
    const { from, to, empty } = selectionRange(editor);
    const wholeDoc = empty && WHOLE_DOC_OPS.includes(op);
    const text = empty ? (wholeDoc ? editor.getText() : "") : editor.state.doc.textBetween(from, to, "\n");
    if (!text.trim()) {
      setError("Select a sentence, paragraph or section first — or use Summarize / Check Consistency to run on the whole document.");
      return;
    }
    const prop: Proposal = {
      from: wholeDoc ? 0 : from,
      to: wholeDoc ? editor.state.doc.content.size : to,
      original: text, revised: "", instruction: op, streaming: true,
    };
    setProposal(prop);
    setBusy(true);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const result = await runActionStream(op, text, {
        tone: op === "tone" ? tone : undefined,
        targetLanguage: op === "translate" ? language : undefined,
        customInstruction: customInstruction.trim() || undefined,
        context: op === "consistency" ? undefined : headings.map((h) => h.text).join(" · "),
      }, (acc) => setProposal((p) => (p ? { ...p, revised: acc } : p)), ctrl.signal);
      setProposal((p) => (p ? { ...p, revised: result, streaming: false } : p));
    } catch (e) {
      setProposal(null);
      setError(e instanceof Error ? e.message : "AI request failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function submitAssistant() {
    if (!editor) return;
    const instruction = assistantText.trim();
    if (!instruction) return;
    setError(null); setNotice(null); setAssistantReport(null);
    const { from, to, empty } = selectionRange(editor);
    const selection = empty ? undefined : editor.state.doc.textBetween(from, to, "\n");
    const docText = extractText(editor.getJSON());
    setBusy(true);
    try {
      const { result, isReport } = await runAssistant(instruction, docText, selection);
      if (isReport) {
        setAssistantReport(result);
      } else if (selection) {
        setProposal({ from, to, original: selection, revised: result, instruction, streaming: false });
      } else {
        // Document-wide new content: introduction goes after the first heading, conclusions at the end.
        const lower = instruction.toLowerCase();
        let at = editor.state.doc.content.size;
        if (lower.includes("introduction") || lower.includes("intro")) {
          const firstHeading = headings[0];
          if (firstHeading) {
            let end = editor.state.doc.content.size;
            editor.state.doc.descendants((node, pos) => {
              if (end !== editor.state.doc.content.size) return;
              if (node.type.name === "heading" && pos > firstHeading.pos) end = pos;
            });
            at = end;
          }
        }
        setProposal({ from: at, to: at, original: "", revised: result, instruction, streaming: false });
      }
      setAssistantText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Assistant request failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function runIntroConclusion(part: "introduction" | "conclusion") {
    if (!editor) return;
    setError(null); setNotice(null);
    setBusy(true);
    try {
      const { text } = await aiIntroConclusion(extractText(editor.getJSON()), part, tone);
      let at = editor.state.doc.content.size;
      if (part === "introduction") {
        const firstHeading = headings[0];
        if (firstHeading) {
          editor.state.doc.descendants((node, pos) => {
            if (node.type.name === "heading" && pos > firstHeading.pos && at === editor.state.doc.content.size) at = pos;
          });
        }
      }
      setProposal({ from: at, to: at, original: "", revised: text, instruction: part, streaming: false });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not generate. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  function acceptProposal() {
    if (!editor || !proposal) return;
    const nodes = plainTextToTiptap(proposal.revised).content ?? [];
    const { from, to } = proposal;
    const parentFrom = editor.state.doc.resolve(Math.min(from, editor.state.doc.content.size)).parent.type.name;
    const parentTo = editor.state.doc.resolve(Math.min(to, editor.state.doc.content.size)).parent.type.name;
    if (nodes.length === 1 && nodes[0].type === "paragraph" && parentFrom === "paragraph" && parentTo === "paragraph" && nodes[0].content?.length) {
      editor.commands.insertContentAt({ from, to }, nodes[0].content);
    } else {
      editor.commands.insertContentAt({ from, to }, nodes);
    }
    setProposal(null);
    setNotice("Change applied. Use Undo (Ctrl+Z) to reverse it.");
  }

  function insertLink() {
    if (!editor) return;
    const url = window.prompt("Link URL:");
    if (url) editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }

  function doReplaceAll() {
    if (!editor || !find) return;
    const tr = editor.state.tr;
    const found: { from: number; to: number }[] = [];
    editor.state.doc.descendants((node, pos) => {
      if (!node.isText || !node.text) return;
      let idx = node.text.indexOf(find);
      while (idx !== -1) {
        found.push({ from: pos + idx, to: pos + idx + find.length });
        idx = node.text.indexOf(find, idx + find.length);
      }
    });
    for (let i = found.length - 1; i >= 0; i--) {
      tr.replaceWith(found[i].from, found[i].to, editor.schema.text(replace));
    }
    editor.view.dispatch(tr);
    setFindCount(found.length);
    setNotice(found.length ? `Replaced ${found.length} occurrence(s) of “${find}”.` : `“${find}” was not found.`);
  }

  async function loadVersions() {
    try {
      const sb = supabaseOrThrow();
      const { data, error } = await sb.from("document_versions")
        .select("id,label,created_at").eq("document_id", documentId)
        .order("created_at", { ascending: false }).limit(50);
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setVersions((data ?? []) as VersionRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load versions.");
    }
  }

  async function snapshot(label: string) {
    if (!editor) return;
    try {
      const sb = supabaseOrThrow();
      const userId = userIdRef.current ?? (await currentUserId());
      const { error } = await sb.from("document_versions").insert({
        user_id: userId, document_id: documentId, label,
        content: editor.getJSON(),
      });
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      setNotice(`Version saved: ${label}`);
      await loadVersions();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save a version snapshot.");
    }
  }

  async function restoreVersion(id: string) {
    if (!editor) return;
    try {
      const sb = supabaseOrThrow();
      const { data, error } = await sb.from("document_versions").select("content").eq("id", id).single();
      if (error) throw new Error(dbErrorMessage(error, "Database request failed."));
      await snapshot("Before restore");
      editor.commands.setContent((data.content ?? undefined) as JSONContent);
      setNotice("Version restored. Your previous text was saved as a version first.");
      setVersionsOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not restore that version.");
    }
  }

  async function doExport(format: "docx" | "pdf" | "rtf" | "txt") {
    if (!editor) return;
    setError(null);
    try {
      const filename = await exportDocument({ content: editor.getJSON(), format, title, documentId });
      setNotice(`Exported ${filename} (also saved to your files).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed. Please retry.");
    }
  }

  const toolBtn = "flex h-8 w-8 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-800";
  const toolActive = "bg-zinc-50 text-zinc-700 dark:bg-zinc-950 dark:text-zinc-300";

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Document title"
          className="h-11 max-w-md text-lg font-semibold"
        />
        <Badge>{docType}</Badge>
        <Select value={projectId} onChange={(e) => void changeProject(e.target.value)} aria-label="Project" className="h-9 w-44 text-xs">
          <option value="">No project</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
        <span className="flex items-center gap-1.5 text-sm text-zinc-500" role="status">
          {saveState === "saving" ? <><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Autosaving…</>
            : saveState === "error" ? <span className="text-zinc-600">Autosave failed — text kept locally, retrying on next change</span>
            : "Autosaved"}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => { setVersionsOpen((v) => !v); if (!versionsOpen) void loadVersions(); }}>
            <History className="h-4 w-4" aria-hidden /> Versions
          </Button>
          <Button variant="outline" size="sm" onClick={() => setFocusMode((v) => !v)} aria-pressed={focusMode}>
            <Focus className="h-4 w-4" aria-hidden /> {focusMode ? "Exit focus" : "Focus mode"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setPanelOpen((v) => !v)} aria-pressed={panelOpen}>
            <PanelRight className="h-4 w-4" aria-hidden /> AI assistant
          </Button>
          <div className="relative group">
            <Button variant="outline" size="sm"><Download className="h-4 w-4" aria-hidden /> Export</Button>
            <div className="absolute right-0 top-full z-30 hidden w-44 pt-1 group-focus-within:block group-hover:block">
              <div className="rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
                {(["docx", "pdf", "rtf", "txt"] as const).map((f) => (
                  <button key={f} type="button" onClick={() => void doExport(f)} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
                    {f === "docx" ? "Word (.docx)" : f === "pdf" ? "PDF (.pdf)" : f === "rtf" ? "Rich Text (.rtf)" : "Text (.txt)"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {recovered && (
        <Alert tone="info" className="mb-4 flex flex-wrap items-center gap-3">
          <span className="flex-1">A newer autosaved copy was found on this device (after a refresh or crash). Restore it?</span>
          <span className="flex gap-2">
            <Button size="sm" onClick={() => { editor?.commands.setContent(recovered); setRecovered(null); setNotice("Recovered text restored."); }}>Restore recovered text</Button>
            <Button size="sm" variant="outline" onClick={() => setRecovered(null)}>Dismiss</Button>
          </span>
        </Alert>
      )}
      {error && <Alert tone="error" className="mb-4">{error} <button type="button" className="ml-2 underline" onClick={() => setError(null)}>Dismiss</button></Alert>}
      {notice && <Alert tone="success" className="mb-4" role="status">{notice}</Alert>}

      {versionsOpen && (
        <div className="mb-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold">Version history</h2>
            <Button size="sm" variant="outline" onClick={() => void snapshot(`Manual snapshot ${new Date().toLocaleString()}`)}>
              <Save className="h-4 w-4" aria-hidden /> Save snapshot now
            </Button>
          </div>
          {versions.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">No snapshots yet. Snapshots are also saved automatically before a restore.</p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-100 dark:divide-zinc-800">
              {versions.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
                  <span className="flex-1">
                    <span className="font-medium">{v.label || "Snapshot"}</span>
                    <span className="block text-xs text-zinc-400">{new Date(v.created_at).toLocaleString()}</span>
                  </span>
                  <Button size="sm" variant="outline" onClick={() => void restoreVersion(v.id)}>Restore</Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-1 rounded-3xl border border-zinc-200 bg-white px-2 py-1.5 shadow-card dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-none" role="toolbar" aria-label="Formatting">
        <button type="button" className={cn(toolBtn, editor?.isActive("bold") && toolActive)} onClick={() => editor?.chain().focus().toggleBold().run()} aria-label="Bold"><Bold className="h-4 w-4" /></button>
        <button type="button" className={cn(toolBtn, editor?.isActive("italic") && toolActive)} onClick={() => editor?.chain().focus().toggleItalic().run()} aria-label="Italic"><Italic className="h-4 w-4" /></button>
        <button type="button" className={cn(toolBtn, editor?.isActive("strike") && toolActive)} onClick={() => editor?.chain().focus().toggleStrike().run()} aria-label="Strikethrough"><Strikethrough className="h-4 w-4" /></button>
        <button type="button" className={cn(toolBtn, editor?.isActive("code") && toolActive)} onClick={() => editor?.chain().focus().toggleCode().run()} aria-label="Inline code"><Code className="h-4 w-4" /></button>
        <span className="mx-1 h-6 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden />
        <button type="button" className={cn(toolBtn, editor?.isActive("heading", { level: 1 }) && toolActive)} onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} aria-label="Heading 1"><Heading1 className="h-4 w-4" /></button>
        <button type="button" className={cn(toolBtn, editor?.isActive("heading", { level: 2 }) && toolActive)} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} aria-label="Heading 2"><Heading2 className="h-4 w-4" /></button>
        <button type="button" className={cn(toolBtn, editor?.isActive("heading", { level: 3 }) && toolActive)} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} aria-label="Heading 3"><Heading3 className="h-4 w-4" /></button>
        <button type="button" className={cn(toolBtn, editor?.isActive("bulletList") && toolActive)} onClick={() => editor?.chain().focus().toggleBulletList().run()} aria-label="Bullet list"><List className="h-4 w-4" /></button>
        <button type="button" className={cn(toolBtn, editor?.isActive("orderedList") && toolActive)} onClick={() => editor?.chain().focus().toggleOrderedList().run()} aria-label="Numbered list"><ListOrdered className="h-4 w-4" /></button>
        <button type="button" className={cn(toolBtn, editor?.isActive("blockquote") && toolActive)} onClick={() => editor?.chain().focus().toggleBlockquote().run()} aria-label="Quote"><Quote className="h-4 w-4" /></button>
        <button type="button" className={toolBtn} onClick={() => editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} aria-label="Insert table"><Table2 className="h-4 w-4" /></button>
        <button type="button" className={cn(toolBtn, editor?.isActive("link") && toolActive)} onClick={insertLink} aria-label="Add link"><Link2 className="h-4 w-4" /></button>
        <span className="mx-1 h-6 w-px bg-zinc-200 dark:bg-zinc-700" aria-hidden />
        <button type="button" className={toolBtn} onClick={() => editor?.chain().focus().undo().run()} aria-label="Undo"><Undo2 className="h-4 w-4" /></button>
        <button type="button" className={toolBtn} onClick={() => editor?.chain().focus().redo().run()} aria-label="Redo"><Redo2 className="h-4 w-4" /></button>
        <button type="button" className={cn(toolBtn, searchOpen && toolActive)} onClick={() => setSearchOpen((v) => !v)} aria-label="Search and replace" aria-expanded={searchOpen}><Search className="h-4 w-4" /></button>
        <span className="ml-auto hidden text-xs text-zinc-400 sm:block">{counts.words} words · {counts.characters} characters</span>
      </div>

      {selectionText && !proposal && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-900 dark:bg-zinc-950" role="toolbar" aria-label="AI actions for selection">
          <span className="flex items-center gap-1 text-sm font-medium text-zinc-800 dark:text-zinc-200"><Sparkles className="h-4 w-4" aria-hidden /> Selected text</span>
          {(["grammar", "rewrite", "expand", "summarize"] as WritingOperation[]).map((op) => (
            <button key={op} type="button" disabled={busy} onClick={() => void runOp(op)} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-zinc-700 shadow-sm hover:bg-zinc-100 disabled:opacity-50 dark:bg-zinc-900 dark:text-zinc-300">
              {OPERATIONS.find((o) => o.id === op)?.label}
            </button>
          ))}
          <button type="button" onClick={() => setPanelOpen(true)} className="text-xs font-medium text-zinc-700 underline dark:text-zinc-300">More actions…</button>
        </div>
      )}

      {searchOpen && (
        <div className="mb-3 flex flex-wrap items-end gap-2 rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="min-w-40 flex-1"><Label htmlFor="find">Find</Label><Input id="find" value={find} onChange={(e) => setFind(e.target.value)} /></div>
          <div className="min-w-40 flex-1"><Label htmlFor="replace">Replace with</Label><Input id="replace" value={replace} onChange={(e) => setReplace(e.target.value)} /></div>
          <Button variant="outline" onClick={doReplaceAll} disabled={!find}>Replace all{findCount ? ` (${findCount})` : ""}</Button>
          <button type="button" aria-label="Close search and replace" className={toolBtn} onClick={() => setSearchOpen(false)}><X className="h-4 w-4" /></button>
        </div>
      )}

      {proposal && (
        <div className="mb-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-900 dark:bg-zinc-900" aria-live="polite">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-1.5 font-semibold"><Sparkles className="h-4 w-4 text-zinc-600" aria-hidden /> Proposed change</h2>
            <Badge>{proposal.instruction}</Badge>
            {proposal.streaming && <span className="flex items-center gap-1 text-sm text-zinc-400"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Generating…</span>}
            <div className="ml-auto flex gap-2">
              <Button size="sm" onClick={acceptProposal} disabled={proposal.streaming || !proposal.revised.trim()}><Check className="h-4 w-4" aria-hidden /> Accept</Button>
              <Button size="sm" variant="outline" onClick={() => setProposal(null)} disabled={proposal.streaming}><X className="h-4 w-4" aria-hidden /> Reject</Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => {
                const ins = proposal.instruction;
                setProposal(null);
                if (OPERATIONS.some((o) => o.id === ins)) void runOp(ins as WritingOperation);
                else { setAssistantText(ins); }
              }}><RefreshCw className="h-4 w-4" aria-hidden /> Regenerate</Button>
            </div>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/50 p-3 dark:border-zinc-900 dark:bg-zinc-950/30">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-700">Original</p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{proposal.original || <em className="text-zinc-400">(new content will be inserted here)</em>}</p>
            </div>
            <div className="rounded-xl border border-zinc-950 bg-zinc-950 p-3 dark:border-white dark:bg-white">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-300 dark:text-zinc-700">Revised</p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-100 dark:text-zinc-950">{proposal.revised || "…"}</p>
            </div>
          </div>
        </div>
      )}

      {assistantReport && (
        <div className="mb-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-900 dark:bg-zinc-950/40">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 font-semibold"><Bot className="h-4 w-4" aria-hidden /> Assistant report (document unchanged)</h2>
            <button type="button" aria-label="Dismiss report" className={toolBtn} onClick={() => setAssistantReport(null)}><X className="h-4 w-4" /></button>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{assistantReport}</p>
        </div>
      )}

      <div className={cn("grid gap-4", !focusMode && panelOpen ? "lg:grid-cols-[1fr_340px]" : "lg:grid-cols-1")}>
        <div className="min-w-0">
          {!focusMode && headings.length > 0 && (
            <nav aria-label="Document outline" className="mb-3 flex flex-wrap gap-1.5">
              {headings.map((h, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => editor?.chain().focus().setTextSelection({ from: h.pos + 1, to: h.pos + 1 }).scrollIntoView().run()}
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-600 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                  style={{ marginLeft: (h.level - 1) * 8 }}
                >
                  <ChevronRight className="h-3 w-3" aria-hidden /> {h.text || `Heading ${h.level}`}
                </button>
              ))}
            </nav>
          )}
          <div className={cn("rounded-3xl border border-zinc-200 bg-white px-5 py-4 shadow-card dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-none sm:px-8", focusMode && "mx-auto max-w-2xl")}>
            <EditorContent editor={editor} />
          </div>
          <p className="mt-2 text-xs text-zinc-400 sm:hidden">{counts.words} words · {counts.characters} characters</p>
        </div>

        {!focusMode && panelOpen && (
          <aside className="space-y-4" aria-label="AI assistant panel">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="flex items-center gap-1.5 font-semibold"><Bot className="h-4 w-4 text-zinc-600" aria-hidden /> Document assistant</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">Acts on your selection, or the whole document if nothing is selected. Checks return a report and change nothing.</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {ASSISTANT_EXAMPLES.map((ex) => (
                  <button key={ex} type="button" onClick={() => setAssistantText(ex)} className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs text-zinc-600 hover:bg-zinc-50 hover:text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    {ex.replace(/\.$/, "")}
                  </button>
                ))}
              </div>
              <Label htmlFor="assistant-input" className="mt-4">Your request</Label>
              <Textarea id="assistant-input" value={assistantText} onChange={(e) => setAssistantText(e.target.value)} placeholder={selectionText ? "e.g. Make this paragraph more professional" : "e.g. Create a conclusion based on the existing content"} rows={3} />
              <Button className="mt-2 w-full" onClick={() => void submitAssistant()} disabled={busy || !assistantText.trim()}>
                {busy ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Working…</> : <><Sparkles className="h-4 w-4" aria-hidden /> Run assistant</>}
              </Button>
              <div className="mt-3 flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => void runIntroConclusion("introduction")} disabled={busy}>Add introduction</Button>
                <Button variant="outline" size="sm" className="flex-1" onClick={() => void runIntroConclusion("conclusion")} disabled={busy}>Add conclusion</Button>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <h2 className="flex items-center gap-1.5 font-semibold"><Sparkles className="h-4 w-4 text-zinc-600" aria-hidden /> Writing actions</h2>
              <p className="mt-1 text-xs text-zinc-500">
                {selectionText ? <>Applies to the selected text only.</> : <>Select text first — Summarize and Check Consistency can run on the whole document.</>}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="tone">Tone</Label>
                  <Select id="tone" value={tone} onChange={(e) => setTone(e.target.value)}>
                    {TONES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="language">Translate to</Label>
                  <Select id="language" value={language} onChange={(e) => setLanguage(e.target.value)}>
                    {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                  </Select>
                </div>
              </div>
              <Label htmlFor="custom" className="mt-3">Custom instruction (optional)</Label>
              <Input id="custom" value={customInstruction} onChange={(e) => setCustomInstruction(e.target.value)} placeholder="e.g. Keep it under 50 words" />
              <div className="mt-3 flex flex-wrap gap-1.5">
                {OPERATIONS.map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    disabled={busy}
                    title={op.description}
                    onClick={() => void runOp(op.id)}
                    className="rounded-full border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-700 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-950"
                  >
                    {op.label}
                  </button>
                ))}
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-zinc-400"><FileText className="h-3.5 w-3.5" aria-hidden /> Every proposal can be accepted, rejected, regenerated — or undone after accepting.</p>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
