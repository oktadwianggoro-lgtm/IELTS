import { beforeEach, describe, expect, it } from "vitest";
import { exportState, getState, importState, recordAnswer, resetAll, reviewMistake, stats, toggleBookmark } from "../src/lib/store";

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
  });
});
