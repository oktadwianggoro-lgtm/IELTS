import { getServerLocale } from "./get-locale";
import { makeTr, type Tr } from "./tr";
import type { Locale } from "./dictionary";

/** Server-component counterpart of `useTr()`. */
export async function getTr(): Promise<{ tr: Tr; locale: Locale }> {
  const locale = await getServerLocale();
  return { tr: makeTr(locale), locale };
}
