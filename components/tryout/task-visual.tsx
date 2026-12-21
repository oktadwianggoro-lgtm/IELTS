"use client";

import { useTr } from "@/lib/i18n/locale-provider";

/** SVG/HTML dari `renderTaskVisual`, yang sudah meng-escape semua teks. */
export function TaskVisual({ html }: { html: string }) {
  const tr = useTr();
  return (
    <figure>
      <div
        className="overflow-x-auto rounded-lg border p-3"
        tabIndex={0}
        role="group"
        aria-label={tr("Gambar soal Task 1", "Task 1 visual")}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <figcaption className="text-muted-foreground mt-1 text-xs">
        {tr(
          "Data disusun untuk latihan, bukan statistik resmi.",
          "Figures were written for practice and are not official statistics.",
        )}
      </figcaption>
    </figure>
  );
}
