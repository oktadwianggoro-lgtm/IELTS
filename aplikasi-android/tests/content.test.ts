// Uji integritas KONTEN NYATA (public/data hasil `npm run content`):
// setiap soal harus bisa dijawab benar lewat input yang disediakan UI.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { orderingChips } from "../src/lib/ordering";
import { gradeRaw } from "../src/lib/grade";
import type { ContentIndex, PackFile, Question } from "../src/lib/types";

const DATA = join(__dirname, "..", "public", "data");
const read = <T>(p: string) => JSON.parse(readFileSync(join(DATA, p), "utf8")) as T;
const hasData = existsSync(join(DATA, "index.json"));

function allQuestions(): { where: string; q: Question }[] {
  const out: { where: string; q: Question }[] = [];
  for (const dir of ["lessons", "listening", "reading"]) {
    for (const f of readdirSync(join(DATA, dir))) {
      const file = read<{ questions: Question[] }>(`${dir}/${f}`);
      for (const q of file.questions) out.push({ where: `${dir}/${f}`, q });
    }
  }
  return out;
}

const compact = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** Susun jawaban benar dari potongan (chip) seperti pengguna mengetuknya. */
function composeFromChips(chips: string[], target: string): string[] | null {
  const want = compact(target);
  const used = new Set<number>();
  const out: string[] = [];
  let rest = want;
  while (rest) {
    // Pilih potongan terpanjang yang cocok dengan awal sisa jawaban.
    let best = -1;
    chips.forEach((c, i) => {
      const cc = compact(c);
      if (!used.has(i) && cc && rest.startsWith(cc) && (best < 0 || cc.length > compact(chips[best]).length)) best = i;
    });
    if (best < 0) return null;
    used.add(best);
    out.push(chips[best]);
    rest = rest.slice(compact(chips[best]).length);
  }
  return out;
}

/** Jawaban mentah yang dihasilkan UI bila pengguna memilih jawaban benar. */
function correctRaw(q: Question): string | null {
  const key = Array.isArray(q.answerKey) ? q.answerKey : [q.answerKey];
  switch (q.type) {
    case "MULTIPLE_CHOICE":
    case "MATCHING":
      return (q.options ?? []).some((o) => o.id === key[0]) ? key[0] : null;
    case "TRUE_FALSE_NOT_GIVEN":
    case "YES_NO_NOT_GIVEN":
      return key[0].toUpperCase();
    case "ORDERING": {
      const spec = orderingChips(q);
      if (!spec) return key.join(", ");
      const targets = [key.join(""), ...(q.acceptedAnswers ?? [])];
      for (const t of targets) {
        const seq = composeFromChips(spec.chips, t);
        if (seq) return seq.join(spec.joiner);
      }
      return null;
    }
    default:
      return key[0];
  }
}

describe.skipIf(!hasData)("konten offline", () => {
  const qs = hasData ? allQuestions() : [];

  it("memuat semua soal (lesson + listening + reading)", () => {
    expect(qs.length).toBeGreaterThanOrEqual(1069 + 2400);
  });

  it("setiap soal bisa dijawab benar lewat input UI", () => {
    const bad = qs.filter(({ q }) => {
      const raw = correctRaw(q);
      return raw === null || !gradeRaw(q, raw);
    });
    expect(bad.map(({ where, q }) => `${where} ${q.code} (${q.type})`)).toEqual([]);
  });

  it("soal pilihan ganda/matching selalu punya opsi dan kunci tunggal", () => {
    const bad = qs.filter(
      ({ q }) => (q.type === "MULTIPLE_CHOICE" || q.type === "MATCHING") && (!(q.options ?? []).length || (Array.isArray(q.answerKey) && q.answerKey.length !== 1)),
    );
    expect(bad.map(({ q }) => q.code)).toEqual([]);
  });

  it("TFNG/YNNG memakai kunci yang ada di tombol", () => {
    const ok = { TRUE_FALSE_NOT_GIVEN: ["TRUE", "FALSE", "NOT GIVEN"], YES_NO_NOT_GIVEN: ["YES", "NO", "NOT GIVEN"] } as Record<string, string[]>;
    const bad = qs.filter(({ q }) => ok[q.type] && !ok[q.type].includes(String(q.answerKey).toUpperCase()));
    expect(bad.map(({ q }) => q.code)).toEqual([]);
  });

  it("jawaban kosong selalu salah", () => {
    expect(qs.filter(({ q }) => gradeRaw(q, "") || gradeRaw(q, "   ")).length).toBe(0);
  });

  it("30 paket lengkap: 40+40 soal, Writing dan Speaking, dan tidak muncul di Lab", () => {
    const idx = read<ContentIndex>("index.json");
    expect(idx.packs).toHaveLength(30);
    const labs = new Set([...idx.listening, ...idx.reading].map((x) => x.code));
    for (const p of idx.packs) {
      for (const code of [p.listening, p.reading]) {
        const t = idx.tryouts.find((x) => x.code === code)!;
        expect(t.q, code).toBe(40);
        expect(t.pack).toBe(p.code);
        expect(t.sections.some((s) => labs.has(s.code))).toBe(false);
      }
      const f = read<PackFile>(`packs/${p.code}.json`);
      expect(f.writing.task1.visualHtml).toMatch(/<(svg|table)/);
      expect(f.writing.task2.sampleAnswer.length).toBeGreaterThan(700);
      expect(f.speaking.part1.topics.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("indeks konsisten: tryout, audio, dan tabel band", () => {
    const idx = read<ContentIndex>("index.json");
    for (const t of idx.tryouts) {
      let n = 0;
      for (const s of t.sections) {
        const f = read<{ questions: Question[]; audio?: string }>(`${s.kind}/${s.code}.json`);
        n += f.questions.length;
        if (s.kind === "listening") expect(existsSync(join(DATA, "..", f.audio!.replace(/^\.\//, "")))).toBe(true);
      }
      expect(n).toBe(t.q);
    }
    for (const skill of ["LISTENING", "READING"] as const)
      for (const exam of ["ACADEMIC", "GENERAL_TRAINING"] as const) {
        const rows = idx.bandTables[skill][exam];
        // Dari skor terendah di tabel sampai 40 tanpa celah/tumpang tindih; di bawahnya
        // sengaja tidak ada band (sama seperti aplikasi web: tidak menebak).
        const low = Math.min(...rows.map((r) => r.min));
        for (let raw = low; raw <= 40; raw++) expect(rows.filter((r) => raw >= r.min && raw <= r.max).length, `${skill} ${exam} raw ${raw}`).toBe(1);
        expect(low).toBeLessThanOrEqual(20);
      }
    const lessonFiles = new Set(readdirSync(join(DATA, "lessons")).map((f) => f.replace(/\.json$/, "")));
    expect(idx.lessons.every((l) => lessonFiles.has(l.code))).toBe(true);
  });
});
