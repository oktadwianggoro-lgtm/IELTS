import { useEffect, useState } from "preact/hooks";
import { computeStreak, computeXp, dayKey, levelOf, SM2_INITIAL, sm2Review } from "./logic";
import type { SM2Quality } from "./logic";
import type { CriterionKey } from "../../../lib/scoring/self-assessment";
import type { Level, Skill } from "./types";

// Semua data belajar disimpan di HP (localStorage, satu kunci JSON kecil).
// Rekaman Speaking disimpan terpisah di IndexedDB (lib/recordings.ts).

export type MistakeSource = "lesson" | "listening" | "reading";
export type Mistake = {
  code: string;
  src: MistakeSource;
  /** Kode lesson/passage tempat soal berada. */
  ref: string;
  skill: Skill;
  last: string;
  interval: number;
  ease: number;
  reps: number;
  /** Waktu review berikutnya (ms). */
  next: number;
  added: number;
};
export type LabScore = { best: number; total: number; count: number; at: number };
export type WritingEntry = {
  id: string;
  code: string;
  text: string;
  words: number;
  seconds: number;
  checks: boolean[];
  at: number;
};
export type SpeakingEntry = {
  id: string;
  code: string;
  at: number;
  seconds: number;
  hasRecording: boolean;
  checks: boolean[];
};
export type TryoutEntry = {
  id: string;
  code: string;
  raw: number;
  total: number;
  band: number | null;
  seconds: number;
  at: number;
  /** Kosong pada data lama = ujian. */
  mode?: ExamMode;
};
export type ExamMode = "EXAM" | "PRACTICE";
export type Scores = Partial<Record<CriterionKey, number>>;
export type PackPart = "part1" | "part2" | "part3";
/** Writing/Speaking dari paket 4 skill. Band hanya dari penilaian diri. */
export type PackAttempt = {
  id: string;
  pack: string;
  skill: "WRITING" | "SPEAKING";
  mode: ExamMode;
  startedAt: number;
  /** null = tanpa batas waktu. */
  deadline: number | null;
  /** null = masih dikerjakan. */
  at: number | null;
  texts?: { task1: string; task2: string };
  /** Detik per bagian; suaranya ada di IndexedDB dengan kunci `id:part`. */
  recs?: Partial<Record<PackPart, number>>;
  scores: { task1?: Scores; task2?: Scores; all?: Scores };
  band: number | null;
};
export type AnswerLog = { c: string; s: Skill; ok: 0 | 1; t: number };
/** Tryout yang sedang berjalan — disimpan agar tetap utuh saat aplikasi
 * diminimalkan atau ditutup; timer memakai tenggat (deadline) absolut. */
export type TryoutRun = {
  code: string;
  startedAt: number;
  deadline: number;
  answers: Record<string, string>;
  flags: string[];
  section: number;
  /** Section Listening yang audionya sudah diputar (hanya sekali). */
  played: number[];
  mode?: ExamMode;
  /** Mode latihan: soal yang sudah diperiksa. */
  checked?: string[];
};
export type Settings = {
  theme: "system" | "light" | "dark";
  reminder: boolean;
  reminderTime: string;
  haptics: boolean;
};

export type State = {
  v: 1;
  profile: { name: string; targetBand: number; testDate: string | null; dailyGoal: number };
  onboarded: boolean;
  lessons: Record<string, { done: boolean; best: number; total: number; at: number }>;
  lastLesson: string | null;
  /** Riwayat jawaban terbaru (dibatasi) untuk akurasi per skill. */
  answers: AnswerLog[];
  /** repeat: jawaban benar yang diulang di hari yang sama (tidak menambah XP). */
  totals: { answered: number; correct: number; repeat?: number };
  /** Hari aktif → jumlah soal/aktivitas pada hari itu. */
  days: Record<string, number>;
  mistakes: Record<string, Mistake>;
  listening: Record<string, LabScore>;
  reading: Record<string, LabScore>;
  writing: WritingEntry[];
  writingDrafts: Record<string, string>;
  speaking: SpeakingEntry[];
  tryouts: TryoutEntry[];
  tryoutRun: TryoutRun | null;
  packs: PackAttempt[];
  bookmarks: string[];
  settings: Settings;
  diagnostic: {
    level: Level;
    confidence: number;
    at: number;
    skills: { skill: Skill; percent: number; total: number }[];
  } | null;
};

const KEY = "ogto:v1";
const MAX_ANSWERS = 3000;

export function initialState(): State {
  return {
    v: 1,
    profile: { name: "Okta", targetBand: 7, testDate: null, dailyGoal: 15 },
    onboarded: false,
    lessons: {},
    lastLesson: null,
    answers: [],
    totals: { answered: 0, correct: 0 },
    days: {},
    mistakes: {},
    listening: {},
    reading: {},
    writing: [],
    writingDrafts: {},
    speaking: [],
    tryouts: [],
    tryoutRun: null,
    packs: [],
    bookmarks: [],
    settings: { theme: "system", reminder: false, reminderTime: "19:00", haptics: true },
    diagnostic: null,
  };
}

