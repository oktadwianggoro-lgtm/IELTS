import { z } from "zod";
import { makeTr, type Tr } from "@/lib/i18n/tr";
import type { Locale } from "@/lib/i18n/dictionary";

export const learningGoalValues = [
  "STUDY_SCHOLARSHIP",
  "WORK",
  "MIGRATION",
  "PERSONAL_DEVELOPMENT",
] as const;

export const testTypeValues = ["ACADEMIC", "GENERAL_TRAINING", "UNDECIDED"] as const;

export const skillNameValues = ["LISTENING", "READING", "WRITING", "SPEAKING"] as const;

export const dailyStudyMinutesValues = [
  "TEN",
  "TWENTY",
  "THIRTY",
  "FORTY_FIVE",
  "SIXTY_PLUS",
] as const;

export const interfaceLanguageValues = ["ID", "EN"] as const;

function makeBandScore(tr: Tr) {
  return z
    .number()
    .min(1, tr("Band minimal 1.0", "Band must be at least 1.0"))
    .max(9, tr("Band maksimal 9.0", "Band must be at most 9.0"))
    .multipleOf(0.5, tr("Band harus kelipatan 0.5", "Band must be in steps of 0.5"));
}

/** Messages follow the UI language; `onboardingSchema` is the Indonesian instance. */
export function makeOnboardingSchema(tr: Tr) {
  const bandScore = makeBandScore(tr);
  return z.object({
    goal: z.enum(learningGoalValues),
    testType: z.enum(testTypeValues),
    targetOverallBand: bandScore.optional(),
    targetListeningBand: bandScore.optional(),
    targetReadingBand: bandScore.optional(),
    targetWritingBand: bandScore.optional(),
    targetSpeakingBand: bandScore.optional(),
    testDate: z
      .string()
      .optional()
      .refine(
        (v) => !v || !Number.isNaN(Date.parse(v)),
        tr("Tanggal tidak valid", "Invalid date"),
      ),
    hardestSkill: z.enum(skillNameValues).optional(),
    dailyStudyMinutes: z.enum(dailyStudyMinutesValues),
    timezone: z.string().min(1).max(100),
    interfaceLanguage: z.enum(interfaceLanguageValues),
    reminderEnabled: z.boolean(),
    reminderTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, tr("Format waktu HH:mm", "Time format must be HH:mm"))
      .optional(),
  });
}

export const onboardingSchema = makeOnboardingSchema(makeTr("id"));
export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const DAILY_STUDY_MINUTES_LABEL: Record<(typeof dailyStudyMinutesValues)[number], string> = {
  TEN: "10 menit",
  TWENTY: "20 menit",
  THIRTY: "30 menit",
  FORTY_FIVE: "45 menit",
  SIXTY_PLUS: "60+ menit",
};

export const LEARNING_GOAL_LABEL: Record<(typeof learningGoalValues)[number], string> = {
  STUDY_SCHOLARSHIP: "Studi / Beasiswa",
  WORK: "Pekerjaan / Profesi",
  MIGRATION: "Migrasi",
  PERSONAL_DEVELOPMENT: "Pengembangan Diri",
};

export const TEST_TYPE_LABEL: Record<(typeof testTypeValues)[number], string> = {
  ACADEMIC: "Academic",
  GENERAL_TRAINING: "General Training",
  UNDECIDED: "Belum tahu",
};

export const SKILL_LABEL: Record<(typeof skillNameValues)[number], string> = {
  LISTENING: "Listening",
  READING: "Reading",
  WRITING: "Writing",
  SPEAKING: "Speaking",
};

export const DAILY_STUDY_MINUTES_LABEL_EN: typeof DAILY_STUDY_MINUTES_LABEL = {
  TEN: "10 minutes",
  TWENTY: "20 minutes",
  THIRTY: "30 minutes",
  FORTY_FIVE: "45 minutes",
  SIXTY_PLUS: "60+ minutes",
};

export const LEARNING_GOAL_LABEL_EN: typeof LEARNING_GOAL_LABEL = {
  STUDY_SCHOLARSHIP: "Study / Scholarship",
  WORK: "Work / Profession",
  MIGRATION: "Migration",
  PERSONAL_DEVELOPMENT: "Personal development",
};

export const TEST_TYPE_LABEL_EN: typeof TEST_TYPE_LABEL = {
  ACADEMIC: "Academic",
  GENERAL_TRAINING: "General Training",
  UNDECIDED: "Not sure yet",
};

/** Option labels in the UI language (skill names are English in both). */
export function onboardingLabels(locale: Locale) {
  const en = locale === "en";
  return {
    dailyStudyMinutes: en ? DAILY_STUDY_MINUTES_LABEL_EN : DAILY_STUDY_MINUTES_LABEL,
    learningGoal: en ? LEARNING_GOAL_LABEL_EN : LEARNING_GOAL_LABEL,
    testType: en ? TEST_TYPE_LABEL_EN : TEST_TYPE_LABEL,
    skill: SKILL_LABEL,
  };
}
