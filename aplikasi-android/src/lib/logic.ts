// Logika murni yang disalin dari aplikasi web, agar hasilnya identik:
//   ../lib/srs/sm2.ts, ../lib/gamification/{streak,xp}.ts,
//   ../lib/scoring/overall-band.ts, ../lib/diagnostic/estimate.ts,
//   ../lib/practice/generate-set.ts, ../lib/content/word-count.ts
import type { BandRow, Level, Skill } from "./types";

// ---------------- SM-2 (Buku Kesalahan) ----------------
export type SM2Quality = 0 | 1 | 2 | 3 | 4 | 5;
export type SM2State = { intervalDays: number; easeFactor: number; repetitions: number };
export const SM2_INITIAL: SM2State = { intervalDays: 1, easeFactor: 2.5, repetitions: 0 };

export function sm2Review(state: SM2State, quality: SM2Quality, now: Date) {
  const easeFactor = Math.max(
    1.3,
    state.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)),
  );
  let repetitions: number;
  let intervalDays: number;
  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions = state.repetitions + 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.round(state.intervalDays * easeFactor);
  }
  const next = new Date(now);
  next.setDate(next.getDate() + intervalDays);
  return { state: { intervalDays, easeFactor, repetitions }, nextReviewAt: next };
}

// ---------------- Tanggal (zona waktu HP, bukan UTC) ----------------
export function dayKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}
function addDays(key: string, delta: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + delta));
}

/** Streak dari daftar hari aktif ("YYYY-MM-DD", waktu lokal HP). Masih
 * "hidup" bila hari aktif terakhir adalah hari ini atau kemarin. */
export function computeStreak(days: Iterable<string>, today = dayKey()) {
  const set = new Set(days);
  if (set.size === 0) return { current: 0, longest: 0 };
  const sorted = [...set].sort();
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    run = addDays(sorted[i - 1], 1) === sorted[i] ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  let anchor: string | null = null;
  if (set.has(today)) anchor = today;
  else if (set.has(addDays(today, -1))) anchor = addDays(today, -1);
  let current = 0;
  if (anchor) {
    current = 1;
    let c = anchor;
    for (;;) {
      c = addDays(c, -1);
      if (!set.has(c)) break;
      current++;
    }
  }
  return { current, longest: Math.max(longest, current) };
}

// ---------------- XP & level ----------------
export type XpCounts = { lessons: number; correct: number; labs: number; tryouts: number };
export const XP_PER_LEVEL = 100;
export function computeXp(c: XpCounts): number {
  return c.lessons * 10 + c.correct * 2 + c.labs * 15 + c.tryouts * 20;
}
export const levelOf = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1;

// ---------------- Band ----------------
/** Band hanya valid untuk tes penuh 40 soal (tabel IDP). */
export const FULL_TEST_QUESTIONS = 40;
export function rawToBand(raw: number, rows: BandRow[]): number | null {
  return rows.find((r) => raw >= r.min && raw <= r.max)?.band ?? null;
}
export function overallBand(bands: readonly [number, number, number, number]): number {
  const sum = bands.reduce((s, b) => s + Math.round(b * 2), 0);
  return Math.round(sum / 4) / 2;
}

// ---------------- Diagnostic ----------------
export const LEVEL_ORDER: Level[] = ["STARTER", "A1", "A2", "B1", "B2", "C1_ENRICHMENT"];
export type AnsweredQuestion = { level: Level; skill: Skill; correct: boolean };
export type SkillEstimate = { skill: Skill; correct: number; total: number; percent: number };
export type DiagnosticEstimate = {
  level: Level;
  confidence: number;
  skills: SkillEstimate[];
  levelsSampled: Level[];
};

export function estimateDiagnostic(answers: AnsweredQuestion[]): DiagnosticEstimate {
  if (answers.length === 0) return { level: "STARTER", confidence: 0, skills: [], levelsSampled: [] };
  const byLevel = new Map<Level, { c: number; t: number }>();
  const bySkill = new Map<Skill, { c: number; t: number }>();
  for (const a of answers) {
    const l = byLevel.get(a.level) ?? { c: 0, t: 0 };
    l.t++;
    if (a.correct) l.c++;
    byLevel.set(a.level, l);
    const s = bySkill.get(a.skill) ?? { c: 0, t: 0 };
    s.t++;
    if (a.correct) s.c++;
    bySkill.set(a.skill, s);
  }
  const levelsSampled = LEVEL_ORDER.filter((l) => byLevel.has(l));
  let level: Level = levelsSampled[0] ?? "STARTER";
  for (let i = levelsSampled.length - 1; i >= 0; i--) {
    const st = byLevel.get(levelsSampled[i])!;
    level = levelsSampled[i];
    if (st.c / st.t >= 0.7) break;
  }
  const sizeConfidence = Math.min(0.15 + answers.length * 0.012, 0.55);
  const spread = Math.min(0.4 + levelsSampled.length * 0.2, 1);
  const confidence = Math.round(sizeConfidence * spread * 100) / 100;
  const skills = [...bySkill.entries()].map(([skill, s]) => ({
    skill,
    correct: s.c,
    total: s.t,
    percent: Math.round((s.c / s.t) * 1000) / 10,
  }));
  return { level, confidence, skills, levelsSampled };
}

// ---------------- Set latihan adaptif (50% lemah, 30% terbaru, 20% review) ----------------
export type PracticeCandidate = { code: string; skill: Skill; lesson: string | null };
export function generatePracticeSet(input: {
  candidates: PracticeCandidate[];
  weakSkillsAscending: Skill[];
  recentLessons: Set<string>;
  dueReview: Set<string>;
  size: number;
}): PracticeCandidate[] {
  const { candidates, weakSkillsAscending, recentLessons, dueReview, size } = input;
  if (size <= 0 || candidates.length === 0) return [];
  const reviewPool = candidates.filter((c) => dueReview.has(c.code));
  const rank = new Map(weakSkillsAscending.map((s, i) => [s, i]));
  const weakPool = candidates
    .filter((c) => rank.has(c.skill))
    .sort((a, b) => rank.get(a.skill)! - rank.get(b.skill)!);
  const recentPool = candidates.filter((c) => c.lesson != null && recentLessons.has(c.lesson));
  const reviewTarget = Math.round(size * 0.2);
  const weakTarget = Math.round(size * 0.5);
  const recentTarget = Math.max(0, size - reviewTarget - weakTarget);
  const chosen: PracticeCandidate[] = [];
  const ids = new Set<string>();
  const take = (pool: PracticeCandidate[], target: number) => {
    let added = 0;
    for (const c of pool) {
      if (added >= target || chosen.length >= size) break;
      if (ids.has(c.code)) continue;
      chosen.push(c);
      ids.add(c.code);
      added++;
    }
  };
  take(reviewPool, reviewTarget);
  take(weakPool, weakTarget);
  take(recentPool, recentTarget);
  take(candidates, size);
  return chosen;
}

// ---------------- Lain-lain ----------------
export function countWords(text: string): number {
  const t = text.trim();
  return t.length === 0 ? 0 : t.split(/\s+/).length;
}

export function shuffle<T>(arr: T[], rand = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function questionNumber(code: string): number {
  const m = /-Q(\d+)$/i.exec(code);
  return m ? Number(m[1]) : Number.POSITIVE_INFINITY;
}
export function sortByQuestionCode<T extends { code: string }>(qs: T[]): T[] {
  return [...qs].sort((a, b) => questionNumber(a.code) - questionNumber(b.code));
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}
