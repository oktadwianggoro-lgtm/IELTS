import { describe, expect, it } from "vitest";
import { interpretBands } from "@/lib/scoring/interpret-bands";
import { speakingSelfBand, writingSelfBand } from "@/lib/scoring/self-assessment";
import { rankWeakSkills } from "@/lib/practice/weak-skills";
import { PRACTICE_MODES } from "@/lib/practice/modes";
import { BAND_EXAMPLES } from "@/lib/scoring/band-examples";
import { countWords } from "@/lib/content/word-count";

const all = (n: number) => ({ task: n, coherence: n, lexical: n, grammar: n });

describe("penilaian diri", () => {
  it("Task 2 berbobot dua kali Task 1", () => {
    expect(writingSelfBand(all(5), all(7))).toBe(6.5);
    expect(writingSelfBand(all(7), all(5))).toBe(5.5);
  });
  it("tidak ada band bila kriteria belum lengkap atau di luar 0–9", () => {
    expect(writingSelfBand({ task: 6 }, all(6))).toBeNull();
    expect(speakingSelfBand({ fluency: 6, lexical: 6, grammar: 6 })).toBeNull();
    expect(speakingSelfBand({ fluency: 6, lexical: 6, grammar: 6, pronunciation: 10 })).toBeNull();
  });
  it("rata-rata Speaking dibulatkan ke 0,5", () => {
    expect(speakingSelfBand({ fluency: 6, lexical: 6, grammar: 7, pronunciation: 6 })).toBe(6.5);
  });
});

describe("interpretBands", () => {
  it("menemukan skill terkuat dan terlemah serta memberi saran", () => {
    const r = interpretBands({ listening: 7, reading: 6.5, writing: 5.5, speaking: 6 });
    expect(r.overall).toBe(6.5);
    expect(r.strongest).toEqual(["listening"]);
    expect(r.weakest).toEqual(["writing"]);
    expect(r.advice).toHaveLength(1);
  });
  it("skill seimbang tidak punya yang terlemah", () => {
    expect(interpretBands({ listening: 6, reading: 6, writing: 6, speaking: 6 }).weakest).toEqual([]);
  });
});

describe("rankWeakSkills", () => {
  it("jawaban terbaru mengalahkan diagnostic bila cukup banyak", () => {
    expect(
      rankWeakSkills(
        [
          { skill: "GRAMMAR", correct: 9, total: 10 },
          { skill: "VOCABULARY", correct: 0, total: 3 },
        ],
        [
          { skill: "GRAMMAR", scorePercent: 10 },
          { skill: "VOCABULARY", scorePercent: 50 },
        ],
      ),
    ).toEqual(["VOCABULARY", "GRAMMAR"]);
  });
});

describe("konten skor dan latihan", () => {
  it("contoh Band 5–9 lengkap dan Task 2 Band 7+ memenuhi 250 kata", () => {
    for (const s of BAND_EXAMPLES) expect(s.examples.map((e) => e.band)).toEqual([5, 6, 7, 8, 9]);
    const task2 = BAND_EXAMPLES.find((s) => s.key === "task2")!;
    for (const e of task2.examples.filter((x) => x.band >= 7))
      expect(countWords(e.text)).toBeGreaterThanOrEqual(250);
  });
  it("kunci mode latihan unik", () => {
    expect(new Set(PRACTICE_MODES.map((m) => m.key)).size).toBe(PRACTICE_MODES.length);
  });
});
