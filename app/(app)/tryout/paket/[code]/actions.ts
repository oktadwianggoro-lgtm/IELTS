"use server";

import type { PackageAttempt } from "@prisma/client";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import { WRITING_SECONDS, type PackSpeaking, type PackWriting } from "@/lib/content/pack-schema";
import {
  SPEAKING_CRITERIA,
  WRITING_CRITERIA,
  speakingSelfBand,
  writingSelfBand,
  type CriterionKey,
} from "@/lib/scoring/self-assessment";
import { deleteRecording, saveRecording } from "@/lib/speaking/storage";
import { TRANSCODED_MIME_TYPE, transcodeToOpus } from "@/lib/speaking/transcode";

export type PackMode = "EXAM" | "PRACTICE";
export type PackPart = "part1" | "part2" | "part3";
export type PackAttemptData = {
  mode: PackMode;
  task1?: string;
  task2?: string;
  savedAt?: string;
  recordings?: Partial<Record<PackPart, { id: string; seconds: number }>>;
};
export type SelfScores = Partial<Record<CriterionKey, number>>;
export type PackAttemptState = {
  id: string;
  status: "IN_PROGRESS" | "SUBMITTED" | "AUTO_SUBMITTED";
  deadlineAt: string | null;
  data: PackAttemptData;
  /** WRITING: { task1, task2 }; SPEAKING: { all }. */
  selfCriteria: Record<string, SelfScores> | null;
  selfBand: number | null;
};
export type WritingModels = Record<"task1" | "task2", { sampleAnswer: string; sampleNotes: string }>;
export type SpeakingModels = Record<PackPart, string>;

/** Toleransi jaringan untuk simpanan terakhir tepat saat waktu habis. */
const GRACE_MS = 15_000;
const MAX_TEXT = 20_000;
const MAX_RECORDING_BYTES = 15 * 1024 * 1024;

const toState = (a: PackageAttempt): PackAttemptState => ({
  id: a.id,
  status: a.status as PackAttemptState["status"],
  deadlineAt: a.deadlineAt?.toISOString() ?? null,
  data: a.data as PackAttemptData,
  selfCriteria: a.selfCriteria as PackAttemptState["selfCriteria"],
  selfBand: a.selfBand,
});

async function closeIfExpired(a: PackageAttempt): Promise<PackageAttempt> {
  if (a.status !== "IN_PROGRESS" || !a.deadlineAt) return a;
  if (Date.now() < a.deadlineAt.getTime() + GRACE_MS) return a;
  return prisma.packageAttempt.update({
    where: { id: a.id },
    data: { status: "AUTO_SUBMITTED", submittedAt: a.deadlineAt },
  });
}

async function own(id: string) {
  const user = await requireUser();
  const attempt = await prisma.packageAttempt.findFirst({ where: { id, userId: user.id } });
  return { user, attempt: attempt && (await closeIfExpired(attempt)) };
}

async function notFoundError() {
  const { tr } = await getTr();
  return { error: tr("Sesi tidak ditemukan.", "Session not found.") };
}

export async function startPackAttemptAction(
  packageCode: string,
  skill: "WRITING" | "SPEAKING",
  mode: PackMode,
): Promise<PackAttemptState | { error: string }> {
  const user = await requireUser();
  const pack = await prisma.testPackage.findUnique({ where: { code: packageCode } });
  if (!pack || pack.reviewStatus !== "PUBLISHED" || !["WRITING", "SPEAKING"].includes(skill))
    return notFoundError();
  const open = await prisma.packageAttempt.findFirst({
    where: { userId: user.id, packageId: pack.id, skill, status: "IN_PROGRESS" },
    orderBy: { startedAt: "desc" },
  });
  if (open) {
    const current = await closeIfExpired(open);
    if (current.status === "IN_PROGRESS") return toState(current);
  }
  const safeMode: PackMode = mode === "PRACTICE" ? "PRACTICE" : "EXAM";
  return toState(
    await prisma.packageAttempt.create({
      data: {
        userId: user.id,
        packageId: pack.id,
        skill,
        deadlineAt:
          skill === "WRITING" && safeMode === "EXAM"
            ? new Date(Date.now() + WRITING_SECONDS * 1000)
            : null,
        data: { mode: safeMode },
      },
    }),
  );
}

export async function savePackWritingAction(
  attemptId: string,
  texts: { task1: string; task2: string },
): Promise<{ ok: true; closed: boolean } | { error: string }> {
  const { attempt } = await own(attemptId);
  if (!attempt || attempt.skill !== "WRITING") return notFoundError();
  if (attempt.status !== "IN_PROGRESS") return { ok: true, closed: true };
  await prisma.packageAttempt.update({
    where: { id: attempt.id },
    data: {
      data: {
        ...(attempt.data as object),
        task1: String(texts.task1).slice(0, MAX_TEXT),
        task2: String(texts.task2).slice(0, MAX_TEXT),
        savedAt: new Date().toISOString(),
      },
    },
  });
  return { ok: true, closed: false };
}

