import { describe, expect, it } from "vitest";
import { describeExpectedAnswer, gradeRaw } from "../src/lib/grade";
import {
  computeStreak,
  computeXp,
  estimateDiagnostic,
  formatClock,
  levelOf,
  overallBand,
  rawToBand,
  sm2Review,
  SM2_INITIAL,
  sortByQuestionCode,
} from "../src/lib/logic";
import type { Question } from "../src/lib/types";

const q = (p: Partial<Question>): Question => ({ code: "X-Q1", type: "GAP_FILL", prompt: { text: "" }, answerKey: "", explanation: "", ...p });

describe("gradeRaw", () => {
  it("isian: abaikan huruf besar, spasi, tanda baca akhir, kutip miring", () => {
    const g = q({ answerKey: "doesn't", acceptedAnswers: ["does not"] });
    expect(gradeRaw(g, "  Doesn’t. ")).toBe(true);
    expect(gradeRaw(g, "does   not")).toBe(true);
    expect(gradeRaw(g, "don't")).toBe(false);
  });
  it("pilihan ganda memakai id opsi", () => {
    const m = q({ type: "MULTIPLE_CHOICE", answerKey: "B", options: [{ id: "A", text: "x" }, { id: "B", text: "y" }] });
    expect(gradeRaw(m, "B")).toBe(true);
    expect(gradeRaw(m, "A")).toBe(false);
    expect(describeExpectedAnswer(m)).toBe("B. y");
  });
  it("ordering huruf: format bebas", () => {
    const o = q({ type: "ORDERING", answerKey: "B-C-A" });
    for (const raw of ["B, C, A", "BCA", "b c a", "B-C-A"]) expect(gradeRaw(o, raw)).toBe(true);
    expect(gradeRaw(o, "A, B, C")).toBe(false);
  });
});

describe("streak (waktu lokal)", () => {
  it("hitung beruntun sampai hari ini / kemarin", () => {
    expect(computeStreak(["2026-12-12", "2026-12-13", "2026-12-14"], "2026-12-14")).toEqual({ current: 3, longest: 3 });
    expect(computeStreak(["2026-12-12", "2026-12-13"], "2026-12-14").current).toBe(2);
    expect(computeStreak(["2026-12-10", "2026-12-11"], "2026-12-14")).toEqual({ current: 0, longest: 2 });
    expect(computeStreak([], "2026-12-14")).toEqual({ current: 0, longest: 0 });
  });
  it("lintas bulan & tahun", () => {
    expect(computeStreak(["2026-12-31", "2027-01-01"], "2027-01-01").current).toBe(2);
    expect(computeStreak(["2026-02-28", "2026-03-01"], "2026-03-01").current).toBe(2);
  });
});

describe("band & skor", () => {
  const rows = [
    { min: 39, max: 40, band: 9 },
    { min: 30, max: 38, band: 7 },
    { min: 0, max: 29, band: 5 },
  ];
  it("rawToBand", () => {
    expect(rawToBand(40, rows)).toBe(9);
    expect(rawToBand(30, rows)).toBe(7);
    expect(rawToBand(0, rows)).toBe(5);
    expect(rawToBand(41, rows)).toBeNull();
  });
  it("overall band dibulatkan ke 0.5 terdekat", () => {
    expect(overallBand([6.5, 6.5, 5, 7])).toBe(6.5); // 6.25 → 6.5
    expect(overallBand([4, 3.5, 4, 4])).toBe(4); // 3.875 → 4
    expect(overallBand([6, 6, 6, 6.5])).toBe(6); // 6.125 → 6
  });
  it("XP & level", () => {
    expect(computeXp({ lessons: 2, correct: 10, labs: 1, tryouts: 1 })).toBe(20 + 20 + 15 + 20);
    expect(levelOf(0)).toBe(1);
    expect(levelOf(199)).toBe(2);
  });
});

describe("SM-2", () => {
  it("benar menambah interval, salah mengulang", () => {
    const now = new Date("2026-12-14T10:00:00");
    const a = sm2Review(SM2_INITIAL, 5, now).state;
    expect(a.repetitions).toBe(1);
    const b = sm2Review(a, 4, now);
    expect(b.state.intervalDays).toBe(6);
    expect(b.nextReviewAt.getDate()).toBe(20);
    const c = sm2Review(b.state, 1, now).state;
    expect(c.repetitions).toBe(0);
    expect(c.intervalDays).toBe(1);
    expect(c.easeFactor).toBeGreaterThanOrEqual(1.3);
  });
});

describe("diagnostik", () => {
  it("level tertinggi dengan akurasi ≥70%", () => {
    const ans = [
      ...Array.from({ length: 4 }, () => ({ level: "STARTER" as const, skill: "GRAMMAR" as const, correct: true })),
      ...Array.from({ length: 4 }, (_, i) => ({ level: "A1" as const, skill: "READING" as const, correct: i < 3 })),
      ...Array.from({ length: 4 }, (_, i) => ({ level: "A2" as const, skill: "VOCABULARY" as const, correct: i < 1 })),
    ];
    expect(estimateDiagnostic(ans).level).toBe("A1");
    expect(estimateDiagnostic([]).level).toBe("STARTER");
  });
});

describe("util", () => {
  it("formatClock", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(-5)).toBe("0:00");
    expect(formatClock(3599.9)).toBe("59:59");
  });
  it("urut soal berdasarkan nomor, bukan teks", () => {
    expect(sortByQuestionCode([{ code: "L-Q10" }, { code: "L-Q2" }, { code: "L-Q1" }]).map((x) => x.code)).toEqual(["L-Q1", "L-Q2", "L-Q10"]);
  });
});
