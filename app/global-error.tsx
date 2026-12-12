"use client";

import { useEffect } from "react";
import "./globals.css";

/**
 * Last-resort boundary for errors in the root layout itself. It replaces the
 * root layout (no LocaleProvider/ThemeProvider), so it brings its own
 * <html>/<body> and reads the locale cookie directly.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const en = typeof document !== "undefined" && /(?:^|; )locale=en(?:;|$)/.test(document.cookie);

  return (
    <html lang={en ? "en" : "id"}>
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center font-sans">
        <h1 className="text-2xl font-semibold tracking-tight">
          {en ? "Something went wrong" : "Terjadi kesalahan"}
        </h1>
        <p className="max-w-md text-sm opacity-80">
          {en
            ? "Sorry, an unexpected error occurred. Please try again. If the problem persists, reload the page."
            : "Maaf, terjadi kesalahan tak terduga. Silakan coba lagi. Jika masalah berlanjut, muat ulang halaman."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="rounded-lg bg-[#1e3a6b] px-4 py-2 text-sm font-medium text-white"
        >
          {en ? "Try again" : "Coba lagi"}
        </button>
      </body>
    </html>
  );
}
