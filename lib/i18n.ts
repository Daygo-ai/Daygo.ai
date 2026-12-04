// English lives at the normal paths; Lithuanian under /lt, Estonian under /et
// (daygo.ai/lt/clinics, daygo.ai/et/clinics).
// Only the public marketing pages have a Lithuanian version; the clinic app
// (/clinic), lab marker pages (/labs) and admin stay English.

export type Lang = "en" | "lt" | "et";

export const LANGS: Lang[] = ["en", "lt", "et"];
const PREFIXED: Lang[] = ["lt", "et"];

/** Pages that exist in both languages. */
const LOCALIZED = ["/", "/clinics", "/faq", "/support", "/privacy", "/terms"];

export const langFromPath = (path: string | null | undefined): Lang =>
  PREFIXED.find((l) => path === `/${l}` || path?.startsWith(`/${l}/`) || path?.startsWith(`/${l}#`)) ?? "en";

/** The path without its /lt prefix. */
export const basePath = (path: string): string => {
  for (const l of PREFIXED) {
    if (path === `/${l}`) return "/";
    if (path.startsWith(`/${l}/`)) return path.slice(3);
    if (path.startsWith(`/${l}#`)) return "/" + path.slice(3);
  }
  return path;
};

/** A link to `path` in `lang`. Section links like "/#pricing" become "/lt#pricing". */
export function localePath(lang: Lang, path: string): string {
  if (lang === "en") return path;
  if (path.startsWith("/#")) return `/${lang}` + path.slice(1);
  const [p, hash = ""] = path.split("#");
  if (!LOCALIZED.includes(p)) return path;
  return (p === "/" ? `/${lang}` : `/${lang}${p}`) + (hash ? `#${hash}` : "");
}

/** Pick the string for a language: t(lang, { en: "...", lt: "...", et: "..." }). */
export const t = <T,>(lang: Lang, v: Record<Lang, T>): T => v[lang];

/** hreflang alternates for a localized page path ("/" or "/clinics"). */
export const alternates = (p: string) => ({
  en: `https://daygo.ai${p === "/" ? "" : p}`,
  lt: `https://daygo.ai/lt${p === "/" ? "" : p}`,
  et: `https://daygo.ai/et${p === "/" ? "" : p}`,
});
