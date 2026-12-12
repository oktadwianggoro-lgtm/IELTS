import "server-only";
import type { PedagogicalLevel, SkillArea } from "@prisma/client";
import { prisma } from "@/lib/db";

/** The seven graded steps, in study order (same list as /materi). */
export const MAIN_PATH_CODES = [
  "PATH-STARTER",
  "PATH-A1",
  "PATH-A2",
  "PATH-B1",
  "PATH-B2",
  "PATH-C1",
  "PATH-ENRICHMENT",
] as const;

/**
 * Approximate CEFR ↔ IELTS alignment, per the CEFR mapping IELTS publishes
 * (B1 ≈ 4.0–5.0, B2 ≈ 5.5–6.5, C1 ≈ 7.0–8.0, C2 ≈ 8.5–9.0). IELTS does not
 * report below B1 precisely, so the lower steps are shown as rough ranges.
 */
export const PATH_LEVEL_INFO: Record<
  (typeof MAIN_PATH_CODES)[number],
  { cefr: string; band: string }
> = {
  "PATH-STARTER": { cefr: "Pre-A1", band: "< 3.0" },
  "PATH-A1": { cefr: "A1", band: "≈ 2.5–3.0" },
  "PATH-A2": { cefr: "A2", band: "≈ 3.0–3.5" },
  "PATH-B1": { cefr: "B1", band: "4.0–5.0" },
  "PATH-B2": { cefr: "B2", band: "5.5–6.5" },
  "PATH-C1": { cefr: "C1", band: "7.0–8.0" },
  "PATH-ENRICHMENT": { cefr: "C1–C2", band: "7.5–9.0" },
};

const LEVEL_TO_PATH: Record<PedagogicalLevel, (typeof MAIN_PATH_CODES)[number]> = {
  STARTER: "PATH-STARTER",
  A1: "PATH-A1",
  A2: "PATH-A2",
  B1: "PATH-B1",
  B2: "PATH-B2",
  C1_ENRICHMENT: "PATH-C1",
};

/** The step a learner must finish to be ready for their target band. */
export function pathForTargetBand(band: number): (typeof MAIN_PATH_CODES)[number] {
  if (band <= 5) return "PATH-B1";
  if (band <= 6.5) return "PATH-B2";
  if (band <= 8) return "PATH-C1";
  return "PATH-ENRICHMENT";
}

export function pathForLevel(level: PedagogicalLevel) {
  return LEVEL_TO_PATH[level];
}

export type LessonWithStatus = {
  id: string;
  code: string;
  title: string;
  level: PedagogicalLevel;
  skill: SkillArea;
  estimatedMinutes: number;
  href: string;
  completed: boolean;
  inProgress: boolean;
};

export type ModuleProgress = {
  code: string;
  title: string;
  description: string | null;
  skill: SkillArea;
  level: PedagogicalLevel;
  href: string;
  lessons: LessonWithStatus[];
  completed: number;
  total: number;
};

export type PathProgress = {
  code: string;
  title: string;
  description: string | null;
  href: string;
  modules: ModuleProgress[];
  completed: number;
  total: number;
  minutes: number;
  nextLesson: LessonWithStatus | null;
};

/** Every course path with published lessons and this user's progress. */
export async function getPathsWithProgress(userId: string): Promise<PathProgress[]> {
  const [paths, progress] = await Promise.all([
    prisma.coursePath.findMany({
      orderBy: { order: "asc" },
      include: {
        modules: {
          orderBy: { order: "asc" },
          include: {
            lessons: {
              where: { reviewStatus: "PUBLISHED" },
              orderBy: { order: "asc" },
              select: {
                id: true,
                code: true,
                title: true,
                level: true,
                skill: true,
                estimatedMinutes: true,
              },
            },
          },
        },
      },
    }),
    prisma.lessonProgress.findMany({
      where: { userId },
      select: { lessonId: true, status: true },
    }),
  ]);

  const statusById = new Map(progress.map((p) => [p.lessonId, p.status]));

  return paths.map((path) => {
    const modules: ModuleProgress[] = path.modules.map((m) => {
      const lessons = m.lessons.map((l) => {
        const status = statusById.get(l.id);
        return {
          ...l,
          href: `/materi/${path.code}/${m.code}/${l.code}`,
          completed: status === "COMPLETED",
          inProgress: status === "IN_PROGRESS",
        };
      });
      return {
        code: m.code,
        title: m.title,
        description: m.description,
        skill: m.skill,
        level: m.level,
        href: `/materi/${path.code}/${m.code}`,
        lessons,
        completed: lessons.filter((l) => l.completed).length,
        total: lessons.length,
      };
    });
    const all = modules.flatMap((m) => m.lessons);
    return {
      code: path.code,
      title: path.title,
      description: path.description,
      href: `/materi/${path.code}`,
      modules,
      completed: all.filter((l) => l.completed).length,
      total: all.length,
      minutes: all.reduce((s, l) => s + l.estimatedMinutes, 0),
      nextLesson: all.find((l) => l.inProgress) ?? all.find((l) => !l.completed) ?? null,
    };
  });
}

export function percent(done: number, total: number) {
  return total === 0 ? 0 : Math.round((done / total) * 100);
}
