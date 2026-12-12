import type {
  ContentStatus,
  ErrorReason,
  ListeningSection,
  PedagogicalLevel,
  ReadingExamType,
  SkillArea,
  SpeakingPart,
  WritingTaskType,
} from "@prisma/client";
import type { Locale } from "@/lib/i18n/dictionary";

/**
 * Enum labels. The `*_LABEL` exports are the Indonesian (default) labels and
 * stay for existing callers; for locale-aware UI use `getLabels(locale)` or
 * `label(map, key, locale)`.
 */

export const PEDAGOGICAL_LEVEL_LABEL: Record<PedagogicalLevel, string> = {
  STARTER: "Starter / Pre-A1",
  A1: "A1",
  A2: "A2",
  B1: "B1",
  B2: "B2",
  C1_ENRICHMENT: "C1 Enrichment",
};

export const SKILL_AREA_LABEL: Record<SkillArea, string> = {
  LISTENING: "Listening",
  READING: "Reading",
  WRITING: "Writing",
  SPEAKING: "Speaking",
  GRAMMAR: "Grammar",
  VOCABULARY: "Vocabulary",
  PRONUNCIATION: "Pronunciation",
  TEST_STRATEGY: "Test Strategy",
};

/** Official IELTS term is "Part" (Listening Parts 1–4), not "Section". */
export const LISTENING_SECTION_LABEL: Record<ListeningSection, string> = {
  SECTION_1: "Part 1 — Percakapan sehari-hari",
  SECTION_2: "Part 2 — Monolog sehari-hari",
  SECTION_3: "Part 3 — Diskusi akademik",
  SECTION_4: "Part 4 — Monolog akademik",
};

export const READING_EXAM_TYPE_LABEL: Record<ReadingExamType, string> = {
  ACADEMIC: "Academic",
  GENERAL_TRAINING: "General Training",
};

export const WRITING_TASK_TYPE_LABEL: Record<WritingTaskType, string> = {
  TASK1_ACADEMIC: "Task 1 — Academic",
  TASK1_GENERAL_TRAINING: "Task 1 — General Training",
  TASK2: "Task 2 — Essay",
};

export const SPEAKING_PART_LABEL: Record<SpeakingPart, string> = {
  PART1: "Part 1 — Introduction & Interview",
  PART2: "Part 2 — Cue Card",
  PART3: "Part 3 — Discussion",
};

export const ERROR_REASON_LABEL: Record<ErrorReason, string> = {
  VOCAB_UNKNOWN: "Tidak tahu kosakata",
  MISUNDERSTOOD_INSTRUCTION: "Salah memahami instruksi",
  MISSED_DETAIL: "Kehilangan detail",
  GRAMMAR: "Salah grammar",
  WRONG_STRATEGY: "Salah strategi",
  RUSHED: "Terburu-buru",
  TYPO: "Salah ketik",
};

// ---------------- English ----------------

const PEDAGOGICAL_LEVEL_LABEL_EN: Record<PedagogicalLevel, string> = {
  ...PEDAGOGICAL_LEVEL_LABEL,
};

const LISTENING_SECTION_LABEL_EN: Record<ListeningSection, string> = {
  SECTION_1: "Part 1 — Everyday conversation",
  SECTION_2: "Part 2 — Everyday monologue",
  SECTION_3: "Part 3 — Academic discussion",
  SECTION_4: "Part 4 — Academic lecture",
};

const ERROR_REASON_LABEL_EN: Record<ErrorReason, string> = {
  VOCAB_UNKNOWN: "Didn't know the vocabulary",
  MISUNDERSTOOD_INSTRUCTION: "Misread the instructions",
  MISSED_DETAIL: "Missed a detail",
  GRAMMAR: "Grammar mistake",
  WRONG_STRATEGY: "Wrong strategy",
  RUSHED: "Rushed",
  TYPO: "Typo",
};

export type Labels = {
  level: Record<PedagogicalLevel, string>;
  skill: Record<SkillArea, string>;
  listeningSection: Record<ListeningSection, string>;
  readingExamType: Record<ReadingExamType, string>;
  writingTaskType: Record<WritingTaskType, string>;
  speakingPart: Record<SpeakingPart, string>;
  errorReason: Record<ErrorReason, string>;
};

const LABELS: Record<Locale, Labels> = {
  id: {
    level: PEDAGOGICAL_LEVEL_LABEL,
    skill: SKILL_AREA_LABEL,
    listeningSection: LISTENING_SECTION_LABEL,
    readingExamType: READING_EXAM_TYPE_LABEL,
    writingTaskType: WRITING_TASK_TYPE_LABEL,
    speakingPart: SPEAKING_PART_LABEL,
    errorReason: ERROR_REASON_LABEL,
  },
  en: {
    level: PEDAGOGICAL_LEVEL_LABEL_EN,
    skill: SKILL_AREA_LABEL,
    listeningSection: LISTENING_SECTION_LABEL_EN,
    readingExamType: READING_EXAM_TYPE_LABEL,
    writingTaskType: WRITING_TASK_TYPE_LABEL,
    speakingPart: SPEAKING_PART_LABEL,
    errorReason: ERROR_REASON_LABEL_EN,
  },
};

/** All enum labels for one UI language: `getLabels(locale).errorReason.TYPO`. */
export function getLabels(locale: Locale): Labels {
  return LABELS[locale];
}

/**
 * Locale-aware lookup from one of the Indonesian `*_LABEL` maps above:
 * `label(ERROR_REASON_LABEL, "TYPO", locale)`. Falls back to the given map.
 */
export function label<K extends string>(
  map: Record<K, string>,
  key: K,
  locale: Locale,
): string {
  if (locale === "id") return map[key];
  const en = LABELS.en;
  const pairs: [Record<string, string>, Record<string, string>][] = [
    [ERROR_REASON_LABEL, en.errorReason],
    [LISTENING_SECTION_LABEL, en.listeningSection],
    [PEDAGOGICAL_LEVEL_LABEL, en.level],
  ];
  const match = pairs.find(([idMap]) => idMap === (map as Record<string, string>));
  return match ? (match[1][key] ?? map[key]) : map[key];
}

const CONTENT_STATUS_LABEL: Record<Locale, Record<ContentStatus, string>> = {
  id: {
    DRAFT: "Draft",
    IN_REVIEW: "Dalam Review",
    APPROVED: "Disetujui",
    PUBLISHED: "Diterbitkan",
    ARCHIVED: "Diarsipkan",
  },
  en: {
    DRAFT: "Draft",
    IN_REVIEW: "In Review",
    APPROVED: "Approved",
    PUBLISHED: "Published",
    ARCHIVED: "Archived",
  },
};

/** Review-workflow status label (admin CMS, test builder). */
export function contentStatusLabel(status: string, locale: Locale): string {
  return CONTENT_STATUS_LABEL[locale][status as ContentStatus] ?? status;
}
