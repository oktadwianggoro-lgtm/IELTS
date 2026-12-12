/**
 * Question codes end in "-Q<n>" (e.g. READING-AC-002-Q12). Prisma's
 * `orderBy: { code: "asc" }` sorts them as text, so Q10–Q13 land before Q2.
 * Sort by the trailing number instead (falling back to the code itself).
 */
export function questionNumber(code: string): number {
  const m = /-Q(\d+)$/i.exec(code);
  return m ? Number(m[1]) : Number.POSITIVE_INFINITY;
}

export function compareQuestionCodes(a: string, b: string): number {
  const prefixA = a.replace(/-Q\d+$/i, "");
  const prefixB = b.replace(/-Q\d+$/i, "");
  if (prefixA !== prefixB) return prefixA < prefixB ? -1 : 1;
  const diff = questionNumber(a) - questionNumber(b);
  return diff !== 0 ? diff : a < b ? -1 : a > b ? 1 : 0;
}

export function sortQuestionsByCode<T extends { code: string }>(questions: T[]): T[] {
  return [...questions].sort((x, y) => compareQuestionCodes(x.code, y.code));
}
