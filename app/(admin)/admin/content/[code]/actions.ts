"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { logAuditEvent } from "@/lib/audit/log";
import type { ContentStatus, Role } from "@prisma/client";
import { getTr } from "@/lib/i18n/get-tr";

type Transition = { to: ContentStatus; allowedRoles: Role[] };

/** Server-side source of truth for the editorial workflow — the UI only
 * shows buttons that match this, but every transition is re-checked here
 * regardless of what the client sent. Shared by both `Lesson` and
 * `ListeningPassage` (Fase 7) since both go through the identical
 * DRAFT→IN_REVIEW→APPROVED→PUBLISHED(/ARCHIVED) workflow. */
const TRANSITIONS: Record<ContentStatus, Transition[]> = {
  DRAFT: [{ to: "IN_REVIEW", allowedRoles: ["TEACHER", "ADMIN"] }],
  IN_REVIEW: [
    { to: "DRAFT", allowedRoles: ["TEACHER", "ADMIN"] },
    { to: "APPROVED", allowedRoles: ["ADMIN"] },
  ],
  APPROVED: [
    { to: "PUBLISHED", allowedRoles: ["ADMIN"] },
    { to: "DRAFT", allowedRoles: ["ADMIN"] },
  ],
  PUBLISHED: [{ to: "ARCHIVED", allowedRoles: ["ADMIN"] }],
  ARCHIVED: [{ to: "DRAFT", allowedRoles: ["ADMIN"] }],
};

export type ContentActionState = { error?: string } | null;

export async function transitionLessonStatusAction(
  lessonCode: string,
  targetStatus: ContentStatus,
): Promise<ContentActionState> {
  const user = await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();

  const lesson = await prisma.lesson.findUnique({ where: { code: lessonCode } });
  if (!lesson) return { error: tr("Lesson tidak ditemukan.", "Lesson not found.") };

  const allowed = TRANSITIONS[lesson.reviewStatus].find((t) => t.to === targetStatus);
  if (!allowed) {
    return {
      error: tr(
        `Tidak bisa pindah dari ${lesson.reviewStatus} ke ${targetStatus}.`,
        `Cannot move from ${lesson.reviewStatus} to ${targetStatus}.`,
      ),
    };
  }
  if (!allowed.allowedRoles.includes(user.role)) {
    return {
      error: tr(
        "Anda tidak punya izin untuk tindakan ini.",
        "You don't have permission for this action.",
      ),
    };
  }

  const isReviewDecision = targetStatus === "APPROVED" || targetStatus === "PUBLISHED";

  // Fase 2's CMS reviews a lesson and its mini-quiz as one unit (there's no
  // separate per-question review UI yet), so a lesson's questions follow its
  // PUBLISHED/ARCHIVED status — otherwise a "published" lesson's quiz (and
  // anything else, like the Fase 5 diagnostic, that correctly filters
  // questions by reviewStatus) silently has zero visible questions.
  await prisma.$transaction([
    prisma.lesson.update({
      where: { code: lessonCode },
      data: {
        reviewStatus: targetStatus,
        ...(isReviewDecision ? { reviewedById: user.id, reviewedAt: new Date() } : {}),
      },
    }),
    ...(targetStatus === "PUBLISHED" || targetStatus === "ARCHIVED"
      ? [
          prisma.question.updateMany({
            where: { lessonId: lesson.id },
            data: { reviewStatus: targetStatus },
          }),
        ]
      : []),
  ]);

  await logAuditEvent(user.id, "content_status_transition", "Lesson", lesson.id, {
    code: lessonCode,
    from: lesson.reviewStatus,
    to: targetStatus,
  });

  revalidatePath(`/admin/content/${lessonCode}`);
  revalidatePath("/admin/content");
  return null;
}

export async function transitionListeningPassageStatusAction(
  passageCode: string,
  targetStatus: ContentStatus,
): Promise<ContentActionState> {
  const user = await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();

  const passage = await prisma.listeningPassage.findUnique({ where: { code: passageCode } });
  if (!passage) return { error: tr("Listening passage tidak ditemukan.", "Listening passage not found.") };

  const allowed = TRANSITIONS[passage.reviewStatus].find((t) => t.to === targetStatus);
  if (!allowed) {
    return {
      error: tr(
        `Tidak bisa pindah dari ${passage.reviewStatus} ke ${targetStatus}.`,
        `Cannot move from ${passage.reviewStatus} to ${targetStatus}.`,
      ),
    };
  }
  if (!allowed.allowedRoles.includes(user.role)) {
    return {
      error: tr(
        "Anda tidak punya izin untuk tindakan ini.",
        "You don't have permission for this action.",
      ),
    };
  }

  const isReviewDecision = targetStatus === "APPROVED" || targetStatus === "PUBLISHED";

  // Same cascade rationale as transitionLessonStatusAction above (see
  // D-024): a passage's questions must follow its PUBLISHED/ARCHIVED status
  // or the Listening Lab silently shows "no questions" for a passage that
  // looks published.
  await prisma.$transaction([
    prisma.listeningPassage.update({
      where: { code: passageCode },
      data: {
        reviewStatus: targetStatus,
        ...(isReviewDecision ? { reviewedById: user.id, reviewedAt: new Date() } : {}),
      },
    }),
    ...(targetStatus === "PUBLISHED" || targetStatus === "ARCHIVED"
      ? [
          prisma.question.updateMany({
            where: { listeningPassageId: passage.id },
            data: { reviewStatus: targetStatus },
          }),
        ]
      : []),
  ]);

  await logAuditEvent(user.id, "content_status_transition", "ListeningPassage", passage.id, {
    code: passageCode,
    from: passage.reviewStatus,
    to: targetStatus,
  });

  revalidatePath(`/admin/content/${passageCode}`);
  revalidatePath("/admin/content");
  return null;
}

