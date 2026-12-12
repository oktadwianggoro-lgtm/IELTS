/**
 * Plain data, no server-only import — needs to be importable from
 * prisma/seed.ts (run via tsx outside Next.js's bundler, where the
 * server-only marker package throws) as well as from
 * lib/gamification/achievements.ts.
 */
export const ACHIEVEMENT_CATALOG = [
  {
    code: "ONBOARDING_DONE",
    title: "Langkah Pertama",
    description: "Menyelesaikan onboarding.",
    icon: "Compass",
  },
  {
    code: "FIRST_DIAGNOSTIC",
    title: "Diagnostic Pertama",
    description: "Menyelesaikan diagnostic test pertama.",
    icon: "ClipboardCheck",
  },
  {
    code: "STREAK_7",
    title: "Seminggu Beruntun",
    description: "Mencapai streak belajar 7 hari berturut-turut.",
    icon: "Flame",
  },
  {
    code: "HUNDRED_QUESTIONS",
    title: "100 Soal Terjawab",
    description: "Menjawab 100 soal latihan.",
    icon: "ListChecks",
  },
  {
    code: "FIRST_WRITING",
    title: "Penulis Pemula",
    description: "Menyelesaikan submission Writing pertama.",
    icon: "PenSquare",
  },
  {
    code: "FIRST_SPEAKING",
    title: "Pembicara Pemula",
    description: "Menyelesaikan attempt Speaking pertama.",
    icon: "Mic",
  },
  {
    code: "FIRST_TRYOUT",
    title: "Tryout Pertama",
    description: "Menyelesaikan tryout pertama.",
    icon: "ClipboardList",
  },
] as const;

export type AchievementCode = (typeof ACHIEVEMENT_CATALOG)[number]["code"];

/** English title/description by achievement code (DB rows are seeded in Indonesian). */
const ACHIEVEMENT_TEXT_EN: Record<AchievementCode, { title: string; description: string }> = {
  ONBOARDING_DONE: { title: "First Step", description: "Completed onboarding." },
  FIRST_DIAGNOSTIC: { title: "First Diagnostic", description: "Completed your first diagnostic test." },
  STREAK_7: { title: "One-Week Streak", description: "Studied 7 days in a row." },
  HUNDRED_QUESTIONS: { title: "100 Questions Answered", description: "Answered 100 practice questions." },
  FIRST_WRITING: { title: "Budding Writer", description: "Completed your first Writing submission." },
  FIRST_SPEAKING: { title: "Budding Speaker", description: "Completed your first Speaking attempt." },
  FIRST_TRYOUT: { title: "First Mock Test", description: "Completed your first mock test." },
};

/**
 * Achievement title/description in the UI language. `fallback` is the DB row
 * (Indonesian), used as-is for "id" and for codes not in the catalog.
 */
export function achievementText(
  code: string,
  locale: "id" | "en",
  fallback: { title: string; description: string },
): { title: string; description: string } {
  if (locale !== "en") return fallback;
  return ACHIEVEMENT_TEXT_EN[code as AchievementCode] ?? fallback;
}
