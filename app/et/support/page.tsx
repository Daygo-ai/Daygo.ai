import { SupportPage } from "@/components/pages/SupportPage";

export const metadata = {
  title: "Tugi — Daygo",
  description: "Saage abi, teatage veast või esitage küsimus.",
  alternates: { languages: { en: "/support", lt: "/lt/support", et: "/et/support" } },
};

export default function Page() {
  return <SupportPage lang="et" />;
}
