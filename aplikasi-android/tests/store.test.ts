import { beforeEach, describe, expect, it } from "vitest";
import { latestBands, packProgress } from "../src/lib/packs";
import type { PackInfo } from "../src/lib/types";
import { exportState, getState, importState, recordAnswer, resetAll, reviewMistake, stats, toggleBookmark, update, type PackAttempt } from "../src/lib/store";

beforeEach(() => resetAll());

describe("store", () => {
  it("jawaban salah masuk Buku Kesalahan, keluar setelah 3x dikuasai", () => {
    recordAnswer({ code: "A-Q1", skill: "GRAMMAR", correct: false, submitted: "x", src: "lesson", ref: "A" });
    expect(stats(getState()).mistakes).toBe(1);
    expect(getState().totals).toEqual({ answered: 1, correct: 0 });
    reviewMistake("A-Q1", 5, "y");
    reviewMistake("A-Q1", 5, "y");
    expect(getState().mistakes["A-Q1"]).toBeDefined();
    reviewMistake("A-Q1", 5, "y");
    expect(getState().mistakes["A-Q1"]).toBeUndefined();
  });

  it("bookmark bolak-balik", () => {
    toggleBookmark("L1");
    expect(getState().bookmarks).toEqual(["L1"]);
    toggleBookmark("L1");
    expect(getState().bookmarks).toEqual([]);
  });

  it("cadangan → pulihkan mengembalikan data yang sama", () => {
    recordAnswer({ code: "A-Q1", skill: "READING", correct: true, submitted: "x", src: "reading", ref: "R" });
    toggleBookmark("L9");
    const backup = exportState();
    resetAll();
    expect(getState().totals.answered).toBe(0);
    importState(backup);
    expect(getState().totals.answered).toBe(1);
    expect(getState().bookmarks).toEqual(["L9"]);
  });

  it("pulihkan menolak teks yang bukan cadangan, tanpa mengubah data", () => {
    toggleBookmark("L1");
    expect(() => importState("halo")).toThrow(/JSON/);
    expect(() => importState('{"foo":1}')).toThrow();
    expect(() => importState('{"v":1,"answers":"rusak"}')).toThrow(/answers/);
    expect(getState().bookmarks).toEqual(["L1"]);
  });

  it("data lama tanpa field baru tetap terbaca dengan default", () => {
    importState(JSON.stringify({ v: 1, profile: { name: "A" } }));
    expect(getState().settings.theme).toBe("system");
    expect(getState().profile.dailyGoal).toBe(15);
    expect(getState().profile.name).toBe("A");
    expect(getState().packs).toEqual([]);
  });

  it("jawaban benar yang diulang di hari sama tidak menambah XP", () => {
    const a = { code: "A-Q1", skill: "READING", correct: true, submitted: "x", src: "reading", ref: "R" } as const;
    recordAnswer(a);
    const xp = stats(getState()).xp;
    recordAnswer(a);
    expect(stats(getState()).xp).toBe(xp);
    expect(getState().totals.correct).toBe(2);
    recordAnswer({ ...a, code: "A-Q2" });
    expect(stats(getState()).xp).toBe(xp + 2);
  });

  it("band paket: hanya mode ujian dan penilaian diri; overall butuh empat skill", () => {
    const p = { code: "PAKET-01", listening: "P01-LISTENING", reading: "P01-READING" } as PackInfo;
    const t = (code: string, band: number | null, mode: "EXAM" | "PRACTICE") => ({ id: code + mode, code, raw: 30, total: 40, band, seconds: 1, at: 1, mode });
    const w = (skill: "WRITING" | "SPEAKING", band: number | null): PackAttempt => ({ id: skill, pack: "PAKET-01", skill, mode: "EXAM", startedAt: 0, deadline: null, at: 2, scores: {}, band });
    update((s) => ({ ...s, tryouts: [t(p.listening, 6.5, "EXAM"), t(p.listening, null, "PRACTICE"), t(p.reading, 6.5, "EXAM")], packs: [w("WRITING", 5), w("SPEAKING", null)] }));
    expect(packProgress(getState(), p)).toMatchObject({ overall: null, done: 4, LISTENING: { band: 6.5 } });
    update((s) => ({ ...s, packs: [w("WRITING", 5), w("SPEAKING", 7)] }));
    expect(packProgress(getState(), p).overall).toBe(6.5); // rata-rata 6,25 naik
    expect(latestBands(getState(), [p]).WRITING).toBe(5);
    // Latihan tidak dihitung sebagai tryout di XP: 2 ujian + 2 paket.
    expect(stats(getState()).xp).toBe(80);
  });
});
