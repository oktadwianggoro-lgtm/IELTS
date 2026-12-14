import type { Level, Skill } from "./types";

export const LEVEL_LABEL: Record<Level, string> = {
  STARTER: "Starter",
  A1: "A1",
  A2: "A2",
  B1: "B1",
  B2: "B2",
  C1_ENRICHMENT: "C1",
};
/** Jalur utama + CEFR + perkiraan band — sama dengan ../lib/learning-path/data.ts. */
export const MAIN_PATHS = [
  "PATH-STARTER",
  "PATH-A1",
  "PATH-A2",
  "PATH-B1",
  "PATH-B2",
  "PATH-C1",
  "PATH-ENRICHMENT",
] as const;
export const PATH_LEVEL_INFO: Record<string, { cefr: string; band: string }> = {
  "PATH-STARTER": { cefr: "Pre-A1", band: "< 3.0" },
  "PATH-A1": { cefr: "A1", band: "≈ 2.5–3.0" },
  "PATH-A2": { cefr: "A2", band: "≈ 3.0–3.5" },
  "PATH-B1": { cefr: "B1", band: "4.0–5.0" },
  "PATH-B2": { cefr: "B2", band: "5.5–6.5" },
  "PATH-C1": { cefr: "C1", band: "7.0–8.0" },
  "PATH-ENRICHMENT": { cefr: "C1–C2", band: "7.5–9.0" },
};
export const LEVEL_TO_PATH: Record<Level, string> = {
  STARTER: "PATH-STARTER",
  A1: "PATH-A1",
  A2: "PATH-A2",
  B1: "PATH-B1",
  B2: "PATH-B2",
  C1_ENRICHMENT: "PATH-C1",
};
/** Jalur yang harus selesai agar siap untuk target band. */
export function pathForTargetBand(band: number): string {
  if (band <= 5) return "PATH-B1";
  if (band <= 6.5) return "PATH-B2";
  if (band <= 8) return "PATH-C1";
  return "PATH-ENRICHMENT";
}
export const SKILL_LABEL: Record<Skill, string> = {
  LISTENING: "Listening",
  READING: "Reading",
  WRITING: "Writing",
  SPEAKING: "Speaking",
  GRAMMAR: "Grammar",
  VOCABULARY: "Vocabulary",
  PRONUNCIATION: "Pronunciation",
  TEST_STRATEGY: "Strategi Tes",
};
export const SKILL_COLOR: Record<Skill, string> = {
  LISTENING: "#2563EB",
  READING: "#0D9488",
  WRITING: "#9333EA",
  SPEAKING: "#E11D48",
  GRAMMAR: "#D97706",
  VOCABULARY: "#059669",
  PRONUNCIATION: "#DB2777",
  TEST_STRATEGY: "#475569",
};
export const QTYPE_LABEL: Record<string, string> = {
  MULTIPLE_CHOICE: "Pilihan ganda",
  GAP_FILL: "Isian",
  MATCHING: "Mencocokkan",
  ORDERING: "Urutan",
  SHORT_ANSWER: "Jawaban singkat",
  TRUE_FALSE_NOT_GIVEN: "True / False / Not Given",
  YES_NO_NOT_GIVEN: "Yes / No / Not Given",
  SENTENCE_TRANSFORMATION: "Transformasi kalimat",
  ERROR_CORRECTION: "Perbaiki kesalahan",
  SUMMARY_COMPLETION: "Lengkapi ringkasan",
};
export const SECTION_LABEL: Record<string, string> = {
  SECTION_1: "Part 1",
  SECTION_2: "Part 2",
  SECTION_3: "Part 3",
  SECTION_4: "Part 4",
};
export const WRITING_TYPE_LABEL: Record<string, string> = {
  TASK1_ACADEMIC: "Task 1 Academic",
  TASK1_GENERAL_TRAINING: "Task 1 General",
  TASK2: "Task 2 Essay",
};
export const SPEAKING_PART_LABEL: Record<string, string> = {
  PART1: "Part 1",
  PART2: "Part 2",
  PART3: "Part 3",
};
export const EXAM_LABEL: Record<string, string> = {
  ACADEMIC: "Academic",
  GENERAL_TRAINING: "General Training",
};

export function relativeDay(ms: number): string {
  const d = new Date(ms);
  const today = new Date();
  const diff = Math.round(
    (new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() -
      new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) /
      86_400_000,
  );
  if (diff === 0) return "Hari ini";
  if (diff === 1) return "Kemarin";
  if (diff < 7) return `${diff} hari lalu`;
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}
