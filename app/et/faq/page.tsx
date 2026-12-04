import { FaqPage } from "@/components/pages/FaqPage";

export const metadata = {
  title: "KKK — Daygo",
  description: "Selged vastused Daygo kohta: nutikellad, vereanalüüsid, hinnad, privaatsus ja tellimuse tühistamine.",
  alternates: { canonical: "/et/faq", languages: { en: "/faq", lt: "/lt/faq", et: "/et/faq" } },
};

export default function Page() {
  return <FaqPage lang="et" />;
}
