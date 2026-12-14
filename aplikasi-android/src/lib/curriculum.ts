import { LEVEL_TO_PATH, MAIN_PATHS } from "./labels";
import type { State } from "./store";
import type { ContentIndex, LessonInfo, ModuleInfo } from "./types";

/** Modul sebuah jalur (urut), masing-masing dengan lesson-nya (urut). */
export function modulesOfPath(idx: ContentIndex, pathCode: string): { module: ModuleInfo; lessons: LessonInfo[] }[] {
  return idx.modules
    .filter((m) => m.pathCode === pathCode)
    .sort((a, b) => a.order - b.order || (a.code < b.code ? -1 : 1))
    .map((module) => ({
      module,
      lessons: idx.lessons.filter((l) => l.moduleCode === module.code).sort((a, b) => a.order - b.order || (a.code < b.code ? -1 : 1)),
    }));
}

export function lessonsOfPath(idx: ContentIndex, pathCode: string): LessonInfo[] {
  return modulesOfPath(idx, pathCode).flatMap((m) => m.lessons);
}

/** Jalur awal: hasil tes penempatan, atau Starter. */
export function startPath(s: State): string {
  return s.diagnostic ? LEVEL_TO_PATH[s.diagnostic.level] : "PATH-STARTER";
}

/** Lesson berikutnya: lanjutkan yang terakhir dibuka bila belum selesai,
 * selain itu lesson pertama yang belum selesai mulai dari jalur awal. */
export function nextLesson(idx: ContentIndex, s: State): LessonInfo | null {
  if (s.lastLesson && !s.lessons[s.lastLesson]?.done) {
    const l = idx.lessons.find((x) => x.code === s.lastLesson);
    if (l) return l;
  }
  const start = MAIN_PATHS.indexOf(startPath(s) as (typeof MAIN_PATHS)[number]);
  for (const p of MAIN_PATHS.slice(Math.max(0, start))) {
    const l = lessonsOfPath(idx, p).find((x) => !s.lessons[x.code]?.done);
    if (l) return l;
  }
  return idx.lessons.find((x) => !s.lessons[x.code]?.done) ?? null;
}

export function pathProgress(idx: ContentIndex, s: State, pathCode: string) {
  const ls = lessonsOfPath(idx, pathCode);
  const done = ls.filter((l) => s.lessons[l.code]?.done).length;
  return { done, total: ls.length };
}
