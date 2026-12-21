import type { Question } from "../lib/types";

/**
 * Judul kelompok seperti kertas ujian: "Questions 1–5", perintah, dan daftar
 * opsi bersama. Hanya tampil pada soal pertama sebuah kelompok paket.
 */
export function GroupHeader({ questions, index, startNumber }: { questions: Question[]; index: number; startNumber: number }) {
  const q = questions[index];
  const g = q.prompt.group;
  if (g === undefined || questions[index - 1]?.prompt.group === g) return null;
  const last = questions.map((x) => x.prompt.group).lastIndexOf(g);
  const [a, b] = [startNumber + index, startNumber + last];
  return (
    <div class="px-1 pb-1 pt-4">
      <h3 class="font-serif text-lg font-bold text-ox">{a === b ? `Question ${a}` : `Questions ${a}–${b}`}</h3>
      {q.prompt.instructions ? <p class="mt-1 whitespace-pre-line text-[14px] leading-relaxed text-ink">{q.prompt.instructions}</p> : null}
      {q.prompt.heading ? <p class="mt-2 text-[15px] font-bold text-ink">{q.prompt.heading}</p> : null}
      {q.type === "MATCHING" ? (
        <ul class="mt-2 space-y-1 rounded-2xl border border-line bg-surface p-3 text-[14px] leading-snug text-ink">
          {(q.options ?? []).map((o) => (
            <li key={o.id} class="flex gap-2">
              <b class="w-7 shrink-0">{o.id}</b>
              <span>{o.text}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
