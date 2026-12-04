import { MarkdownPage } from "@/components/MarkdownPage";
import { readLegalMarkdown } from "@/lib/markdown";

export const metadata = {
  title: "Privaatsus — Daygo",
  description: "Kuidas Daygo teie andmeid käsitleb.",
  alternates: { languages: { en: "/privacy", lt: "/lt/privacy", et: "/et/privacy" } },
};

export default async function Page() {
  const markdown = await readLegalMarkdown("privacy-policy", "et");
  return <MarkdownPage markdown={markdown} lang="et" />;
}
