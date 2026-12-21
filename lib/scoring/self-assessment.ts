/**
 * Penilaian diri Writing/Speaking: pengguna memilih band 0–9 untuk empat
 * kriteria, lalu rata-ratanya dibulatkan ke 0,5 terdekat. Ini perkiraan untuk
 * belajar, bukan skor otomatis dan bukan skor resmi. Lihat docs/SCORING.md.
 */
export type CriterionKey = "task" | "coherence" | "lexical" | "grammar" | "fluency" | "pronunciation";
export const WRITING_CRITERIA: CriterionKey[] = ["task", "coherence", "lexical", "grammar"];
export const SPEAKING_CRITERIA: CriterionKey[] = ["fluency", "lexical", "grammar", "pronunciation"];

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
export const roundHalf = (x: number) => Math.round(x * 2 + 1e-9) / 2;

function pick(scores: Partial<Record<CriterionKey, number>>, keys: CriterionKey[]): number[] | null {
  const xs = keys.map((k) => scores[k]);
  return xs.every((x): x is number => typeof x === "number" && x >= 0 && x <= 9) ? xs : null;
}

export function speakingSelfBand(scores: Partial<Record<CriterionKey, number>>): number | null {
  const xs = pick(scores, SPEAKING_CRITERIA);
  return xs && roundHalf(mean(xs));
}

/** Task 2 berbobot dua kali Task 1. */
export function writingSelfBand(
  task1: Partial<Record<CriterionKey, number>>,
  task2: Partial<Record<CriterionKey, number>>,
): number | null {
  const a = pick(task1, WRITING_CRITERIA);
  const b = pick(task2, WRITING_CRITERIA);
  return a && b && roundHalf((mean(a) + 2 * mean(b)) / 3);
}

export const CRITERION_LABEL: Record<CriterionKey, { name: string; id: string; en: string }> = {
  task: {
    name: "Task Achievement / Response",
    id: "Apakah semua bagian soal terjawab, relevan, dan didukung detail?",
    en: "Is every part of the task answered, relevant and supported?",
  },
  coherence: {
    name: "Coherence & Cohesion",
    id: "Apakah gagasan runtut, paragraf jelas, dan penghubung wajar?",
    en: "Are ideas ordered, paragraphs clear and links natural?",
  },
  lexical: {
    name: "Lexical Resource",
    id: "Apakah kosakata bervariasi, tepat, dan ejaannya benar?",
    en: "Is vocabulary varied, precise and correctly formed?",
  },
  grammar: {
    name: "Grammatical Range & Accuracy",
    id: "Apakah struktur kalimat bervariasi dan sebagian besar bebas salah?",
    en: "Are structures varied and mostly error-free?",
  },
  fluency: {
    name: "Fluency & Coherence",
    id: "Apakah bicara mengalir, tidak banyak jeda, dan mudah diikuti?",
    en: "Do you keep going without long pauses, and is it easy to follow?",
  },
  pronunciation: {
    name: "Pronunciation",
    id: "Apakah mudah dipahami, dengan tekanan dan intonasi yang wajar?",
    en: "Are you easy to understand, with natural stress and intonation?",
  },
};
