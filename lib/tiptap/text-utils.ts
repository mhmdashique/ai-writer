export { plainTextToTiptap, extractText, sectionsToTiptap, emptyDoc } from "./blocks";
import { countWords } from "@/lib/utils";
export function countWordsIn(text: string): number {
  return countWords(text);
}
