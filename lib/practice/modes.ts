import type { Prisma } from "@prisma/client";
import type { PracticeSetWeights } from "./generate-set";

export type PracticeMode = {
  key: string;
  label: { id: string; en: string };
  note: { id: string; en: string };
  size: number;
  /** Batas waktu sesi; tanpa nilai berarti santai. */
  seconds?: number;
  where?: Prisma.QuestionWhereInput;
  /** Bobot selain 50/30/20 bawaan. Semua nol = acak murni. */
  weights?: PracticeSetWeights;
};

const RANDOM: PracticeSetWeights = { weak: 0, recent: 0, review: 0 };

/** `?fokus=` pada /latihan-harian. Tanpa parameter: campuran adaptif. */
export const PRACTICE_MODES: PracticeMode[] = [
  {
    key: "",
    label: { id: "Campuran adaptif", en: "Adaptive mix" },
    note: {
      id: "15 soal: setengah dari area lemah Anda, sisanya materi terbaru dan ulasan yang jatuh tempo.",
      en: "15 questions: half from your weak areas, the rest from recent material and due reviews.",
    },
    size: 15,
  },
  {
    key: "cepat",
    label: { id: "Kuis cepat", en: "Quick quiz" },
    note: { id: "5 soal, sekitar 3 menit.", en: "5 questions, about 3 minutes." },
    size: 5,
  },
  {
    key: "waktu",
    label: { id: "Lawan waktu", en: "Timed" },
    note: {
      id: "10 soal dalam 8 menit untuk melatih kecepatan.",
      en: "10 questions in 8 minutes to build speed.",
    },
    size: 10,
    seconds: 480,
  },
  {
    key: "grammar",
    label: { id: "Grammar", en: "Grammar" },
    note: { id: "Tata bahasa, dari yang paling perlu diulang.", en: "Grammar, starting with what needs review." },
    size: 15,
    where: { skill: "GRAMMAR" },
  },
  {
    key: "vocabulary",
    label: { id: "Vocabulary", en: "Vocabulary" },
    note: { id: "Kosakata, kolokasi, dan bentuk kata.", en: "Words, collocations and word forms." },
    size: 15,
    where: { skill: "VOCABULARY" },
  },
  {
    key: "parafrase",
    label: { id: "Parafrase", en: "Paraphrasing" },
    note: {
      id: "Ubah kalimat tanpa mengubah makna. Berguna di Reading dan Writing.",
      en: "Rewrite sentences without changing the meaning. Useful for Reading and Writing.",
    },
    size: 10,
    where: { type: "SENTENCE_TRANSFORMATION" },
  },
  {
    key: "koreksi",
    label: { id: "Koreksi kesalahan", en: "Error correction" },
    note: { id: "Temukan dan perbaiki kesalahan kalimat.", en: "Find and fix the mistake in each sentence." },
    size: 10,
    where: { type: "ERROR_CORRECTION" },
  },
  {
    key: "tantangan",
    label: { id: "Tantangan band", en: "Band challenge" },
    note: {
      id: "10 soal di tingkat target band Anda.",
      en: "10 questions at the level of your target band.",
    },
    size: 10,
    weights: RANDOM,
  },
  {
    key: "acak",
    label: { id: "Acak", en: "Random" },
    note: { id: "10 soal acak dari semua materi.", en: "10 random questions from everything." },
    size: 10,
    weights: RANDOM,
  },
  {
    key: "pronunciation",
    label: { id: "Pronunciation", en: "Pronunciation" },
    note: { id: "Bunyi, tekanan kata, dan intonasi.", en: "Sounds, word stress and intonation." },
    size: 15,
    where: { skill: "PRONUNCIATION" },
  },
  {
    key: "strategi",
    label: { id: "Strategi tes", en: "Test strategy" },
    note: { id: "Format tes, waktu, dan jebakan soal.", en: "Test format, timing and common traps." },
    size: 15,
    where: { skill: "TEST_STRATEGY" },
  },
];

/** Level pelajaran untuk sebuah target band (pasangan sama dengan Jalur Belajar). */
export function levelsForBand(band: number | null | undefined): ("A2" | "B1" | "B2" | "C1_ENRICHMENT")[] {
  if (!band) return ["B1"];
  if (band <= 4) return ["A2"];
  if (band <= 5) return ["B1"];
  if (band <= 6.5) return ["B2"];
  return ["C1_ENRICHMENT"];
}
