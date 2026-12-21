"use server";

import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { describeExpectedAnswer, gradeAnswer } from "@/lib/content/grade-answer";
import { sortQuestionsByCode } from "@/lib/content/sort-questions";
import { recordQuestionAttempt } from "@/lib/practice/record-attempt";
import { rawToBand } from "@/lib/scoring/raw-to-band";
import type { AttemptStatus } from "@prisma/client";
import { getTr } from "@/lib/i18n/get-tr";
import { FULL_TEST_QUESTIONS } from "@/lib/scoring/full-test";

export type AttemptResult = {
  rawScore: number;
  maxRawScore: number;
  /** Only set for a full 40-question Listening/Reading test (see
   * FULL_TEST_QUESTIONS); shorter tests get raw score + percentage only. */
  band: number | null;
  bandSourceUrl: string | null;
  accuracyByType: Record<string, { correct: number; total: number }>;
  timeUsedSeconds: number;
  weakTopics: { topic: string; wrongCount: number }[];
};

export type AttemptMode = "EXAM" | "PRACTICE";
/** Mode latihan tidak dibatasi waktu; tenggat ini hanya menutup sesi yang terlupakan. */
const PRACTICE_SECONDS = 30 * 24 * 60 * 60;

export type AttemptState = {
  id: string;
  mode: AttemptMode;
  status: AttemptStatus;
  deadlineAt: string;
  answers: Record<string, string | string[]>;
  flaggedQuestionCodes: string[];
  result: AttemptResult | null;
};

/**
 * Finds the user's existing IN_PROGRESS attempt for this mock test (true
 * "resume" — same attempt, not a new one), auto-finalizing it first if its
 * deadline has already passed while nobody was looking. Creates a new
 * attempt only if none exists. `deadlineAt` is computed once, here, from
 * the server clock — the sole source of truth auto-submit checks against.
 */
export async function startOrResumeAttemptAction(
  mockTestCode: string,
  mode: AttemptMode = "EXAM",
): Promise<AttemptState | { error: string }> {
  const user = await requireUser();
  if (mode !== "EXAM" && mode !== "PRACTICE") mode = "EXAM";
  const mockTest = await prisma.mockTest.findUnique({
    where: { code: mockTestCode },
    include: { blueprint: true },
  });
  if (!mockTest || mockTest.reviewStatus !== "PUBLISHED") {
    const { tr } = await getTr();
    return { error: tr("Mock test tidak ditemukan.", "Mock test not found.") };
  }

  const existing = await prisma.attempt.findFirst({
    where: { userId: user.id, mockTestId: mockTest.id, status: "IN_PROGRESS", mode },
    orderBy: { startedAt: "desc" },
  });

  if (existing) {
    const finalized = await finalizeIfExpired(existing.id);
    if (finalized) return toAttemptState(finalized);
    await prisma.attemptEvent.create({ data: { attemptId: existing.id, type: "resumed" } });
    return toAttemptState(existing);
  }

  const startedAt = new Date();
  const deadlineAt = new Date(
    startedAt.getTime() +
      (mode === "PRACTICE" ? PRACTICE_SECONDS : mockTest.blueprint.totalSeconds) * 1000,
  );
  const attempt = await prisma.attempt.create({
    data: { userId: user.id, mockTestId: mockTest.id, mode, startedAt, deadlineAt },
  });
  await prisma.attemptEvent.create({ data: { attemptId: attempt.id, type: "started" } });

  return toAttemptState(attempt);
}

/** Re-reads attempt state, auto-finalizing first if the deadline has
 * passed — this is how a client that reconnects after being offline past
 * time's-up still ends up looking at a SUBMITTED result instead of being
 * stuck "in progress" forever. */
export async function getAttemptStateAction(
  attemptId: string,
): Promise<AttemptState | { error: string }> {
  const user = await requireUser();
  const attempt = await prisma.attempt.findUnique({ where: { id: attemptId } });
  const { tr } = await getTr();
  if (!attempt || attempt.userId !== user.id) {
    return { error: tr("Attempt tidak ditemukan.", "Attempt not found.") };
  }

  const finalized = await finalizeIfExpired(attempt.id);
  return toAttemptState(finalized ?? attempt);
}

export type SaveAnswerResult = { ok: true; autoSubmitted: boolean } | { error: string };

