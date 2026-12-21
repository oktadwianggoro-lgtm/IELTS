import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { expandPack, packFileSchema, packTiers } from "@/lib/content/pack-schema";
import { renderTaskVisual } from "@/lib/tryout/task-visual";

const packs = Array.from({ length: 30 }, (_, i) => String(i + 1).padStart(2, "0")).map((nn) =>
  packFileSchema.parse(JSON.parse(readFileSync(`content/paket/paket-${nn}.json`, "utf8"))),
);
const durations = JSON.parse(readFileSync("content/paket/audio/durasi.json", "utf8"));

describe("30 paket tryout", () => {
  it("lima paket per tingkat, berurutan", () => {
    expect(packs.map((p) => p.tier)).toEqual(packTiers.flatMap((t) => Array(5).fill(t)));
  });

  it("setiap paket menjadi 40 soal Listening dan 40 soal Reading dengan kode unik", () => {
    const codes = new Set<string>();
    for (const p of packs) {
      const e = expandPack(p, durations);
      expect(e.listeningPassages.map((x) => x.questions.length)).toEqual([10, 10, 10, 10]);
      expect(e.readingPassages.flatMap((x) => x.questions)).toHaveLength(40);
      for (const q of [...e.listeningPassages, ...e.readingPassages].flatMap((x) => x.questions)) {
        expect(codes.has(q.code)).toBe(false);
        codes.add(q.code);
      }
    }
    expect(codes.size).toBe(2400);
  });

  it("120 berkas audio ada, masing-masing dengan durasi nyata", () => {
    for (const p of packs)
      for (const l of expandPack(p, durations).listeningPassages) {
        expect(existsSync(`public/audio/listening/${l.audioFile}`)).toBe(true);
        expect(durations[l.code]).toBeGreaterThan(200);
      }
  });

  it("tidak ada naskah, bacaan, atau tugas menulis yang sama antarpaket", () => {
    const texts = packs.flatMap((p) => [
      ...p.listening.map((l) => l.script.map((t) => t[1]).join(" ")),
      ...p.reading.map((r) => r.paragraphs.join(" ")),
      p.writing.task1.prompt,
      p.writing.task2.prompt,
      p.speaking.part2.promptText,
    ]);
    expect(new Set(texts).size).toBe(texts.length);
  });

  it("gambar Task 1 selalu tergambar tanpa NaN dan teksnya di-escape", () => {
    for (const p of packs) {
      const html = renderTaskVisual(p.writing.task1.visual);
      expect(html.length).toBeGreaterThan(200);
      expect(html).not.toMatch(/NaN|undefined/);
    }
    const html = renderTaskVisual({
      type: "table",
      title: "<script>x</script>",
      headers: ["a", "b"],
      rows: [["1", "2"], ["3", "4"]],
    });
    expect(html).not.toContain("<script>");
  });
});
