"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, dictionary, locales, type Dictionary, type Locale } from "./dictionary";
import { makeTr, type Tr } from "./tr";

function readLocaleCookie(): Locale | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]+)`));
  const value = match?.[1];
  return locales.includes(value as Locale) ? (value as Locale) : null;
}

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Dictionary;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

function persistLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  // Fase 17 (D-045): app/page.tsx is now `force-static`, which makes the
  // root layout's getServerLocale() read cookies() as empty, so
  // `initialLocale` is always defaultLocale for that page regardless of the
  // visitor's actual preference. Correct it once, client-side, right after
  // mount — a no-op (no re-render) whenever the cookie already agrees.
  useEffect(() => {
    const cookieLocale = readLocaleCookie();
    if (cookieLocale && cookieLocale !== locale) {
      // One-time sync from document.cookie, an external source unreadable
      // during SSR; idempotent (empty deps, cookie already agrees after).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLocaleState(cookieLocale);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount only
  }, []);

  const router = useRouter();
  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      persistLocale(next);
      // Server components read the locale cookie (getTr/getServerLocale):
      // re-render them so the whole page switches, not just client parts.
      router.refresh();
    },
    [router],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale, t: dictionary[locale] }),
    [locale, setLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

/** Client-component bilingual helper: `const tr = useTr(); tr("Materi", "Materials")`. */
export function useTr(): Tr {
  const { locale } = useLocale();
  return useMemo(() => makeTr(locale), [locale]);
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used within a LocaleProvider");
  }
  return ctx;
}

/**
 * Like `useTr()` but never throws outside a LocaleProvider (falls back to
 * Indonesian) — for shared UI primitives (dialog/sheet) that tests may render
 * without the provider.
 */
export function useTrOptional(): Tr {
  const ctx = useContext(LocaleContext);
  return makeTr(ctx?.locale ?? "id");
}
