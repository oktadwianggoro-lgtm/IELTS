import { prisma } from "@/lib/db";
import { calculateOverallBand } from "@/lib/scoring/overall-band";
import type { AttemptResult } from "@/app/(app)/tryout/[mockTestCode]/actions";

export type PackSkill = "LISTENING" | "READING" | "WRITING" | "SPEAKING";
export type SkillStatus = {
  state: "none" | "in-progress" | "done";
  /** L/R: estimasi dari tabel konversi. W/S: penilaian diri. */
  band: number | null;
  raw: string | null;
  at: Date | null;
};
export type PackageProgress = Record<PackSkill, SkillStatus> & { overall: number | null };

const NONE: SkillStatus = { state: "none", band: null, raw: null, at: null };

/** Hasil terakhir per skill untuk setiap paket. Hanya mode ujian yang menjadi
 * band; keseluruhan baru dihitung bila keempat skill punya band. */
export async function getPackageProgress(
  userId: string,
  packages: { id: string; listeningTestId: string; readingTestId: string }[],
): Promise<Map<string, PackageProgress>> {
  const testIds = packages.flatMap((p) => [p.listeningTestId, p.readingTestId]);
  const [attempts, packAttempts] = await Promise.all([
    prisma.attempt.findMany({
      where: { userId, mockTestId: { in: testIds }, mode: "EXAM" },
      orderBy: { startedAt: "desc" },
      select: { mockTestId: true, status: true, result: true, submittedAt: true },
    }),
    prisma.packageAttempt.findMany({
      where: { userId, packageId: { in: packages.map((p) => p.id) } },
      orderBy: { startedAt: "desc" },
      select: { packageId: true, skill: true, status: true, selfBand: true, submittedAt: true },
    }),
  ]);

  function testStatus(id: string): SkillStatus {
    const mine = attempts.filter((a) => a.mockTestId === id);
    if (mine.length === 0) return NONE;
    const done = mine.find((a) => a.status !== "IN_PROGRESS");
    const result = done?.result as AttemptResult | null | undefined;
    return {
      state: mine[0].status === "IN_PROGRESS" ? "in-progress" : "done",
      band: result?.band ?? null,
      raw: result ? `${result.rawScore}/${result.maxRawScore}` : null,
      at: done?.submittedAt ?? null,
    };
  }
  function selfStatus(packageId: string, skill: "WRITING" | "SPEAKING"): SkillStatus {
    const mine = packAttempts.filter((a) => a.packageId === packageId && a.skill === skill);
    if (mine.length === 0) return NONE;
    const done = mine.find((a) => a.status !== "IN_PROGRESS");
    return {
      state: mine[0].status === "IN_PROGRESS" ? "in-progress" : "done",
      band: mine.find((a) => a.selfBand !== null)?.selfBand ?? null,
      raw: null,
      at: done?.submittedAt ?? null,
    };
  }

  return new Map(
    packages.map((p) => {
      const skills = {
        LISTENING: testStatus(p.listeningTestId),
        READING: testStatus(p.readingTestId),
        WRITING: selfStatus(p.id, "WRITING"),
        SPEAKING: selfStatus(p.id, "SPEAKING"),
      };
      const bands = [
        skills.LISTENING.band,
        skills.READING.band,
        skills.WRITING.band,
        skills.SPEAKING.band,
      ];
      const overall = bands.every((b): b is number => b !== null)
        ? calculateOverallBand(bands as [number, number, number, number])
        : null;
      return [p.id, { ...skills, overall }];
    }),
  );
}