export async function saveAnswerAction(
  attemptId: string,
  questionCode: string,
  value: string | string[],
): Promise<SaveAnswerResult> {
  const user = await requireUser();
  const attempt = await prisma.attempt.findUnique({ where: { id: attemptId } });
  const { tr } = await getTr();
  if (!attempt || attempt.userId !== user.id) {
    return { error: tr("Attempt tidak ditemukan.", "Attempt not found.") };
  }

  const finalized = await finalizeIfExpired(attempt.id);
  if (finalized) return { ok: true, autoSubmitted: true };
  if (attempt.status !== "IN_PROGRESS") {
    return { error: tr("Attempt sudah selesai.", "This attempt is already finished.") };
  }

  const question = await prisma.question.findUnique({ where: { code: questionCode } });
  if (!question) return { error: tr("Soal tidak ditemukan.", "Question not found.") };

  await prisma.attemptAnswer.upsert({
    where: { attemptId_questionId: { attemptId, questionId: question.id } },
    create: { attemptId, questionId: question.id, value },
    update: { value },
  });

  return { ok: true, autoSubmitted: false };
}

export async function toggleFlagAction(
  attemptId: string,
  questionCode: string,
): Promise<{ flaggedQuestionCodes: string[] } | { error: string }> {
  const user = await requireUser();
  const attempt = await prisma.attempt.findUnique({ where: { id: attemptId } });
  const { tr } = await getTr();
  if (!attempt || attempt.userId !== user.id) {
    return { error: tr("Attempt tidak ditemukan.", "Attempt not found.") };
  }
  if (attempt.status !== "IN_PROGRESS") {
    return { error: tr("Attempt sudah selesai.", "This attempt is already finished.") };
  }

  const current = (attempt.flaggedQuestionCodes as string[]) ?? [];
  const next = current.includes(questionCode)
    ? current.filter((c) => c !== questionCode)
    : [...current, questionCode];

  const updated = await prisma.attempt.update({
    where: { id: attemptId },
    data: { flaggedQuestionCodes: next },
  });
  await prisma.attemptEvent.create({
    data: {
      attemptId,
      type: next.includes(questionCode) ? "flagged" : "unflagged",
    },
  });

  return { flaggedQuestionCodes: updated.flaggedQuestionCodes as string[] };
}

export async function submitAttemptAction(
  attemptId: string,
): Promise<AttemptState | { error: string }> {
  const user = await requireUser();
  const attempt = await prisma.attempt.findUnique({ where: { id: attemptId } });
  const { tr } = await getTr();
  if (!attempt || attempt.userId !== user.id) {
    return { error: tr("Attempt tidak ditemukan.", "Attempt not found.") };
  }

  const finalized =
    (await finalizeIfExpired(attempt.id)) ?? (await finalize(attempt.id, "SUBMITTED"));
  return toAttemptState(finalized);
}

/** Finalizes (grades + locks) an attempt if its deadline has passed and it
 * is still IN_PROGRESS; returns null (no-op) otherwise. Called from every
 * read/write entry point so auto-submit is enforced server-side no matter
 * which request happens to notice the deadline first — never trusted to
 * the client's own countdown alone. */
async function finalizeIfExpired(attemptId: string) {
  const attempt = await prisma.attempt.findUniqueOrThrow({ where: { id: attemptId } });
  if (attempt.status !== "IN_PROGRESS") return null;
  if (Date.now() < attempt.deadlineAt.getTime()) return null;
  return finalize(attemptId, "AUTO_SUBMITTED");
}

