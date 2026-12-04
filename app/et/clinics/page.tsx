import type { Metadata } from "next";
import { ClinicsPage } from "@/components/pages/ClinicsPage";

export const metadata: Metadata = {
  title: "Daygo kliinikutele — Teie patsiendid visiitide vahel",
  description:
    "Daygo ühendab erakliinikud nende patsientidega visiitide vahel: nutikella ja analüüside andmed ühes arstivaates, kordusanalüüsid ja plaanid otse patsiendi rakendusse.",
  alternates: { canonical: "https://daygo.ai/et/clinics", languages: { en: "https://daygo.ai/clinics", lt: "https://daygo.ai/lt/clinics", et: "https://daygo.ai/et/clinics" } },
};

export default function Page() {
  return <ClinicsPage lang="et" />;
}
