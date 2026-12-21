import type { Bilingual } from "./band-descriptors";
import { calculateOverallBand } from "./overall-band";

export type SkillKey = "listening" | "reading" | "writing" | "speaking";
export const SKILL_KEYS: SkillKey[] = ["listening", "reading", "writing", "speaking"];

const ADVICE: Record<SkillKey, Bilingual> = {
  listening: {
    id: "Dengarkan satu rekaman Lab tiap hari, lalu baca transkripnya dan catat kata yang terlewat.",
    en: "Do one Lab recording a day, then read the transcript and note the words you missed.",
  },
  reading: {
    id: "Latih satu bacaan dalam 20 menit, dan cari kalimat bukti untuk setiap jawaban.",
    en: "Practise one passage in 20 minutes and find the evidence sentence for every answer.",
  },
  writing: {
    id: "Tulis satu Task 2 per minggu, bandingkan dengan contoh Band 7–8, dan perbaiki satu kriteria saja.",
    en: "Write one Task 2 a week, compare it with a Band 7–8 sample and improve one criterion at a time.",
  },
  speaking: {
    id: "Rekam jawaban Part 2 dua menit setiap hari, dengarkan ulang, lalu rekam lagi topik yang sama.",
    en: "Record a two-minute Part 2 answer daily, listen back, then record the same topic again.",
  },
};

export type BandInterpretation = {
  overall: number;
  average: number;
  strongest: SkillKey[];
  weakest: SkillKey[];
  advice: Bilingual[];
};

/** Overall, skill terkuat/terlemah, dan saran belajar dari empat band. */
export function interpretBands(bands: Record<SkillKey, number>): BandInterpretation {
  const values = SKILL_KEYS.map((k) => bands[k]);
  const max = Math.max(...values);
  const min = Math.min(...values);
  const flat = max === min;
  const weakest = flat ? [] : SKILL_KEYS.filter((k) => bands[k] === min);
  return {
    overall: calculateOverallBand(values as [number, number, number, number]),
    average: values.reduce((a, b) => a + b, 0) / 4,
    strongest: flat ? [] : SKILL_KEYS.filter((k) => bands[k] === max),
    weakest,
    advice: flat
      ? [
          {
            id: "Keempat skill seimbang. Kerjakan satu paket tryout penuh tiap dua minggu dan latih kesalahan yang berulang.",
            en: "Your four skills are balanced. Take one full mock test every two weeks and work on repeated mistakes.",
          },
        ]
      : weakest.map((k) => ADVICE[k]),
  };
}