async function finalize(attemptId: string, status: "SUBMITTED" | "AUTO_SUBMITTED") {
  const attempt = await prisma.attempt.findUniqueOrThrow({
    where: { id: attemptId },
    include: {
      mockTest: { include: { blueprint: true, sections: true } },
      answers: { include: { question: { include: { topics: { include: { topic: true } } } } } },
    },
  });
  if (attempt.status !== "IN_PROGRESS") {
    return { ...attempt, result: attempt.result as AttemptResult | null };
  }

  const now = new Date();
  const timeUsedSeconds = Math.round(
    (Math.min(now.getTime(), attempt.deadlineAt.getTime()) - attempt.startedAt.getTime()) / 1000,
  );

  // All questions across every section count toward maxRawScore, even
  // ones the student never answered (an empty submission is just wrong).
  const listeningPassageIds = attempt.mockTest.sections
    .map((s) => s.listeningPassageId)
    .filter((id): id is string => Boolean(id));
  const readingPassageIds = attempt.mockTest.sections
    .map((s) => s.readingPassageId)
    .filter((id): id is string => Boolean(id));

  const allQuestions = await prisma.question.findMany({
    where: {
      // Same set the test page shows — unpublished questions never count.
      reviewStatus: "PUBLISHED",
      OR: [
        ...(listeningPassageIds.length > 0
          ? [{ listeningPassageId: { in: listeningPassageIds } }]
          : []),
        ...(readingPassageIds.length > 0 ? [{ readingPassageId: { in: readingPassageIds } }] : []),
      ],
    },
    include: { topics: { include: { topic: true } } },
  });

  const answerByQuestionId = new Map(attempt.answers.map((a) => [a.questionId, a]));
  const accuracyByType: Record<string, { correct: number; total: number }> = {};
  const wrongTopicCounts = new Map<string, number>();
  let rawScore = 0;
  const graded = allQuestions.map((question) => {
    const answer = answerByQuestionId.get(question.id);
    const submitted = (answer?.value as string | string[] | undefined) ?? "";
    return { question, answer, submitted, correct: gradeAnswer(question, submitted) };
  });

  for (const { question, correct } of graded) {
    if (correct) rawScore += 1;

    accuracyByType[question.type] ??= { correct: 0, total: 0 };
    accuracyByType[question.type].total += 1;
    if (correct) accuracyByType[question.type].correct += 1;

    if (!correct) {
      for (const qt of question.topics) {
        wrongTopicCounts.set(qt.topic.name, (wrongTopicCounts.get(qt.topic.name) ?? 0) + 1);
      }
    }
  }

  // Raw-score conversion tables are published for a full 40-question
  // Listening/Reading paper only; applying them to a shorter mini mock
  // would overstate precision, so those get raw score + percentage only.
  const skill = attempt.mockTest.blueprint.skill;
  const bandEligible =
    attempt.mode === "EXAM" &&
    allQuestions.length === FULL_TEST_QUESTIONS && (skill === "LISTENING" || skill === "READING");
  const bandResult = bandEligible
    ? await rawToBand(rawScore, skill, attempt.mockTest.blueprint.examType)
    : null;

  const weakTopics = [...wrongTopicCounts.entries()]
    .map(([topic, wrongCount]) => ({ topic, wrongCount }))
    .sort((a, b) => b.wrongCount - a.wrongCount)
    .slice(0, 5);

  const result: AttemptResult = {
    rawScore,
    maxRawScore: allQuestions.length,
    band: bandResult?.band ?? null,
    bandSourceUrl: bandResult && "sourceUrl" in bandResult ? bandResult.sourceUrl : null,
    accuracyByType,
    timeUsedSeconds,
    weakTopics,
  };

  // Klaim atomik: bila dua permintaan submit datang bersamaan (klik ganda, timer
  // habis saat tombol ditekan), hanya satu yang mencatat jawaban dan XP.
  const claimed = await prisma.attempt.updateMany({
    where: { id: attemptId, status: "IN_PROGRESS" },
    data: { status, submittedAt: now, result: result as object },
  });
  const updated = await prisma.attempt.findUniqueOrThrow({ where: { id: attemptId } });
  if (claimed.count === 0) return { ...updated, result: updated.result as AttemptResult | null };

  // Masuk riwayat jawaban dan Buku Kesalahan. timeSpentMs 0: satu timer untuk
  // seluruh tes, jadi tidak ada waktu per soal (docs/SCORING.md §4).
  for (const { question, answer, submitted, correct } of graded) {
    await recordQuestionAttempt(attempt.userId, question, submitted, 0, "TRYOUT");
    if (answer)
      await prisma.attemptAnswer.update({ where: { id: answer.id }, data: { correct } });
  }
  await prisma.attemptEvent.create({
    data: { attemptId, type: status === "AUTO_SUBMITTED" ? "auto_submitted" : "submitted" },
  });

  return { ...updated, result };
}