export async function transitionReadingPassageStatusAction(
  passageCode: string,
  targetStatus: ContentStatus,
): Promise<ContentActionState> {
  const user = await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();

  const passage = await prisma.readingPassage.findUnique({ where: { code: passageCode } });
  if (!passage) return { error: tr("Reading passage tidak ditemukan.", "Reading passage not found.") };

  const allowed = TRANSITIONS[passage.reviewStatus].find((t) => t.to === targetStatus);
  if (!allowed) {
    return {
      error: tr(
        `Tidak bisa pindah dari ${passage.reviewStatus} ke ${targetStatus}.`,
        `Cannot move from ${passage.reviewStatus} to ${targetStatus}.`,
      ),
    };
  }
  if (!allowed.allowedRoles.includes(user.role)) {
    return {
      error: tr(
        "Anda tidak punya izin untuk tindakan ini.",
        "You don't have permission for this action.",
      ),
    };
  }

  const isReviewDecision = targetStatus === "APPROVED" || targetStatus === "PUBLISHED";

  // Same cascade rationale as transitionLessonStatusAction above (see
  // D-024): a passage's questions must follow its PUBLISHED/ARCHIVED status
  // or the Reading Lab silently shows "no questions" for a passage that
  // looks published.
  await prisma.$transaction([
    prisma.readingPassage.update({
      where: { code: passageCode },
      data: {
        reviewStatus: targetStatus,
        ...(isReviewDecision ? { reviewedById: user.id, reviewedAt: new Date() } : {}),
      },
    }),
    ...(targetStatus === "PUBLISHED" || targetStatus === "ARCHIVED"
      ? [
          prisma.question.updateMany({
            where: { readingPassageId: passage.id },
            data: { reviewStatus: targetStatus },
          }),
        ]
      : []),
  ]);

  await logAuditEvent(user.id, "content_status_transition", "ReadingPassage", passage.id, {
    code: passageCode,
    from: passage.reviewStatus,
    to: targetStatus,
  });

  revalidatePath(`/admin/content/${passageCode}`);
  revalidatePath("/admin/content");
  return null;
}

export async function transitionWritingTaskStatusAction(
  taskCode: string,
  targetStatus: ContentStatus,
): Promise<ContentActionState> {
  const user = await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();

  const task = await prisma.writingTask.findUnique({ where: { code: taskCode } });
  if (!task) return { error: tr("Writing task tidak ditemukan.", "Writing task not found.") };

  const allowed = TRANSITIONS[task.reviewStatus].find((t) => t.to === targetStatus);
  if (!allowed) {
    return {
      error: tr(
        `Tidak bisa pindah dari ${task.reviewStatus} ke ${targetStatus}.`,
        `Cannot move from ${task.reviewStatus} to ${targetStatus}.`,
      ),
    };
  }
  if (!allowed.allowedRoles.includes(user.role)) {
    return {
      error: tr(
        "Anda tidak punya izin untuk tindakan ini.",
        "You don't have permission for this action.",
      ),
    };
  }

  const isReviewDecision = targetStatus === "APPROVED" || targetStatus === "PUBLISHED";

  // No nested `Question` cascade needed here (unlike Lesson/Listening/
  // Reading) — a WritingTask is free-response and has no Question rows.
  await prisma.writingTask.update({
    where: { code: taskCode },
    data: {
      reviewStatus: targetStatus,
      ...(isReviewDecision ? { reviewedById: user.id, reviewedAt: new Date() } : {}),
    },
  });

  await logAuditEvent(user.id, "content_status_transition", "WritingTask", task.id, {
    code: taskCode,
    from: task.reviewStatus,
    to: targetStatus,
  });

  revalidatePath(`/admin/content/${taskCode}`);
  revalidatePath("/admin/content");
  return null;
}