/** Gabungkan data tersimpan dengan default. Melempar galat bila bentuknya bukan data aplikasi ini. */
function normalize(parsed: Partial<State>): State {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || parsed.v !== 1) throw new Error("Bukan data cadangan Okta Goes to Oxford.");
  const base = initialState();
  const out = { ...base, ...parsed, profile: { ...base.profile, ...parsed.profile }, settings: { ...base.settings, ...parsed.settings }, v: 1 as const };
  for (const k of ["answers", "writing", "speaking", "tryouts", "packs", "bookmarks"] as const) if (!Array.isArray(out[k])) throw new Error(`Data "${k}" rusak.`);
  for (const k of ["lessons", "days", "mistakes", "listening", "reading", "writingDrafts", "totals"] as const)
    if (!out[k] || typeof out[k] !== "object" || Array.isArray(out[k])) throw new Error(`Data "${k}" rusak.`);
  return out;
}

function loadState(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as Partial<State>;
    return normalize(parsed);
  } catch {
    return initialState();
  }
}

let state: State = loadState();
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function persist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 300);
}
export function flush() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Penyimpanan penuh: buang separuh riwayat jawaban terlama lalu coba lagi.
    state = { ...state, answers: state.answers.slice(-Math.floor(MAX_ANSWERS / 2)) };
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* tetap di memori */
    }
  }
}
// Simpan segera saat aplikasi ditutup/dipindah ke latar belakang.
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
  window.addEventListener("pagehide", flush);
}

export function getState(): State {
  return state;
}
export function update(fn: (s: State) => State) {
  state = fn(state);
  persist();
  for (const l of listeners) l();
}
export function useAppState(): State {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return state;
}

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

function bumpDay(days: Record<string, number>, n = 1) {
  const k = dayKey();
  return { ...days, [k]: (days[k] ?? 0) + n };
}

// ---------------- Aksi ----------------

/** Mencatat satu jawaban soal + memasukkan/mengeluarkan dari Buku Kesalahan. */
export function recordAnswer(input: {
  code: string;
  skill: Skill;
  correct: boolean;
  submitted: string;
  src: MistakeSource;
  ref: string;
}) {
  update((s) => {
    const today = dayKey();
    const repeat = input.correct && s.answers.some((a) => a.ok && a.c === input.code && dayKey(new Date(a.t)) === today);
    const answers = [...s.answers, { c: input.code, s: input.skill, ok: input.correct ? 1 : 0, t: Date.now() } as AnswerLog];
    if (answers.length > MAX_ANSWERS) answers.splice(0, answers.length - MAX_ANSWERS);
    const mistakes = { ...s.mistakes };
    if (!input.correct && !mistakes[input.code]) {
      mistakes[input.code] = {
        code: input.code,
        src: input.src,
        ref: input.ref,
        skill: input.skill,
        last: input.submitted,
        interval: SM2_INITIAL.intervalDays,
        ease: SM2_INITIAL.easeFactor,
        reps: 0,
        next: Date.now(),
        added: Date.now(),
      };
    } else if (!input.correct) {
      mistakes[input.code] = { ...mistakes[input.code], last: input.submitted };
    }
    return {
      ...s,
      answers,
      mistakes,
      totals: {
        answered: s.totals.answered + 1,
        correct: s.totals.correct + (input.correct ? 1 : 0),
        ...(repeat || s.totals.repeat ? { repeat: (s.totals.repeat ?? 0) + (repeat ? 1 : 0) } : {}),
      },
      days: bumpDay(s.days),
    };
  });
}

/** Review Buku Kesalahan (SM-2). Kualitas ≥4 tiga kali berturut = dikuasai → keluar. */
export function reviewMistake(code: string, quality: SM2Quality, submitted: string) {
  update((s) => {
    const m = s.mistakes[code];
    if (!m) return s;
    const r = sm2Review({ intervalDays: m.interval, easeFactor: m.ease, repetitions: m.reps }, quality, new Date());
    const mistakes = { ...s.mistakes };
    if (r.state.repetitions >= 3 && quality >= 4) delete mistakes[code];
    else
      mistakes[code] = {
        ...m,
        last: submitted || m.last,
        interval: r.state.intervalDays,
        ease: r.state.easeFactor,
        reps: r.state.repetitions,
        next: r.nextReviewAt.getTime(),
      };
    return { ...s, mistakes, days: bumpDay(s.days) };
  });
}

export function completeLesson(code: string, score: number, total: number) {
  update((s) => {
    const prev = s.lessons[code];
    return {
      ...s,
      lessons: {
        ...s.lessons,
        [code]: { done: true, best: Math.max(prev?.best ?? 0, score), total, at: Date.now() },
      },
      lastLesson: code,
      days: bumpDay(s.days),
    };
  });
}
export function openLesson(code: string) {
  if (state.lastLesson !== code) update((s) => ({ ...s, lastLesson: code }));
}

