import { Card, CardContent } from "@/components/ui/card";
import { PracticeSessionForm } from "@/components/practice/practice-session-form";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { generatePracticeSet, type PracticeCandidate } from "@/lib/practice/generate-set";
import type { QuizQuestionPublic } from "@/components/content/question-input";
import type { SkillArea } from "@prisma/client";
import Link from "next/link";
import { getTr } from "@/lib/i18n/get-tr";

const SET_SIZE = 15;

/** `?fokus=` values → the skill the set is limited to (from /grammar-vocabulary). */
const FOCUS: Record<string, SkillArea> = {
  grammar: "GRAMMAR",
  vocabulary: "VOCABULARY",
  pronunciation: "PRONUNCIATION",
  strategi: "TEST_STRATEGY",
};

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
  const focusSkill = fokus ? FOCUS[fokus] : undefined;
  const now = new Date();

  const [allQuestions, latestDiagnostic, recentProgress, dueMistakes] = await Promise.all([
    prisma.question.findMany({
      // Listening/Reading questions need their passage for context — see
      // docs/DECISIONS.md D-030/D-034. Scoped to their own labs only.
      where: {
        reviewStatus: "PUBLISHED",
        listeningPassageId: null,
        readingPassageId: null,
        ...(focusSkill ? { skill: focusSkill } : {}),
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
  ]);

  const candidates: PracticeCandidate[] = allQuestions.map((q) => ({
    questionId: q.id,
    skill: q.skill,
    lessonId: q.lessonId,
  }));

  const selected = generatePracticeSet({
    candidates: shuffle(candidates),
    weakSkillsAscending: (latestDiagnostic?.skillEstimates ?? []).map((s) => s.skill),
    recentLessonIds: new Set(recentProgress.map((p) => p.lessonId)),
    dueReviewQuestionIds: new Set(dueMistakes.map((m) => m.questionId)),
    size: SET_SIZE,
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
          {focusSkill
            ? ` — ${focusSkill === "TEST_STRATEGY" ? "Test Strategy" : focusSkill.charAt(0) + focusSkill.slice(1).toLowerCase()}`
            : ""}
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {focusSkill
            ? tr(
                "Set latihan terfokus: semua soal dari satu area, diprioritaskan dari materi yang baru Anda pelajari dan review Buku Kesalahan yang jatuh tempo.",
                "Focused set: every question comes from one area, prioritising what you studied recently and Mistake Book reviews that are due.",
              )
            : tr(
                "Set latihan adaptif: campuran soal dari area kelemahan Anda, materi yang baru dipelajari, dan review Buku Kesalahan yang sudah jatuh tempo.",
                "Adaptive set: a mix of questions from your weak areas, recently studied material, and Mistake Book reviews that are due.",
              )}
        </p>
        <nav
          aria-label={tr("Fokus latihan", "Practice focus")}
          className="mt-3 flex flex-wrap gap-2 text-sm"
        >
          {[
            {
              href: "/latihan-harian",
              label: tr("Campuran adaptif", "Adaptive mix"),
              on: !focusSkill,
            },
            {
              href: "/latihan-harian?fokus=grammar",
              label: "Grammar",
              on: focusSkill === "GRAMMAR",
            },
            {
              href: "/latihan-harian?fokus=vocabulary",
              label: "Vocabulary",
              on: focusSkill === "VOCABULARY",
            },
            {
              href: "/latihan-harian?fokus=pronunciation",
              label: "Pronunciation",
              on: focusSkill === "PRONUNCIATION",
            },
            {
              href: "/latihan-harian?fokus=strategi",
              label: tr("Strategi Tes", "Test Strategy"),
              on: focusSkill === "TEST_STRATEGY",
            },
          ].map((f) => (
            <Link
              key={f.href}
              href={f.href}
              aria-current={f.on ? "page" : undefined}
              className={`rounded-full border px-3 py-1 transition-colors ${f.on ? "bg-brand-navy border-brand-navy text-white" : "hover:border-brand-navy"}`}
            >
              {f.label}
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
        <PracticeSessionForm key={fokus ?? "mix"} questions={publicQuestions} />
      )}
    </div>
  );
}