async function toAttemptState(attempt: {
  id: string;
  mode: string;
  status: AttemptStatus;
  deadlineAt: Date;
  flaggedQuestionCodes: unknown;
  result: unknown;
}): Promise<AttemptState> {
  const answerRows = await prisma.attemptAnswer.findMany({
    where: { attemptId: attempt.id },
    include: { question: { select: { code: true } } },
  });
  const answers: Record<string, string | string[]> = {};
  for (const row of answerRows) {
    answers[row.question.code] = row.value as string | string[];
  }

  return {
    id: attempt.id,
    mode: attempt.mode === "PRACTICE" ? "PRACTICE" : "EXAM",
    status: attempt.status,
    deadlineAt: attempt.deadlineAt.toISOString(),
    answers,
    flaggedQuestionCodes: (attempt.flaggedQuestionCodes as string[]) ?? [],
    result: (attempt.result as AttemptResult | null) ?? null,
  };
}

export type AnswerFeedback = {
  correct: boolean;
  expected: string;
  explanation: string;
  evidence: string | null;
};

/** Mode latihan saja: memeriksa satu soal tanpa mengakhiri sesi. Di mode ujian
 * kunci tidak pernah dikirim sebelum submit. */
export async function checkAnswerAction(
  attemptId: string,
  questionCode: string,
  value: string | string[],
): Promise<AnswerFeedback | { error: string }> {
  const user = await requireUser();
  const { tr } = await getTr();
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: { mockTest: { include: { sections: true } } },
  });
  if (!attempt || attempt.userId !== user.id || attempt.mode !== "PRACTICE")
    return { error: tr("Hanya tersedia di mode latihan.", "Only available in practice mode.") };
  const question = await prisma.question.findUnique({ where: { code: questionCode } });
  const inTest = attempt.mockTest.sections.some(
    (s) =>
      question &&
      ((s.listeningPassageId && s.listeningPassageId === question.listeningPassageId) ||
        (s.readingPassageId && s.readingPassageId === question.readingPassageId)),
  );
  if (!question || !inTest) return { error: tr("Soal tidak ditemukan.", "Question not found.") };
  return {
    correct: gradeAnswer(question, value),
    expected: describeExpectedAnswer(question),
    explanation: question.explanation,
    evidence: question.evidence,
  };
}

export type ReviewItem = AnswerFeedback & { code: string; submitted: string };
export type AttemptReview = {
  items: ReviewItem[];
  transcripts: { order: number; turns: { speaker: string; text: string }[] }[];
};

/** Pembahasan lengkap + transkrip; hanya setelah attempt selesai. */
export async function getAttemptReviewAction(
  attemptId: string,
): Promise<AttemptReview | { error: string }> {
  const user = await requireUser();
  const { tr } = await getTr();
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      answers: true,
      mockTest: {
        include: {
          sections: {
            orderBy: { order: "asc" },
            include: {
              listeningPassage: { include: { questions: true } },
              readingPassage: { include: { questions: true } },
            },
          },
        },
      },
    },
  });
  if (!attempt || attempt.userId !== user.id || attempt.status === "IN_PROGRESS")
    return {
      error: tr("Pembahasan tersedia setelah tes selesai.", "The review opens after the test."),
    };
  const byQuestion = new Map(attempt.answers.map((x) => [x.questionId, x]));
  const { sections } = attempt.mockTest;
  return {
    items: sections.flatMap((s) =>
      sortQuestionsByCode(
        (s.listeningPassage ?? s.readingPassage)?.questions.filter(
          (q) => q.reviewStatus === "PUBLISHED",
        ) ?? [],
      ).map((q) => {
        const value = (byQuestion.get(q.id)?.value as string | string[] | undefined) ?? "";
        const raw = Array.isArray(value) ? value.join(", ") : value;
        const option = (q.options as { id: string; text: string }[] | null)?.find(
          (o) => o.id === raw,
        );
        return {
          code: q.code,
          submitted: option?.text ?? raw,
          correct: gradeAnswer(q, value),
          expected: describeExpectedAnswer(q),
          explanation: q.explanation,
          evidence: q.evidence,
        };
      }),
    ),
    transcripts: sections.flatMap((s) =>
      s.listeningPassage
        ? [
            {
              order: s.order,
              turns: s.listeningPassage.script as { speaker: string; text: string }[],
            },
          ]
        : [],
    ),
  };
}
