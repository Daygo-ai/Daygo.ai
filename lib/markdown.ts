import type { Lang } from "@/lib/i18n";
import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * Reads a markdown file from `web/legal/`. Used by /privacy and /terms.
 *
 * These used to live one level above `web/` (shared with the iOS repo
 * on disk), but Vercel only deploys the `web/` subtree — anything
 * outside it doesn't exist at build time. Copied in here so the
 * deployed site is self-contained; keep `../legal/*.md` in sync by
 * hand when either doc changes.
 */
export async function readLegalMarkdown(name: "privacy-policy" | "terms", lang: Lang = "en"): Promise<string> {
  // Translations sit next to the originals as `<name>.lt.md`, `<name>.et.md`.
  // No translation yet (Estonian) → the English text, which is the binding one.
  const file = (l: Lang) => path.resolve(process.cwd(), "legal", l === "en" ? `${name}.md` : `${name}.${l}.md`);
  return fs.readFile(file(lang), "utf-8").catch(() => fs.readFile(file("en"), "utf-8"));
}
