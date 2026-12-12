"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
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
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <span className="bg-destructive/10 text-destructive flex h-12 w-12 items-center justify-center rounded-full">
        <TriangleAlert className="h-6 w-6" aria-hidden />
      </span>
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
