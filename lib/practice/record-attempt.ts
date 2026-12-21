import "server-only";
import { prisma } from "@/lib/db";
import { gradeAnswer } from "@/lib/content/grade-answer";
import type { AttemptSource } from "@prisma/client";
import { sm2Review } from "@/lib/srs/sm2";

/** Passage-bound questions can't be reviewed as text-only cards in
 * /buku-kesalahan (it links back to the lab instead), so a correct answer in
 * the Listening/Reading Lab IS their review: it advances their SM-2 schedule. */
const LAB_REVIEW_SOURCES: AttemptSource[] = [
  "LISTENING_PRACTICE",
  "READING_PRACTICE",
  // Soal paket tryout tidak punya halaman lab; mengulang tesnya adalah review-nya.
  "TRYOUT",
];

export type RecordedAttemptResult = { correct: boolean; explanation: string };

/**
 * Grades one answer, logs a `QuestionAttempt` (Master Prompt §8.4: "simpan
 * waktu menjawab, percobaan dan riwayat"), and — on a miss — upserts a Buku
 * Kesalahan entry so it surfaces for review today. Shared by every surface
 * that grades a `Question` outside its own lesson mini-quiz (Latihan
 * Harian, Listening Lab, and future labs) so this logic lives in one place.
 * Spaced-repetition state (interval/ease/repetitions) is advanced by the
 * dedicated review flow in /buku-kesalahan (D-026) — except for Listening/
 * Reading passage questions, whose review happens in their lab (see
 * LAB_REVIEW_SOURCES), otherwise they would stay "due" forever.
 */
export async function recordQuestionAttempt(
  userId: string,
  question: {
    id: string;
    type: string;
    answerKey: unknown;
    acceptedAnswers?: unknown;
    options?: unknown;
    explanation: string;
  },
  submitted: string | string[],
  timeSpentMs: number,
  source: AttemptSource,
): Promise<RecordedAttemptResult> {
  const correct = gradeAnswer(question, submitted);

  await prisma.questionAttempt.create({
    data: {
      userId,
      questionId: question.id,
      source,
      submitted,
      correct,
      timeSpentMs: Math.max(0, Math.round(timeSpentMs)),
    },
  });

  if (!correct) {
    const now = new Date();
    await prisma.mistakeBookEntry.upsert({
      where: { userId_questionId: { userId, questionId: question.id } },
      create: {
        userId,
        questionId: question.id,
        lastSubmittedAnswer: submitted,
        nextReviewAt: now,
      },
      update: { lastSubmittedAnswer: submitted, nextReviewAt: now },
    });
  } else if (LAB_REVIEW_SOURCES.includes(source)) {
    const now = new Date();
    const entry = await prisma.mistakeBookEntry.findUnique({
      where: { userId_questionId: { userId, questionId: question.id } },
    });
    if (entry && entry.nextReviewAt <= now) {
      const { state, nextReviewAt } = sm2Review(
        {
          intervalDays: entry.intervalDays,
          easeFactor: entry.easeFactor,
          repetitions: entry.repetitions,
        },
        4,
        now,
      );
      await prisma.mistakeBookEntry.update({
        where: { id: entry.id },
        data: {
          ...state,
          nextReviewAt,
          reviewCount: { increment: 1 },
          lastReviewedAt: now,
        },
      });
    }
  }

  return { correct, explanation: question.explanation };
}
