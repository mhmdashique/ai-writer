export interface ServiceDef {
  id: string;
  navLabel: string;
  title: string;
  tagline: string;
  intro: string;
  bullets: string[];
  visual: "before-after" | "outline" | "diff" | "citations" | "files" | "chapters" | "workspace";
}

export const landing = {
  brand: "AI Writer",
  hero: {
    label: "AI-powered writing workspace",
    headline: "Write, research and create professional documents in one workspace.",
    subheading:
      "Fix, rewrite and translate text. Generate letters, reports and manuscripts. Research with real sources. Edit your files with AI and export clean DOCX and PDF, all in one place.",
    primaryCta: "Open Workspace",
    secondaryCta: "See all services",
    highlights: [
      "Grammar and rewriting",
      "Document generation",
      "Research with citations",
      "File tools",
      "DOCX and PDF export",
    ],
  },
  servicesOverviewTitle: "Everything you need to write",
  servicesOverviewIntro:
    "Seven connected tools in one personal workspace — from a single corrected sentence to a complete manuscript.",
  services: [
    {
      id: "writing-tools",
      navLabel: "Writing Tools",
      title: "Writing Tools",
      tagline: "Correct, rewrite and polish any selection",
      intro:
        "Apply precise AI edits to a sentence, a paragraph or a whole section. Only your selection changes, and every change can be reviewed and undone.",
      bullets: [
        "Advanced grammar, spelling and punctuation correction",
        "Professional rewriting, sentence restructuring and paraphrasing that keeps your meaning",
        "Text expansion, condensation, summarization and readability improvement",
        "Tone and style: formal, casual, academic, technical, persuasive",
        "Natural emoji insertion and removal",
        "Multilingual translation and localization",
        "Vocabulary enhancement, paragraph organization and automatic formatting",
        "Consistency checks for terminology and voice across longer content",
        "Removal of repetitive expressions",
        "Conversion of rough notes into polished writing",
        "Custom instructions for any writing action, and context-aware suggestions",
        "Select a sentence, paragraph or section and apply an action without changing anything else; inspect and reverse every change",
      ],
      visual: "before-after",
    },
    {
      id: "document-creation",
      navLabel: "Document Creation",
      title: "Document Creation",
      tagline: "Describe it, get a structured document",
      intro:
        "Describe the document you need — purpose, audience, tone and length — and receive a structured, professionally formatted result you can edit and export.",
      bullets: [
        "Describe the document you need and get a structured, professionally formatted result",
        "Letters and professional correspondence; resumes and cover letters",
        "Articles, essays, blog posts, research papers and reports",
        "Business proposals, project descriptions and technical documentation",
        "Guides, manuals, tutorials, stories, scripts and long-form manuscripts",
        "Custom document types described in your own words",
        "Understands purpose, audience, tone and length",
        "Automatic outline, headings, sections and coherent content",
        "Lists, tables, images and page breaks where they help",
        "Consistent typography, margins, spacing and page layout",
        "Reusable templates, automatic table of contents, headers, footers and page numbers",
        "Preview, manual editing, section-level regeneration and whole-document refinement",
      ],
      visual: "outline",
    },
    {
      id: "editor",
      navLabel: "Editor",
      title: "Intelligent Editor",
      tagline: "A professional editor with a document-aware assistant",
      intro:
        "A rich-text editor with autosave and version history, plus an assistant that understands your document and acts on natural requests — inside your selection unless you ask for more.",
      bullets: [
        "Rich-text editing: headings, lists, tables, search and replace",
        "Inline grammar and style suggestions and selected-text rewriting",
        "Original vs revised comparison with accept, reject and regenerate",
        "Undo and redo, autosave, version history and reliable document recovery",
        "Word and character counts, outline navigation and distraction-free writing mode",
        "A document-aware AI assistant that follows natural requests, for example “Make this paragraph more professional”, “Expand this section with more detail”, “Rewrite this chapter in a formal style”, “Improve transitions between these paragraphs”, “Check the document for inconsistencies” and “Create a conclusion based on the existing content”",
        "Edits stay inside your selection unless you ask for broader changes",
      ],
      visual: "diff",
    },
    {
      id: "research",
      navLabel: "Research",
      title: "Research and Citations",
      tagline: "Real sources, verified separately from AI output",
      intro:
        "Research topics on the web, organize what you find, and insert citations that always point to a real, retrieved source. Citations are never invented.",
      bullets: [
        "Research topics using online sources",
        "Research-informed outlines and document structures",
        "Collect, summarize and organize sources and research notes",
        "Key information extracted, with links back to the original source",
        "Citations inserted in common styles",
        "Claims that need verification are flagged",
        "Verified sources are clearly separated from unverified AI output",
        "Structured research reports built from verified reference material",
        "Citations are never invented",
      ],
      visual: "citations",
    },
    {
      id: "file-tools",
      navLabel: "File Tools",
      title: "File Tools",
      tagline: "Upload, analyze, transform and convert your documents",
      intro:
        "Bring in PDF, DOCX, TXT and RTF files. Analyze, summarize, rewrite, translate, compare, merge and convert them — originals are always preserved.",
      bullets: [
        "Upload PDF, DOCX, TXT and RTF files",
        "Extract and analyze content from documents",
        "Summarize whole documents or selected sections",
        "Rewrite, correct or restructure existing writing",
        "Translate full documents while keeping their structure",
        "Compare versions and see the real differences",
        "Merge text from several documents into a new one",
        "Write new content using your files as reference",
        "Convert between compatible formats",
        "Originals are preserved; results are saved as separate versions",
        "Clear error messages, progress for long jobs and safe handling of sensitive files",
      ],
      visual: "files",
    },
    {
      id: "projects",
      navLabel: "Projects",
      title: "Long-Form Projects",
      tagline: "Outlines, chapters and whole manuscripts",
      intro:
        "Plan long work as an outline you can rearrange, then generate chapter by chapter. Terminology, voice and style stay consistent across the whole text.",
      bullets: [
        "AI-generated outlines you can rearrange and expand",
        "Chapters, sections and subsections",
        "Outline-to-document generation and section-level regeneration",
        "Consistent terminology, voice, narrative flow and style across the whole text",
        "Restructure long documents",
        "Introduction and conclusion generation from existing content",
        "Folders and projects for documents and drafts",
        "Saved writing preferences, reusable prompts and templates",
        "Long documents are processed so context is kept, nothing is accidentally dropped, and every AI edit can be reviewed",
      ],
      visual: "chapters",
    },
    {
      id: "workspace",
      navLabel: "Workspace",
      title: "Workspace",
      tagline: "Your documents, projects and preferences in one place",
      intro:
        "Everything lives in a private personal workspace: documents with version history, projects, recent files, templates and your saved preferences.",
      bullets: [
        "My Documents, Writing Projects, Recent Files, Saved Templates and Preferences",
        "Local document storage with version management and recovery",
        "Progress display for long tasks",
        "Clear loading, success, error and recovery states",
      ],
      visual: "workspace",
    },
  ] as ServiceDef[],
  howItWorks: {
    title: "How it works",
    steps: [
      { title: "Describe or upload", text: "Start from a prompt, a template, or an existing file — PDF, DOCX, TXT or RTF." },
      { title: "Generate and refine", text: "AI drafts, rewrites or researches. Regenerate a single section or refine the whole document." },
      { title: "Review every change", text: "Compare original against revised, accept or reject, and keep full version history." },
      { title: "Export", text: "Download a clean, editable DOCX, a print-ready PDF, RTF or plain text." },
    ],
  },
  documentTypes: {
    title: "Document types",
    intro: "One workspace for short notes and complete manuscripts alike.",
    types: [
      "Letters", "Resumes", "Cover letters", "Articles", "Essays", "Blog posts",
      "Research papers", "Reports", "Proposals", "Project descriptions",
      "Technical documentation", "Guides", "Manuals", "Tutorials", "Stories",
      "Scripts", "Manuscripts", "Custom types",
    ],
  },
  formats: {
    title: "Formats",
    importTitle: "Import",
    import: ["PDF", "DOCX", "TXT", "RTF"],
    exportTitle: "Export",
    export: ["DOCX (editable)", "PDF", "TXT", "RTF"],
  },
  trust: {
    title: "Trust and accuracy",
    points: [
      { title: "No fabricated citations", text: "Every citation is built from a source that was actually retrieved." },
      { title: "Verified sources shown separately from AI output", text: "Verified sources are clearly separated from unverified AI output." },
      { title: "Your originals are never overwritten", text: "Uploads are preserved; results are saved as new versions." },
      { title: "You approve every edit", text: "AI proposals are reviewed — accept, reject or regenerate." },
    ],
  },
  finalCta: {
    headline: "Start writing",
    button: "Open Workspace",
  },
};

export type LandingContent = typeof landing;
