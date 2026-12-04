import type { Metadata } from "next";
import { HtmlLang } from "@/components/LangToggle";

export const metadata: Metadata = {
  title: "Daygo — Teie tervis visiitide vahel",
  description:
    "Daygo ühendab patsiendid ja nende kliiniku: teie kell, vereanalüüsid ja enesetunne ühes rakenduses ning teie nõusolekul näeb arst selgelt muutusi visiitide vahel.",
  openGraph: {
    title: "Daygo — Teie tervis visiitide vahel",
    description: "Teie kell, vereanalüüsid ja enesetunne ühes rakenduses ning kliinikule selge ülevaade visiitide vahel.",
    url: "https://daygo.ai/et",
    siteName: "Daygo",
    type: "website",
    locale: "et_EE",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Daygo – visiitide vahel" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Daygo — Teie tervis visiitide vahel",
    description: "Teie kell, vereanalüüsid ja enesetunne ühes rakenduses ning kliinikule selge ülevaade visiitide vahel.",
    images: ["/og.png"],
  },
};

export default function EtLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <HtmlLang lang="et" />
      {children}
    </>
  );
}
