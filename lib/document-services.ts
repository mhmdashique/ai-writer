import type { LucideIcon } from "lucide-react";
import {
  FileText,
  Globe,
  PenLine,
  Sparkles,
  UploadCloud,
  Wand2,
} from "lucide-react";

export interface DocumentService {
  id: string;
  name: string;
  description: string;
  href: (docType: string) => string;
  icon: LucideIcon;
  tag: string;
}

export const DOCUMENT_SERVICES: DocumentService[] = [
  {
    id: "generate",
    name: "Document Generator",
    description: "Generate a complete document from your prompt with an AI outline you can review and edit.",
    href: (docType) => `/app/documents/new/create?type=${encodeURIComponent(docType)}&service=generate`,
    icon: Wand2,
    tag: "Full draft",
  },
  {
    id: "writing",
    name: "Writing Assistant",
    description: "Rewrite, improve, expand, or change tone with precise control over the selected text.",
    href: (docType) => `/app/writing?type=${encodeURIComponent(docType)}`,
    icon: PenLine,
    tag: "Edit text",
  },
  {
    id: "research",
    name: "Research Agent",
    description: "Research a topic with real web sources, then turn findings into structured writing.",
    href: (docType) => `/app/research?type=${encodeURIComponent(docType)}`,
    icon: Globe,
    tag: "Sources",
  },
  {
    id: "summarize",
    name: "Summarizer",
    description: "Condense long text or documents into clear, accurate summaries.",
    href: (docType) => `/app/writing?op=summarize&type=${encodeURIComponent(docType)}`,
    icon: Sparkles,
    tag: "Quick",
  },
  {
    id: "from-file",
    name: "File to Document",
    description: "Select a PDF, DOCX, RTF or TXT file, add a document name, and create a new document from its content.",
    href: (docType) => `/app/documents/new/from-file?type=${encodeURIComponent(docType)}`,
    icon: UploadCloud,
    tag: "Upload",
  },
  {
    id: "template",
    name: "Template Writer",
    description: "Start from a saved template and adapt it to your document type.",
    href: (docType) => `/app/templates?type=${encodeURIComponent(docType)}`,
    icon: FileText,
    tag: "Reusable",
  },
];