export async function finishPackAttemptAction(
  attemptId: string,
  texts?: { task1: string; task2: string },
): Promise<{ state: PackAttemptState; models: WritingModels | SpeakingModels } | { error: string }> {
  if (texts) {
    const saved = await savePackWritingAction(attemptId, texts);
    if ("error" in saved) return saved;
  }
  const { attempt } = await own(attemptId);
  if (!attempt) return notFoundError();
  if (attempt.status === "IN_PROGRESS") {
    const data = attempt.data as PackAttemptData;
    const empty =
      attempt.skill === "WRITING"
        ? !data.task1?.trim() && !data.task2?.trim()
        : Object.keys(data.recordings ?? {}).length === 0;
    const timeUp = attempt.deadlineAt !== null && attempt.deadlineAt.getTime() <= Date.now();
    if (empty && !timeUp) {
      const { tr } = await getTr();
      return {
        error: tr(
          "Belum ada jawaban. Kerjakan minimal satu bagian dulu.",
          "There is no answer yet. Complete at least one part first.",
        ),
      };
    }
    await prisma.packageAttempt.updateMany({
      where: { id: attempt.id, status: "IN_PROGRESS" },
      data: { status: timeUp ? "AUTO_SUBMITTED" : "SUBMITTED", submittedAt: new Date() },
    });
  }
  const done = await prisma.packageAttempt.findUniqueOrThrow({
    where: { id: attempt.id },
    include: { package: true },
  });
  const w = done.package.writing as unknown as PackWriting;
  const s = done.package.speaking as unknown as PackSpeaking;
  return {
    state: toState(done),
    models:
      done.skill === "WRITING"
        ? {
            task1: { sampleAnswer: w.task1.sampleAnswer, sampleNotes: w.task1.sampleNotes },
            task2: { sampleAnswer: w.task2.sampleAnswer, sampleNotes: w.task2.sampleNotes },
          }
        : {
            part1: s.part1.modelAnswer,
            part2: s.part2.modelAnswer,
            part3: s.part3.modelAnswer,
          },
  };
}

function cleanScores(scores: SelfScores | undefined, keys: CriterionKey[]): SelfScores {
  const out: SelfScores = {};
  for (const k of keys) {
    const v = scores?.[k];
    if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 9) out[k] = v;
  }
  return out;
}

/** Penilaian diri: satu-satunya sumber band Writing/Speaking di paket. */
export async function ratePackAttemptAction(
  attemptId: string,
  scores: Record<string, SelfScores>,
): Promise<{ selfBand: number | null } | { error: string }> {
  const { attempt } = await own(attemptId);
  if (!attempt || attempt.status === "IN_PROGRESS") return notFoundError();
  let selfCriteria: Record<string, SelfScores>;
  let selfBand: number | null;
  if (attempt.skill === "WRITING") {
    const task1 = cleanScores(scores.task1, WRITING_CRITERIA);
    const task2 = cleanScores(scores.task2, WRITING_CRITERIA);
    selfCriteria = { task1, task2 };
    selfBand = writingSelfBand(task1, task2);
  } else {
    const all = cleanScores(scores.all, SPEAKING_CRITERIA);
    selfCriteria = { all };
    selfBand = speakingSelfBand(all);
  }
  await prisma.packageAttempt.update({
    where: { id: attempt.id },
    data: { selfCriteria, selfBand },
  });
  return { selfBand };
}

export async function uploadPackRecordingAction(
  attemptId: string,
  part: PackPart,
  formData: FormData,
): Promise<{ id: string; seconds: number } | { error: string }> {
  const { user, attempt } = await own(attemptId);
  const { tr } = await getTr();
  if (
    !attempt ||
    attempt.skill !== "SPEAKING" ||
    attempt.status !== "IN_PROGRESS" ||
    !["part1", "part2", "part3"].includes(part)
  )
    return notFoundError();
  const data = attempt.data as PackAttemptData;
  const previous = data.recordings?.[part];
  if (previous && data.mode === "EXAM") return previous;

  const file = formData.get("audio");
  if (!(file instanceof File) || file.size === 0)
    return { error: tr("Rekaman kosong atau tidak valid.", "The recording is empty or invalid.") };
  if (file.size > MAX_RECORDING_BYTES)
    return { error: tr("Rekaman terlalu besar.", "The recording is too large.") };

  const original = Buffer.from(await file.arrayBuffer());
  const transcoded = await transcodeToOpus(original);
  const buffer = transcoded ?? original;
  const mimeType = transcoded ? TRANSCODED_MIME_TYPE : file.type || "audio/webm";
  const seconds = Math.min(3600, Math.max(0, Math.round(Number(formData.get("seconds")) || 0)));
  const recording = await prisma.speakingRecording.create({
    data: {
      userId: user.id,
      storageKey: await saveRecording(user.id, mimeType, buffer),
      mimeType,
      durationSeconds: seconds,
      sizeBytes: buffer.length,
    },
  });
  const saved = { id: recording.id, seconds };
  await prisma.packageAttempt.update({
    where: { id: attempt.id },
    data: { data: { ...data, recordings: { ...data.recordings, [part]: saved } } },
  });
  if (previous) {
    const old = await prisma.speakingRecording.findFirst({
      where: { id: previous.id, userId: user.id },
    });
    if (old) {
      await deleteRecording(old.storageKey);
      await prisma.speakingRecording.delete({ where: { id: old.id } }).catch(() => {});
    }
  }
  return saved;
}
