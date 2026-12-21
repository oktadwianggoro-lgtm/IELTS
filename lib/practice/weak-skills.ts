import type { SkillArea } from "@prisma/client";

export type SkillAccuracy = { skill: SkillArea; correct: number; total: number };
/** Di bawah ini datanya terlalu sedikit untuk menyebut sebuah skill lemah. */
export const MIN_ANSWERS = 8;

/**
 * Urutan skill dari yang terlemah. Jawaban latihan terbaru didahulukan karena
 * diagnostic hanya memotret awal belajar; skill yang belum cukup dilatih memakai
 * nilai diagnostic-nya.
 */
export function rankWeakSkills(
  recent: SkillAccuracy[],
  diagnostic: { skill: SkillArea; scorePercent: number }[],
): SkillArea[] {
  const score = new Map<SkillArea, number>(diagnostic.map((d) => [d.skill, d.scorePercent]));
  for (const r of recent)
    if (r.total >= MIN_ANSWERS) score.set(r.skill, (r.correct / r.total) * 100);
  return [...score.entries()].sort((a, b) => a[1] - b[1]).map(([skill]) => skill);
}
