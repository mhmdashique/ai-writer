export type ExportFormat = "docx" | "pdf" | "txt" | "rtf";

export const EXPORT_FORMATS: { id: ExportFormat; label: string; mime: string; ext: string }[] = [
  { id: "docx", label: "Word (.docx)", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ext: "docx" },
  { id: "pdf", label: "PDF (.pdf)", mime: "application/pdf", ext: "pdf" },
  { id: "rtf", label: "Rich Text (.rtf)", mime: "application/rtf", ext: "rtf" },
  { id: "txt", label: "Plain text (.txt)", mime: "text/plain", ext: "txt" },
];
