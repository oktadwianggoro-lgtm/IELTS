import { Card, CardContent } from "@/components/ui/card";
import { PracticeSessionForm } from "@/components/practice/practice-session-form";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { generatePracticeSet, type PracticeCandidate } from "@/lib/practice/generate-set";
import type { QuizQuestionPublic } from "@/components/content/question-input";
import { PRACTICE_MODES, levelsForBand } from "@/lib/practice/modes";
import { rankWeakSkills } from "@/lib/practice/weak-skills";
import { getRecentSkillAccuracy } from "@/lib/gamification/summary";
import Link from "next/link";
import { getTr } from "@/lib/i18n/get-tr";

function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export default async function LatihanHarianPage({
  searchParams,
}: {
  searchParams: Promise<{ fokus?: string }>;
}) {
  const user = await requireUser();
  const { tr } = await getTr();
  const { fokus } = await searchParams;
  const mode = PRACTICE_MODES.find((m) => m.key === (fokus ?? "")) ?? PRACTICE_MODES[0];
  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
    select: { targetOverallBand: true },
  });
  const now = new Date();

  const [allQuestions, latestDiagnostic, recentProgress, dueMistakes, recentAccuracy] = await Promise.all([
    prisma.question.findMany({
      // Listening/Reading questions need their passage for context — see
      // docs/DECISIONS.md D-030/D-034. Scoped to their own labs only.
      where: {
        reviewStatus: "PUBLISHED",
        listeningPassageId: null,
        readingPassageId: null,
        ...mode.where,
        ...(mode.key === "tantangan"
          ? { lesson: { level: { in: levelsForBand(profile?.targetOverallBand) } } }
          : {}),
      },
      select: {
        id: true,
        code: true,
        skill: true,
        lessonId: true,
        type: true,
        prompt: true,
        options: true,
      },
    }),
    prisma.diagnosticResult.findFirst({
      where: { userId: user.id, status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
      include: { skillEstimates: { orderBy: { scorePercent: "asc" } } },
    }),
    prisma.lessonProgress.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 10,
      select: { lessonId: true },
    }),
    prisma.mistakeBookEntry.findMany({
      where: { userId: user.id, nextReviewAt: { lte: now } },
      select: { questionId: true },
    }),
    getRecentSkillAccuracy(user.id),
  ]);

  const candidates: PracticeCandidate[] = allQuestions.map((q) => ({
    questionId: q.id,
    skill: q.skill,
    lessonId: q.lessonId,
  }));

  const selected = generatePracticeSet({
    candidates: shuffle(candidates),
    weakSkillsAscending: rankWeakSkills(recentAccuracy, latestDiagnostic?.skillEstimates ?? []),
    recentLessonIds: new Set(recentProgress.map((p) => p.lessonId)),
    dueReviewQuestionIds: new Set(dueMistakes.map((m) => m.questionId)),
    size: mode.size,
    weights: mode.weights,
  });

  const byId = new Map(allQuestions.map((q) => [q.id, q]));
  const publicQuestions: QuizQuestionPublic[] = selected
    .map((s) => byId.get(s.questionId))
    .filter((q): q is NonNullable<typeof q> => Boolean(q))
    .map((q) => ({
      code: q.code,
      type: q.type,
      prompt: q.prompt as { text: string; instructions?: string },
      options: q.options as { id: string; text: string }[] | null,
    }));

  return (
    <div className="page-container-narrow space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {tr("Latihan Harian", "Daily Practice")}
          {mode.key ? ` — ${tr(mode.label.id, mode.label.en)}` : ""}
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {tr(mode.note.id, mode.note.en)}
        </p>
        <nav
          aria-label={tr("Fokus latihan", "Practice focus")}
          className="mt-3 flex flex-wrap gap-2 text-sm"
        >
          {PRACTICE_MODES.map((m) => (
            <Link
              key={m.key}
              href={m.key ? `/latihan-harian?fokus=${m.key}` : "/latihan-harian"}
              aria-current={m === mode ? "page" : undefined}
              className={`rounded-full border px-3 py-1 transition-colors ${m === mode ? "bg-brand-navy border-brand-navy text-brand-navy-foreground" : "hover:border-brand-navy"}`}
            >
              {tr(m.label.id, m.label.en)}
            </Link>
          ))}
        </nav>
      </div>

      {publicQuestions.length === 0 ? (
        <Card>
          <CardContent className="text-muted-foreground py-6 text-center text-sm">
            {tr(
              "Belum ada soal yang bisa dipakai untuk latihan ini. Coba lagi nanti setelah lebih banyak materi diterbitkan.",
              "There are no questions available for this practice yet. Try again once more material is published.",
            )}
          </CardContent>
        </Card>
      ) : (
        <PracticeSessionForm key={mode.key} questions={publicQuestions} seconds={mode.seconds} />
      )}
    </div>
  );
}