export async function transitionSpeakingPromptStatusAction(
  promptCode: string,
  targetStatus: ContentStatus,
): Promise<ContentActionState> {
  const user = await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();

  const prompt = await prisma.speakingPrompt.findUnique({ where: { code: promptCode } });
  if (!prompt) return { error: tr("Speaking prompt tidak ditemukan.", "Speaking prompt not found.") };

  const allowed = TRANSITIONS[prompt.reviewStatus].find((t) => t.to === targetStatus);
  if (!allowed) {
    return {
      error: tr(
        `Tidak bisa pindah dari ${prompt.reviewStatus} ke ${targetStatus}.`,
        `Cannot move from ${prompt.reviewStatus} to ${targetStatus}.`,
      ),
    };
  }
  if (!allowed.allowedRoles.includes(user.role)) {
    return {
      error: tr(
        "Anda tidak punya izin untuk tindakan ini.",
        "You don't have permission for this action.",
      ),
    };
  }

  const isReviewDecision = targetStatus === "APPROVED" || targetStatus === "PUBLISHED";

  // No nested `Question` cascade needed here either — free-response, same
  // rationale as WritingTask.
  await prisma.speakingPrompt.update({
    where: { code: promptCode },
    data: {
      reviewStatus: targetStatus,
      ...(isReviewDecision ? { reviewedById: user.id, reviewedAt: new Date() } : {}),
    },
  });

  await logAuditEvent(user.id, "content_status_transition", "SpeakingPrompt", prompt.id, {
    code: promptCode,
    from: prompt.reviewStatus,
    to: targetStatus,
  });

  revalidatePath(`/admin/content/${promptCode}`);
  revalidatePath("/admin/content");
  return null;
}

export async function transitionMockTestStatusAction(
  mockTestCode: string,
  targetStatus: ContentStatus,
): Promise<ContentActionState> {
  const user = await requireRole(["ADMIN", "TEACHER"]);
  const { tr } = await getTr();

  const mockTest = await prisma.mockTest.findUnique({
    where: { code: mockTestCode },
    include: {
      sections: {
        include: {
          listeningPassage: { select: { code: true, reviewStatus: true } },
          readingPassage: { select: { code: true, reviewStatus: true } },
        },
      },
    },
  });
  if (!mockTest) return { error: tr("Mock test tidak ditemukan.", "Mock test not found.") };

  const allowed = TRANSITIONS[mockTest.reviewStatus].find((t) => t.to === targetStatus);
  if (!allowed) {
    return {
      error: tr(
        `Tidak bisa pindah dari ${mockTest.reviewStatus} ke ${targetStatus}.`,
        `Cannot move from ${mockTest.reviewStatus} to ${targetStatus}.`,
      ),
    };
  }
  if (!allowed.allowedRoles.includes(user.role)) {
    return {
      error: tr(
        "Anda tidak punya izin untuk tindakan ini.",
        "You don't have permission for this action.",
      ),
    };
  }

  // A published mock test must be takeable: at least one section, and every
  // referenced passage already PUBLISHED (students can't see unpublished
  // passages, so the tryout would render empty or break mid-exam).
  if (targetStatus === "PUBLISHED") {
    if (mockTest.sections.length === 0) {
      return {
        error: tr(
          "Mock test belum punya section — tambahkan minimal satu section di Test Builder sebelum diterbitkan.",
          "This mock test has no sections — add at least one section in the Test Builder before publishing.",
        ),
      };
    }
    const unpublished = mockTest.sections
      .map((s) => s.listeningPassage ?? s.readingPassage)
      .filter((p) => !p || p.reviewStatus !== "PUBLISHED")
      .map((p) => p?.code ?? "?");
    if (unpublished.length > 0) {
      return {
        error: tr(
          `Passage berikut belum diterbitkan: ${unpublished.join(", ")}. Terbitkan dulu sebelum menerbitkan mock test ini.`,
          `These passages aren't published yet: ${unpublished.join(", ")}. Publish them before publishing this mock test.`,
        ),
      };
    }
  }

  const isReviewDecision = targetStatus === "APPROVED" || targetStatus === "PUBLISHED";

  // No nested cascade needed — a MockTestSection references an existing
  // Listening/ReadingPassage's own review status, it doesn't carry one of
  // its own to cascade.
  await prisma.mockTest.update({
    where: { code: mockTestCode },
    data: {
      reviewStatus: targetStatus,
      ...(isReviewDecision ? { reviewedById: user.id, reviewedAt: new Date() } : {}),
    },
  });

  await logAuditEvent(user.id, "content_status_transition", "MockTest", mockTest.id, {
    code: mockTestCode,
    from: mockTest.reviewStatus,
    to: targetStatus,
  });

  revalidatePath(`/admin/content/${mockTestCode}`);
  revalidatePath("/admin/content");
  return null;
}
