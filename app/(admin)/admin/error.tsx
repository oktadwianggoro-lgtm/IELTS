"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useTrOptional } from "@/lib/i18n/locale-provider";

export default function AdminSegmentError({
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
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h2 className="text-xl font-semibold tracking-tight">
        {tr("Terjadi kesalahan", "Something went wrong")}
      </h2>
      <p className="text-muted-foreground max-w-md text-sm">
        {tr(
          "Bagian panel admin ini gagal dimuat. Silakan coba lagi.",
          "This part of the admin panel failed to load. Please try again.",
        )}
      </p>
      <Button onClick={reset}>{tr("Coba lagi", "Try again")}</Button>
    </div>
  );
}
