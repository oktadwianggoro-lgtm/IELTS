"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useTrOptional } from "@/lib/i18n/locale-provider";

/**
 * Error boundary for route segments outside (app)/(admin), rendered inside
 * the root layout. A crash in the root layout itself is handled by
 * app/global-error.tsx, which supplies its own <html>/<body>.
 */
export default function RootSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const tr = useTrOptional();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">
        {tr("Terjadi kesalahan", "Something went wrong")}
      </h1>
      <p className="text-muted-foreground max-w-md text-sm">
        {tr(
          "Maaf, terjadi kesalahan tak terduga. Silakan coba lagi. Jika masalah berlanjut, muat ulang halaman.",
          "Sorry, an unexpected error occurred. Please try again. If the problem persists, reload the page.",
        )}
      </p>
      <Button onClick={reset}>{tr("Coba lagi", "Try again")}</Button>
    </div>
  );
}
