import "dotenv/config";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { loadContent } from "../../lib/content/loader";
import { MOCK_SOURCE } from "../../lib/content/pack-schema";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

type Counts = { created: number; updated: number };
function bump(counts: Counts, wasCreate: boolean) {
  if (wasCreate) counts.created++;
  else counts.updated++;
}

async function main() {
  const contentRoot = join(process.cwd(), "content");
  const result = loadContent(contentRoot);

  if (!result.ok) {
    console.error(`[content:import] Dibatalkan — ${result.errors.length} file tidak valid:\n`);
    for (const err of result.errors) {
      console.error(`  ✗ ${err.file}\n    ${err.message}`);
    }
    process.exitCode = 1;
    return;
  }

  // Passage dan mock test milik paket diimpor lewat jalur yang sama, hanya
  // ditandai sourceType "mock" agar tidak muncul di lab.
  const mockCodes = new Set<string>();
  for (const p of result.packs) {
    for (const x of [...p.listeningPassages, ...p.readingPassages, ...p.mockTests])
      mockCodes.add(x.code);
    result.listeningPassages.push(...p.listeningPassages);
    result.readingPassages.push(...p.readingPassages);
    result.mockTests.push(...p.mockTests);
  }
  const sourceType = (code: string) => (mockCodes.has(code) ? MOCK_SOURCE : "original");
  const packageCounts: Counts = { created: 0, updated: 0 };

  const topicCounts: Counts = { created: 0, updated: 0 };
  const coursePathCounts: Counts = { created: 0, updated: 0 };
  const moduleCounts: Counts = { created: 0, updated: 0 };
  const lessonCounts: Counts = { created: 0, updated: 0 };
  const questionCounts: Counts = { created: 0, updated: 0 };
  const listeningPassageCounts: Counts = { created: 0, updated: 0 };
  const readingPassageCounts: Counts = { created: 0, updated: 0 };
  const writingTaskCounts: Counts = { created: 0, updated: 0 };
  const speakingPromptCounts: Counts = { created: 0, updated: 0 };
  const blueprintCounts: Counts = { created: 0, updated: 0 };
  const mockTestCounts: Counts = { created: 0, updated: 0 };

  // ---- topics ----
  const topicIdByCode = new Map<string, string>();
  for (const t of result.topics) {
    const existing = await prisma.topic.findUnique({ where: { code: t.code } });
    const row = await prisma.topic.upsert({
      where: { code: t.code },
      update: { name: t.name, skill: t.skill ?? null },
      create: { code: t.code, name: t.name, skill: t.skill ?? null },
    });
    bump(topicCounts, !existing);
    topicIdByCode.set(t.code, row.id);
  }

  // ---- course paths ----
  const coursePathIdByCode = new Map<string, string>();
  for (const cp of result.coursePaths) {
    const existing = await prisma.coursePath.findUnique({ where: { code: cp.code } });
    const row = await prisma.coursePath.upsert({
      where: { code: cp.code },
      update: { title: cp.title, description: cp.description, order: cp.order },
      create: { code: cp.code, title: cp.title, description: cp.description, order: cp.order },
    });
    bump(coursePathCounts, !existing);
    coursePathIdByCode.set(cp.code, row.id);
  }

  // ---- modules ----
  const moduleIdByCode = new Map<string, string>();
  for (const m of result.modules) {
    const coursePathId = coursePathIdByCode.get(m.coursePathCode)!;
    const existing = await prisma.module.findUnique({ where: { code: m.code } });
    const row = await prisma.module.upsert({
      where: { code: m.code },
      update: {
        title: m.title,
        description: m.description,
        level: m.level,
        skill: m.skill,
        order: m.order,
        coursePathId,
      },
      create: {
        code: m.code,
        title: m.title,
        description: m.description,
        level: m.level,
        skill: m.skill,
        order: m.order,
        coursePathId,
      },
    });
    bump(moduleCounts, !existing);
    moduleIdByCode.set(m.code, row.id);
  }

  // ---- lessons (pass 1: upsert core fields + topics) ----
  const lessonIdByCode = new Map<string, string>();
  for (const l of result.lessons) {
    const moduleId = moduleIdByCode.get(l.moduleCode)!;
    const existing = await prisma.lesson.findUnique({ where: { code: l.code } });
    const data = {
      title: l.title,
      level: l.level,
      skill: l.skill,
      targetBandRange: l.targetBandRange,
      estimatedMinutes: l.estimatedMinutes,
      order: l.order,
      objectives: l.objectives,
      content: l.content,
      sourceNotes: l.sourceNotes,
      moduleId,
    };
    const row = existing
      ? await prisma.lesson.update({
          where: { code: l.code },
          data: { ...data, contentVersion: { increment: 1 } },
        })
      : await prisma.lesson.create({ data: { ...data, code: l.code } });
    bump(lessonCounts, !existing);
    lessonIdByCode.set(l.code, row.id);

    await prisma.lessonTopic.deleteMany({ where: { lessonId: row.id } });
    for (const topicCode of l.topics) {
      await prisma.lessonTopic.create({
        data: { lessonId: row.id, topicId: topicIdByCode.get(topicCode)! },
      });
    }
  }

  // ---- lessons (pass 2: prerequisites, now that every lesson has an id) ----
  for (const l of result.lessons) {
    const lessonId = lessonIdByCode.get(l.code)!;
    await prisma.lessonPrerequisite.deleteMany({ where: { lessonId } });
    for (const prereqCode of l.prerequisites) {
      await prisma.lessonPrerequisite.create({
        data: { lessonId, prerequisiteLessonId: lessonIdByCode.get(prereqCode)! },
      });
    }
  }

  // ---- questions ----
  for (const l of result.lessons) {
    const lessonId = lessonIdByCode.get(l.code)!;
    for (const q of l.questions) {
      const existing = await prisma.question.findUnique({ where: { code: q.code } });
      const data = {
        type: q.type,
        skill: q.skill ?? l.skill,
        level: q.level ?? l.level,
        targetBandRange: q.targetBandRange ?? l.targetBandRange,
        difficulty: q.difficulty,
        prompt: q.prompt,
        options: q.options ?? undefined,
        answerKey: q.answerKey,
        acceptedAnswers: q.acceptedAnswers ?? undefined,
        explanation: q.explanation,
        evidence: q.evidence,
        wordLimit: q.wordLimit,
        estimatedSeconds: q.estimatedSeconds,
        sourceType: q.sourceType,
        lessonId,
      };
      const row = existing
        ? await prisma.question.update({
            where: { code: q.code },
            data: { ...data, contentVersion: { increment: 1 } },
          })
        : await prisma.question.create({ data: { ...data, code: q.code } });
      bump(questionCounts, !existing);

      await prisma.questionTopic.deleteMany({ where: { questionId: row.id } });
      for (const topicCode of q.topics) {
        await prisma.questionTopic.create({
          data: { questionId: row.id, topicId: topicIdByCode.get(topicCode)! },
        });
      }
    }
  }

  // ---- listening passages (+ their own questions) ----
  for (const p of result.listeningPassages) {
    const existing = await prisma.listeningPassage.findUnique({ where: { code: p.code } });
    const data = {
      title: p.title,
      section: p.section,
      level: p.level,
      accent: p.accent,
      difficulty: p.difficulty,
      audioUrl: `/audio/listening/${p.audioFile}`,
      durationSeconds: p.durationSeconds,
      script: p.script,
      sourceType: sourceType(p.code),
      sourceNotes: p.sourceNotes,
    };
    const row = existing
      ? await prisma.listeningPassage.update({
          where: { code: p.code },
          data: { ...data, contentVersion: { increment: 1 } },
        })
      : await prisma.listeningPassage.create({ data: { ...data, code: p.code } });
    bump(listeningPassageCounts, !existing);

    for (const q of p.questions) {
      const existingQ = await prisma.question.findUnique({ where: { code: q.code } });
      const qData = {
        type: q.type,
        skill: q.skill ?? ("LISTENING" as const),
        level: q.level ?? p.level,
        targetBandRange: q.targetBandRange,
        difficulty: q.difficulty,
        prompt: q.prompt,
        options: q.options ?? undefined,
        answerKey: q.answerKey,
        acceptedAnswers: q.acceptedAnswers ?? undefined,
        explanation: q.explanation,
        evidence: q.evidence,
        wordLimit: q.wordLimit,
        estimatedSeconds: q.estimatedSeconds,
        sourceType: q.sourceType,
        listeningPassageId: row.id,
      };
      const qRow = existingQ
        ? await prisma.question.update({
            where: { code: q.code },
            data: { ...qData, contentVersion: { increment: 1 } },
          })
        : await prisma.question.create({ data: { ...qData, code: q.code } });
      bump(questionCounts, !existingQ);

      await prisma.questionTopic.deleteMany({ where: { questionId: qRow.id } });
      for (const topicCode of q.topics) {
        await prisma.questionTopic.create({
          data: { questionId: qRow.id, topicId: topicIdByCode.get(topicCode)! },
        });
      }
    }
  }

  // ---- reading passages (+ their own questions) ----
  for (const p of result.readingPassages) {
    const existing = await prisma.readingPassage.findUnique({ where: { code: p.code } });
    const data = {
      title: p.title,
      examType: p.examType,
      level: p.level,
      topic: p.topic,
      paragraphs: p.paragraphs,
      sourceType: sourceType(p.code),
      wordCount: p.paragraphs.reduce((n, para) => n + para.text.split(/\s+/).length, 0),
      sourceNotes: p.sourceNotes,
    };
    const row = existing
      ? await prisma.readingPassage.update({
          where: { code: p.code },
          data: { ...data, contentVersion: { increment: 1 } },
        })
      : await prisma.readingPassage.create({ data: { ...data, code: p.code } });
    bump(readingPassageCounts, !existing);

    for (const q of p.questions) {
      const existingQ = await prisma.question.findUnique({ where: { code: q.code } });
      const qData = {
        type: q.type,
        skill: q.skill ?? ("READING" as const),
        level: q.level ?? p.level,
        targetBandRange: q.targetBandRange,
        difficulty: q.difficulty,
        prompt: q.prompt,
        options: q.options ?? undefined,
        answerKey: q.answerKey,
        acceptedAnswers: q.acceptedAnswers ?? undefined,
        explanation: q.explanation,
        evidence: q.evidence,
        wordLimit: q.wordLimit,
        estimatedSeconds: q.estimatedSeconds,
        sourceType: q.sourceType,
        readingPassageId: row.id,
      };
      const qRow = existingQ
        ? await prisma.question.update({
            where: { code: q.code },
            data: { ...qData, contentVersion: { increment: 1 } },
          })
        : await prisma.question.create({ data: { ...qData, code: q.code } });
      bump(questionCounts, !existingQ);

      await prisma.questionTopic.deleteMany({ where: { questionId: qRow.id } });
      for (const topicCode of q.topics) {
        await prisma.questionTopic.create({
          data: { questionId: qRow.id, topicId: topicIdByCode.get(topicCode)! },
        });
      }
    }
  }

  // ---- writing tasks ----
  for (const t of result.writingTasks) {
    const existing = await prisma.writingTask.findUnique({ where: { code: t.code } });
    const data = {
      title: t.title,
      taskType: t.taskType,
      level: t.level,
      prompt: t.prompt,
      visualData: t.visualData ?? undefined,
      minWords: t.minWords,
      suggestedMinutes: t.suggestedMinutes,
      sampleAnswer: t.sampleAnswer,
      checklistItems: t.checklistItems,
      sourceNotes: t.sourceNotes,
    };
    if (existing) {
      await prisma.writingTask.update({
        where: { code: t.code },
        data: { ...data, contentVersion: { increment: 1 } },
      });
      bump(writingTaskCounts, false);
    } else {
      await prisma.writingTask.create({ data: { ...data, code: t.code } });
      bump(writingTaskCounts, true);
    }
  }

  // ---- speaking prompts ----
  for (const p of result.speakingPrompts) {
    const existing = await prisma.speakingPrompt.findUnique({ where: { code: p.code } });
    const data = {
      title: p.title,
      part: p.part,
      level: p.level,
      topic: p.topic,
      promptText: p.promptText,
      cueCardPoints: p.cueCardPoints ?? undefined,
      followUpQuestions: p.followUpQuestions,
      prepSeconds: p.prepSeconds,
      responseSeconds: p.responseSeconds,
      modelAnswer: p.modelAnswer,
      checklistItems: p.checklistItems,
      sourceNotes: p.sourceNotes,
    };
    if (existing) {
      await prisma.speakingPrompt.update({
        where: { code: p.code },
        data: { ...data, contentVersion: { increment: 1 } },
      });
      bump(speakingPromptCounts, false);
    } else {
      await prisma.speakingPrompt.create({ data: { ...data, code: p.code } });
      bump(speakingPromptCounts, true);
    }
  }

  // ---- mock tests (tryout) ----
  for (const t of result.mockTests) {
    const existingBlueprint = await prisma.testBlueprint.findUnique({
      where: { code: t.blueprint.code },
    });
    const blueprintData = {
      title: t.blueprint.title,
      examType: t.blueprint.examType,
      kind: t.blueprint.kind,
      skill: t.blueprint.skill,
      description: t.blueprint.description,
      totalSeconds: t.blueprint.totalSeconds,
    };
    const blueprint = existingBlueprint
      ? await prisma.testBlueprint.update({
          where: { code: t.blueprint.code },
          data: blueprintData,
        })
      : await prisma.testBlueprint.create({
          data: { ...blueprintData, code: t.blueprint.code },
        });
    bump(blueprintCounts, !existingBlueprint);

    const existingMockTest = await prisma.mockTest.findUnique({ where: { code: t.code } });
    const mockTest = existingMockTest
      ? await prisma.mockTest.update({
          where: { code: t.code },
          data: {
            title: t.title,
            blueprintId: blueprint.id,
            sourceType: sourceType(t.code),
            contentVersion: { increment: 1 },
          },
        })
      : await prisma.mockTest.create({
          data: {
            code: t.code,
            title: t.title,
            blueprintId: blueprint.id,
            sourceType: sourceType(t.code),
          },
        });
    bump(mockTestCounts, !existingMockTest);

    // Sections are fully replaced on every import — simpler and safer than
    // diffing, and nothing external references a MockTestSection by ID
    // (Attempt snapshots the resolved passage IDs onto AttemptAnswer rows,
    // not onto MockTestSection).
    await prisma.mockTestSection.deleteMany({ where: { mockTestId: mockTest.id } });
    for (const s of t.sections) {
      const listeningPassage = s.listeningPassageCode
        ? await prisma.listeningPassage.findUniqueOrThrow({
            where: { code: s.listeningPassageCode },
          })
        : null;
      const readingPassage = s.readingPassageCode
        ? await prisma.readingPassage.findUniqueOrThrow({ where: { code: s.readingPassageCode } })
        : null;
      await prisma.mockTestSection.create({
        data: {
          mockTestId: mockTest.id,
          order: s.order,
          listeningPassageId: listeningPassage?.id,
          readingPassageId: readingPassage?.id,
        },
      });
    }
  }

  // ---- paket tryout 4 skill ----
  for (const p of result.packs) {
    const existing = await prisma.testPackage.findUnique({ where: { code: p.pack.code } });
    const [listeningTest, readingTest] = await Promise.all(
      [p.listeningTestCode, p.readingTestCode].map((code) =>
        prisma.mockTest.findUniqueOrThrow({ where: { code } }),
      ),
    );
    const data = {
      order: p.pack.order,
      title: p.pack.title,
      description: p.pack.description,
      tier: p.pack.tier,
      targetBand: p.pack.targetBand,
      listeningTestId: listeningTest.id,
      readingTestId: readingTest.id,
      writing: p.pack.writing,
      speaking: p.pack.speaking,
    };
    await prisma.testPackage.upsert({
      where: { code: p.pack.code },
      update: data,
      create: { ...data, code: p.pack.code },
    });
    bump(packageCounts, !existing);
  }

  const summary = (label: string, c: Counts) =>
    `  ${label}: ${c.created} baru, ${c.updated} diperbarui`;
  console.log("[content:import] Selesai.");
  console.log(summary("Topics", topicCounts));
  console.log(summary("Course paths", coursePathCounts));
  console.log(summary("Modules", moduleCounts));
  console.log(summary("Lessons", lessonCounts));
  console.log(summary("Questions", questionCounts));
  console.log(summary("Listening passages", listeningPassageCounts));
  console.log(summary("Reading passages", readingPassageCounts));
  console.log(summary("Writing tasks", writingTaskCounts));
  console.log(summary("Speaking prompts", speakingPromptCounts));
  console.log(summary("Test blueprints", blueprintCounts));
  console.log(summary("Mock tests", mockTestCounts));
  console.log(summary("Paket tryout", packageCounts));

  if (!process.argv.includes("--publish-drafts")) {
    console.log(
      "\nSemua konten yang baru dibuat/diperbarui berstatus DRAFT. Gunakan CMS admin untuk meninjau dan menerbitkan.",
    );
    return;
  }

  // Opt-in shortcut for a local/self-study install (used by
  // Jalankan-Aplikasi.bat): publish ONLY rows that are still DRAFT and whose
  // code comes from this repo's content/ files. IN_REVIEW/APPROVED/ARCHIVED
  // rows and anything created in the admin CMS are left alone, so the
  // editorial workflow still governs everything else.
  const where = (codes: string[]) => ({ code: { in: codes }, reviewStatus: "DRAFT" as const });
  const data = { reviewStatus: "PUBLISHED" as const, reviewedAt: new Date() };
  const lessonCodes = result.lessons.map((l) => l.code);
  const questionCodes = [
    ...result.lessons.flatMap((l) => l.questions.map((q) => q.code)),
    ...result.listeningPassages.flatMap((p) => p.questions.map((q) => q.code)),
    ...result.readingPassages.flatMap((p) => p.questions.map((q) => q.code)),
  ];
  await prisma.testPackage.updateMany({
    where: where(result.packs.map((p) => p.pack.code)),
    data: { reviewStatus: "PUBLISHED" },
  });
  const published = {
    lessons: (await prisma.lesson.updateMany({ where: where(lessonCodes), data })).count,
    // Question has no reviewedAt column — status only.
    questions: (
      await prisma.question.updateMany({
        where: where(questionCodes),
        data: { reviewStatus: "PUBLISHED" },
      })
    ).count,
    listening: (
      await prisma.listeningPassage.updateMany({
        where: where(result.listeningPassages.map((x) => x.code)),
        data,
      })
    ).count,
    reading: (
      await prisma.readingPassage.updateMany({
        where: where(result.readingPassages.map((x) => x.code)),
        data,
      })
    ).count,
    writing: (
      await prisma.writingTask.updateMany({
        where: where(result.writingTasks.map((x) => x.code)),
        data,
      })
    ).count,
    speaking: (
      await prisma.speakingPrompt.updateMany({
        where: where(result.speakingPrompts.map((x) => x.code)),
        data,
      })
    ).count,
    mockTests: (
      await prisma.mockTest.updateMany({
        where: where(result.mockTests.map((x) => x.code)),
        data,
      })
    ).count,
  };
  console.log(
    `\n--publish-drafts: diterbitkan ${published.lessons} lesson, ${published.questions} soal, ${published.listening} listening, ${published.reading} reading, ${published.writing} writing, ${published.speaking} speaking, ${published.mockTests} mock test (hanya yang masih DRAFT).`,
  );
}

main()
  .catch((error) => {
    console.error("[content:import] Gagal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
