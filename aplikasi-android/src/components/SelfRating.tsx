import { descriptorFor } from "../../../lib/scoring/band-descriptors";
import { CRITERION_LABEL, type CriterionKey } from "../../../lib/scoring/self-assessment";
import type { Scores } from "../lib/store";

/** Empat kriteria, masing-masing 0–9, dengan deskripsi band yang dipilih. */
export function SelfRating({ part, criteria, scores, onChange }: { part: "task1" | "task2" | "speaking"; criteria: CriterionKey[]; scores: Scores; onChange: (s: Scores) => void }) {
  return (
    <div class="card divide-y divide-line/70">
      {criteria.map((key) => {
        const c = CRITERION_LABEL[key];
        const v = scores[key];
        const d = v === undefined ? null : descriptorFor(part, key, v);
        const name = key === "task" ? (part === "task1" ? "Task Achievement" : "Task Response") : c.name;
        const id = `r-${part}-${key}`;
        return (
          <div key={key} class="px-4 py-3">
            <div class="flex items-center justify-between gap-3">
              <label for={id} class="text-[14.5px] font-semibold text-ink">
                {name}
              </label>
              <select
                id={id}
                value={v === undefined ? "" : String(v)}
                onChange={(e) => {
                  const raw = (e.target as HTMLSelectElement).value;
                  const next = { ...scores };
                  if (raw === "") delete next[key];
                  else next[key] = Number(raw);
                  onChange(next);
                }}
                class="h-11 rounded-xl border border-line bg-surface px-2 text-[15px] text-ink"
              >
                <option value="">–</option>
                {[9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((n) => (
                  <option key={n} value={n}>
                    Band {n}
                  </option>
                ))}
              </select>
            </div>
            <p class="mt-1 text-[13px] leading-snug text-muted">{d ? d.id : c.id}</p>
          </div>
        );
      })}
    </div>
  );
}
