import type { Locale } from "./dictionary";

/**
 * Inline bilingual text: `tr("Materi", "Materials")`.
 *
 * The app ships in Indonesian (default) and English. Short UI strings are
 * written side by side at the call site instead of in a giant dictionary, so
 * a page's two languages can never drift apart and adding a string is one
 * edit. Use `getTr()` (lib/i18n/get-tr.ts) in server components and `useTr()`
 * (lib/i18n/locale-provider.tsx) in client components.
 */
export type Tr = (id: string, en: string) => string;

export function makeTr(locale: Locale): Tr {
  return locale === "en" ? (_id, en) => en : (id) => id;
}

/** BCP-47 tag for Intl/toLocale*String: dates and numbers follow the UI language. */
export function intlLocale(locale: Locale): string {
  return locale === "en" ? "en-GB" : "id-ID";
}
