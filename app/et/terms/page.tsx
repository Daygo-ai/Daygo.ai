import { MarkdownPage } from "@/components/MarkdownPage";
import { readLegalMarkdown } from "@/lib/markdown";

export const metadata = {
  title: "Kasutustingimused — Daygo",
  description: "Daygo kasutustingimused.",
  alternates: { languages: { en: "/terms", lt: "/lt/terms", et: "/et/terms" } },
};

export default async function Page() {
  const markdown = await readLegalMarkdown("terms", "et");
  return <MarkdownPage markdown={markdown} lang="et" />;
}
