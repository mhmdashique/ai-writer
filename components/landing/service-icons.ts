import {
  FileText,
  Files,
  LayoutGrid,
  ListTree,
  NotebookPen,
  PenLine,
  Search,
  type LucideIcon,
} from "lucide-react";

export const SERVICE_ICONS: Record<string, LucideIcon> = {
  "writing-tools": PenLine,
  "document-creation": FileText,
  editor: NotebookPen,
  research: Search,
  "file-tools": Files,
  projects: ListTree,
  workspace: LayoutGrid,
};
