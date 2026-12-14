import type { Question } from "./types";

/** Potongan yang bisa diketuk untuk soal ORDERING: huruf (A) B) / (a)) atau
 * kata yang dipisah "/". Null bila formatnya tidak dikenali → ketik manual. */
export function orderingChips(q: Question): { chips: string[]; joiner: string } | null {
  const src = `${q.prompt.instructions ?? ""} ${q.prompt.text}`;
  const letters: string[] = [];
  for (const m of src.matchAll(/(?:^|[\s"'])\(?([A-Ha-h])[).]\s/g)) {
    if (!letters.includes(m[1])) letters.push(m[1]);
  }
  if (letters.length >= 2) return { chips: letters, joiner: ", " };
  const colon = src.lastIndexOf(":");
  const tail = colon >= 0 ? src.slice(colon + 1) : src;
  if (tail.includes("/")) {
    const chips = tail
      .replace(/["“”[\]]/g, "")
      .split("/")
      .map((s) => s.trim())
      .filter(Boolean);
    if (chips.length >= 2) return { chips, joiner: " " };
  }
  return null;
}
