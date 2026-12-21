"use client";

import { useId } from "react";
import { CRITERION_LABEL, type CriterionKey } from "@/lib/scoring/self-assessment";
import { descriptorFor } from "@/lib/scoring/band-descriptors";
import { useTr } from "@/lib/i18n/locale-provider";

import type { SaveStatus } from "@/components/tryout/use-latest-saver";

export type Scores = Partial<Record<CriterionKey, number>>;

export function SaveNote({ status }: { status: SaveStatus }) {
  const tr = useTr();
  if (status === "idle") return null;
  return (
    <p
      role="status"
      className={status === "error" ? "text-destructive text-sm" : "text-muted-foreground text-sm"}
    >
      {status === "saving"
        ? tr("Menyimpan penilaian…", "Saving your rating…")
        : status === "saved"
          ? tr("Penilaian tersimpan", "Rating saved")
          : tr(
              "Penilaian belum tersimpan. Periksa koneksi lalu pilih lagi.",
              "Rating not saved. Check your connection and choose again.",
            )}
    </p>
  );
}

/** Empat kriteria, masing-masing 0–9, dengan deskripsi band yang dipilih. */
export function SelfRating({
  part,
  criteria,
  scores,
  onChange,
}: {
  part: "task1" | "task2" | "speaking";
  criteria: CriterionKey[];
  scores: Scores;
  onChange: (next: Scores) => void;
}) {
  const tr = useTr();
  const base = useId();
  return (
    <div className="space-y-4">
      {criteria.map((key) => {
        const c = CRITERION_LABEL[key];
        const value = scores[key];
        const d = value === undefined ? null : descriptorFor(part, key, value);
        const id = `${base}-${key}`;
        const name =
          key === "task" ? (part === "task1" ? "Task Achievement" : "Task Response") : c.name;
        return (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={id} className="text-sm font-medium">
                {name}
              </label>
              <select
                id={id}
                value={value ?? ""}
                onChange={(e) => {
                  const next = { ...scores };
                  if (e.target.value === "") delete next[key];
                  else next[key] = Number(e.target.value);
                  onChange(next);
                }}
                className="border-input bg-background h-9 rounded-md border px-2 text-sm"
              >
                <option value="">—</option>
                {[9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((n) => (
                  <option key={n} value={n}>
                    Band {n}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-muted-foreground text-sm">{d ? tr(d.id, d.en) : tr(c.id, c.en)}</p>
          </div>
        );
      })}
    </div>
  );
}
