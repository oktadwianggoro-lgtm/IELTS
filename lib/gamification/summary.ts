import "server-only";
import type { SkillArea } from "@prisma/client";
import { prisma } from "@/lib/db";
import { calculateOverallBand } from "@/lib/scoring/overall-band";
import { FULL_TEST_QUESTIONS } from "@/lib/scoring/full-test";
import { MIN_ANSWERS, type SkillAccuracy } from "@/lib/practice/weak-skills";

const DAYS = 60;

/** Ketepatan jawaban per skill dalam 60 hari terakhir. */
export async function getRecentSkillAccuracy(userId: string): Promise<SkillAccuracy[]> {
  const since = new Date(Date.now() - DAYS * 24 * 60 * 60 * 1000);
  return prisma.$queryRaw<SkillAccuracy[]>`
    SELECT q.skill::text AS skill,
           COUNT(*) FILTER (WHERE a.correct)::int AS correct,
           COUNT(*)::int AS total
    FROM question_attempts a JOIN questions q ON q.id = a."questionId"
    WHERE a."userId" = ${userId} AND a."attemptedAt" >= ${since}
    GROUP BY q.skill`;
}

export type ExamSkill = "LISTENING" | "READING" | "WRITING" | "SPEAKING";
export type LearningSummaryData = {
  bands: Record<ExamSkill, number | null>;
  overall: number | null;
  target: number | null;
  accuracy: SkillAccuracy[];
  /** Skill dengan ketepatan terendah yang datanya cukup. */
  weakest: SkillArea | null;
  totals: { answers: number; lessons: number; tests: number };
  /** Sesi tryout yang belum selesai: didahulukan sebagai langkah berikutnya. */
  openTest: { title: string; href: string } | null;
};

/** Semua angka dihitung dari tabel aktivitas nyata; tanpa data nilainya null/0. */
export async function getLearningSummary(userId: string): Promise<LearningSummaryData> {
  const done = { status: { in: ["SUBMITTED" as const, "AUTO_SUBMITTED" as const] } };
  const [profile, accuracy, tests, packs, answers, lessons, testCount, packCount, open] =
    await Promise.all([
      prisma.profile.findUnique({ where: { userId }, select: { targetOverallBand: true } }),
      getRecentSkillAccuracy(userId),
      prisma.attempt.findMany({
        where: { userId, mode: "EXAM", ...done },
        orderBy: { submittedAt: "desc" },
        take: 50,
        select: { result: true, mockTest: { select: { blueprint: { select: { skill: true } } } } },
      }),
      prisma.packageAttempt.findMany({
        where: { userId, selfBand: { not: null } },
        orderBy: { startedAt: "desc" },
        take: 20,
        select: { skill: true, selfBand: true },
      }),
      prisma.questionAttempt.count({ where: { userId } }),
      prisma.lessonProgress.count({ where: { userId, status: "COMPLETED" } }),
      prisma.attempt.count({ where: { userId, mode: "EXAM", ...done } }),
      prisma.packageAttempt.count({ where: { userId, ...done } }),
      prisma.attempt.findFirst({
        where: { userId, status: "IN_PROGRESS", deadlineAt: { gt: new Date() } },
        orderBy: { startedAt: "desc" },
        select: { mockTest: { select: { code: true, title: true } } },
      }),
    ]);

  const latest = (skill: ExamSkill): number | null => {
    if (skill === "WRITING" || skill === "SPEAKING")
      return packs.find((p) => p.skill === skill)?.selfBand ?? null;
    for (const t of tests) {
      const r = t.result as { band: number | null; maxRawScore: number } | null;
      if (t.mockTest.blueprint.skill === skill && r?.maxRawScore === FULL_TEST_QUESTIONS && r.band)
        return r.band;
    }
    return null;
  };
  const bands = {
    LISTENING: latest("LISTENING"),
    READING: latest("READING"),
    WRITING: latest("WRITING"),
    SPEAKING: latest("SPEAKING"),
  };
  const list = [bands.LISTENING, bands.READING, bands.WRITING, bands.SPEAKING];
  const ranked = accuracy
    .filter((a) => a.total >= MIN_ANSWERS)
    .sort((a, b) => a.correct / a.total - b.correct / b.total);
  return {
    bands,
    overall: list.every((b): b is number => b !== null)
      ? calculateOverallBand(list as [number, number, number, number])
      : null,
    target: profile?.targetOverallBand ?? null,
    accuracy: ranked,
    weakest: ranked.length > 1 ? ranked[0].skill : null,
    totals: { answers, lessons, tests: testCount + packCount },
    openTest: open
      ? { title: open.mockTest.title, href: `/tryout/${open.mockTest.code}` }
      : null,
  };
}
