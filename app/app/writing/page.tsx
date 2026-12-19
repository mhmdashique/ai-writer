import { Suspense } from "react";
import { WritingConsole } from "@/features/writing/WritingConsole";
import { Loader2 } from "lucide-react";

export default function WritingPage() {
  return (
    <Suspense fallback={<p className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading writing tools…</p>}>
      <WritingConsole />
    </Suspense>
  );
}
