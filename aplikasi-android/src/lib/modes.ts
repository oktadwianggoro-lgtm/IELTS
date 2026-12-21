import type { BankQuestion, Level } from "./types";

// Mode Latihan Harian; kunci dan batasnya sama dengan ../lib/practice/modes.ts di web.
export type PracticeMode = {
  key: string;
  label: string;
  note: string;
  size: number;
  seconds?: number;
  /** Soal yang boleh dipakai; tanpa nilai = semua. */
  filter?: (q: BankQuestion) => boolean;
  /** Acak murni, tanpa bobot 50/30/20. */
  random?: boolean;
  /** Ambil level sesuai target band. */
  challenge?: boolean;
};
export const PRACTICE_MODES: PracticeMode[] = [
  { key: "", label: "Campuran adaptif", note: "10 soal: 50% kelemahan, 30% materi terbaru, 20% ulasan.", size: 10 },
  { key: "cepat", label: "Kuis cepat", note: "5 soal, sekitar 3 menit.", size: 5 },
  { key: "waktu", label: "Lawan waktu", note: "10 soal dalam 8 menit.", size: 10, seconds: 480 },
  { key: "grammar", label: "Grammar", note: "Tata bahasa, dari yang paling perlu diulang.", size: 10, filter: (q) => q.skill === "GRAMMAR" },
  { key: "vocabulary", label: "Vocabulary", note: "Kosakata, kolokasi, dan bentuk kata.", size: 10, filter: (q) => q.skill === "VOCABULARY" },
  { key: "parafrase", label: "Parafrase", note: "Ubah kalimat tanpa mengubah makna.", size: 10, filter: (q) => q.type === "SENTENCE_TRANSFORMATION" },
  { key: "koreksi", label: "Koreksi kesalahan", note: "Temukan dan perbaiki kesalahan kalimat.", size: 10, filter: (q) => q.type === "ERROR_CORRECTION" },
  { key: "tantangan", label: "Tantangan band", note: "10 soal di tingkat target band Anda.", size: 10, random: true, challenge: true },
  { key: "acak", label: "Acak", note: "10 soal acak dari semua materi.", size: 10, random: true },
  { key: "pronunciation", label: "Pronunciation", note: "Bunyi, tekanan kata, dan intonasi.", size: 10, filter: (q) => q.skill === "PRONUNCIATION" },
  { key: "strategi", label: "Strategi tes", note: "Format tes, waktu, dan jebakan soal.", size: 10, filter: (q) => q.skill === "TEST_STRATEGY" },
];

export function levelForBand(band: number): Level {
  if (band <= 4) return "A2";
  if (band <= 5) return "B1";
  if (band <= 6.5) return "B2";
  return "C1_ENRICHMENT";
}