export function saveLabScore(kind: "listening" | "reading", code: string, score: number, total: number) {
  update((s) => {
    const prev = s[kind][code];
    return {
      ...s,
      [kind]: {
        ...s[kind],
        [code]: {
          best: Math.max(prev?.best ?? 0, score),
          total,
          count: (prev?.count ?? 0) + 1,
          at: Date.now(),
        },
      },
      days: bumpDay(s.days),
    };
  });
}

// ---------------- Turunan ----------------
export function stats(s: State) {
  const streak = computeStreak(Object.keys(s.days));
  const lessonsDone = Object.values(s.lessons).filter((l) => l.done).length;
  const labs =
    Object.values(s.listening).reduce((n, l) => n + l.count, 0) +
    Object.values(s.reading).reduce((n, l) => n + l.count, 0) +
    s.writing.length +
    s.speaking.length;
  // Mode latihan bukan tryout; jawabannya yang benar tetap dapat XP.
  const packsDone = s.packs.filter((p) => p.at !== null);
  const tryouts = s.tryouts.filter((t) => t.mode !== "PRACTICE").length + packsDone.length;
  const xp = computeXp({ lessons: lessonsDone, correct: s.totals.correct - (s.totals.repeat ?? 0), labs, tryouts });
  const now = Date.now();
  const due = Object.values(s.mistakes).filter((m) => m.next <= now).length;
  return {
    streak,
    lessonsDone,
    labs,
    xp,
    level: levelOf(xp),
    due,
    mistakes: Object.keys(s.mistakes).length,
    today: s.days[dayKey()] ?? 0,
  };
}

/** Akurasi per skill dari 400 jawaban terakhir. */
export function skillAccuracy(s: State): Partial<Record<Skill, { pct: number; n: number }>> {
  const recent = s.answers.slice(-400);
  const acc: Partial<Record<Skill, { c: number; n: number }>> = {};
  for (const a of recent) {
    const e = (acc[a.s] ??= { c: 0, n: 0 });
    e.n++;
    e.c += a.ok;
  }
  const out: Partial<Record<Skill, { pct: number; n: number }>> = {};
  for (const [k, v] of Object.entries(acc)) out[k as Skill] = { pct: Math.round((v.c / v.n) * 100), n: v.n };
  return out;
}

export function achievements(s: State) {
  const st = stats(s);
  const donePack = (skill: PackAttempt["skill"]) => s.packs.some((p) => p.skill === skill && p.at !== null);
  return [
    { code: "ONBOARD", title: "Langkah Pertama", desc: "Mengisi tujuan belajar.", ok: s.onboarded },
    { code: "DIAG", title: "Kenali Levelmu", desc: "Menyelesaikan tes penempatan.", ok: !!s.diagnostic },
    { code: "LESSON5", title: "Rajin Membaca", desc: "Menyelesaikan 5 lesson.", ok: st.lessonsDone >= 5 },
    { code: "STREAK7", title: "Seminggu Beruntun", desc: "Belajar 7 hari berturut-turut.", ok: st.streak.longest >= 7 },
    { code: "Q100", title: "100 Soal", desc: "Menjawab 100 soal.", ok: s.totals.answered >= 100 },
    { code: "WRITE", title: "Penulis Pemula", desc: "Menyelesaikan latihan Writing.", ok: s.writing.length > 0 || donePack("WRITING") },
    { code: "SPEAK", title: "Pembicara Pemula", desc: "Menyelesaikan latihan Speaking.", ok: s.speaking.length > 0 || donePack("SPEAKING") },
    { code: "TRYOUT", title: "Tryout Pertama", desc: "Menyelesaikan satu tryout.", ok: s.tryouts.length > 0 || s.packs.some((p) => p.at !== null) },
    { code: "STREAK30", title: "Sebulan Konsisten", desc: "Belajar 30 hari berturut-turut.", ok: st.streak.longest >= 30 },
  ];
}

/** Cadangan: seluruh progres sebagai teks JSON (rekaman Speaking tidak ikut). */
export function exportState(): string {
  return JSON.stringify({ ...state, tryoutRun: null });
}
/** Pulihkan dari teks cadangan. Melempar galat (pesan Indonesia) bila tidak valid. */
export function importState(text: string) {
  let parsed: Partial<State>;
  try {
    parsed = JSON.parse(text.trim()) as Partial<State>;
  } catch {
    throw new Error("Teks cadangan tidak bisa dibaca (bukan JSON).");
  }
  state = normalize(parsed);
  flush();
  for (const l of listeners) l();
}

export function resetAll() {
  state = initialState();
  flush();
  for (const l of listeners) l();
}

export function toggleBookmark(code: string) {
  update((s) => ({
    ...s,
    bookmarks: s.bookmarks.includes(code) ? s.bookmarks.filter((c) => c !== code) : [...s.bookmarks, code],
  }));
}
