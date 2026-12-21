/**
 * Pemeriksa mutu paket tryout: struktur, jumlah soal, bukti jawaban yang harus
 * benar-benar ada di naskah/bacaan, sebaran kunci, panjang teks, dan duplikasi
 * antarpaket maupun dengan lesson/lab.
 * Pakai: npx tsx scripts/content/check-packs.ts [01 02 ...] [--tanpa-kunci berkas]
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { packFileSchema, type PackFile, type PackGroup } from "../../lib/content/pack-schema";

const dir = join(process.cwd(), "content", "paket");
const args = process.argv.slice(2);
const blindAt = args.indexOf("--tanpa-kunci");
const only = args.filter((a) => /^\d\d$/.test(a));
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^\p{L}\p{N}']+/gu, " ")
    .trim();
const wordsOf = (s: string) => s.trim().split(/\s+/).length;

let failed = 0;
const packs: PackFile[] = [];
const report = (code: string, errors: string[], warnings: string[]) => {
  failed += errors.length;
  console.log(`${errors.length ? "✗" : "✓"} ${code}`);
  for (const e of errors) console.log(`   GALAT  ${e}`);
  for (const w of warnings) console.log(`   catatan ${w}`);
};

const files = readdirSync(dir).filter((f) => /^paket-\d\d\.json$/.test(f)).sort();
for (const f of files) {
  const nn = f.slice(6, 8);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(join(dir, f), "utf8"));
  } catch (e) {
    if (!only.length || only.includes(nn)) report(f, [`JSON rusak: ${(e as Error).message}`], []);
    continue;
  }
  const parsed = packFileSchema.safeParse(raw);
  if (!parsed.success) {
    if (!only.length || only.includes(nn))
      report(f, parsed.error.issues.slice(0, 25).map((i) => `${i.path.join(".")}: ${i.message}`), []);
    continue;
  }
  packs.push(parsed.data);
}

// ---- Indeks 8-kata untuk mendeteksi teks yang dipakai ulang ----
const N = 8;
const shingles = (s: string) => {
  const w = norm(s).split(" ");
  const out: string[] = [];
  for (let i = 0; i + N <= w.length; i++) out.push(w.slice(i, i + N).join(" "));
  return out;
};
const owner = new Map<string, string>();
const texts = (p: PackFile): string[] => [
  ...p.listening.map((s) => s.script.map(([, t]) => t).join(" ")),
  ...p.reading.map((r) => r.paragraphs.join(" ")),
  p.writing.task2.prompt.split("\n")[0],
  p.writing.task1.sampleAnswer,
  p.writing.task2.sampleAnswer,
  p.speaking.part2.modelAnswer,
];
for (const sub of ["listening", "reading"]) {
  for (const f of readdirSync(join("content", sub))) {
    const j = JSON.parse(readFileSync(join("content", sub, f), "utf8"));
    const t = (j.script ?? j.paragraphs).map((x: { text: string }) => x.text).join(" ");
    for (const s of shingles(t)) owner.set(s, j.code);
  }
}

for (const p of packs) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const checkGroups = (where: string, groups: PackGroup[], source: string, expected: number) => {
    const src = ` ${norm(source)} `;
    const total = groups.reduce((n, g) => n + g.items.length, 0);
    if (total !== expected) errors.push(`${where}: ${total} soal, seharusnya ${expected}`);
    const seen = new Set<string>();
    let n = 0;
    for (const g of groups) {
      const keys: string[] = [];
      for (const it of g.items) {
        n++;
        const at = `${where} Q${n}`;
        keys.push(it.key);
        const id = norm(it.q + JSON.stringify(it.options ?? ""));
        if (seen.has(id) && g.type !== "MATCHING") errors.push(`${at}: soal kembar`);
        seen.add(id);
        for (const part of it.ev.split(/\s*(?:\.\.\.|…)\s*/)) {
          if (part.trim() && !src.includes(` ${norm(part)} `))
            errors.push(`${at}: ev tidak ditemukan persis: "${part.slice(0, 70)}"`);
        }
        const isText = ["GAP_FILL", "SUMMARY_COMPLETION", "SHORT_ANSWER"].includes(g.type);
        if (isText && !g.options && !/\d/.test(it.key) && !src.includes(` ${norm(it.key)} `))
          errors.push(`${at}: kunci "${it.key}" tidak ada persis di teks`);
        if (isText && (it.q.match(/____/g) ?? []).length > 1) errors.push(`${at}: lebih dari satu ____`);
      }
      if (/NOT_GIVEN/.test(g.type) && g.items.length >= 4 && new Set(keys).size < 3)
        errors.push(`${where}: kelompok ${g.type} tidak memakai ketiga jenis jawaban`);
      if (g.type === "MULTIPLE_CHOICE" && keys.length >= 4 && new Set(keys).size < 3)
        errors.push(`${where}: kunci pilihan ganda kurang bervariasi (${keys.join("")})`);
    }
  };
  p.listening.forEach((s, i) => {
    const text = s.script.map(([, t]) => t).join(" ");
    checkGroups(`L${i + 1}`, s.groups, text, 10);
    const w = wordsOf(text);
    if (w < 480 || w > 1100) errors.push(`L${i + 1}: naskah ${w} kata (harus 480–1100)`);
    for (const [sp] of s.script)
      if (!s.voices[sp]) {
        errors.push(`L${i + 1}: voices belum memuat "${sp}"`);
        break;
      }
    const speakers = new Set(s.script.map(([sp]) => sp)).size;
    if ((i === 0 || i === 2) && speakers < 2) errors.push(`L${i + 1}: harus percakapan`);
    if ((i === 1 || i === 3) && speakers !== 1) errors.push(`L${i + 1}: harus monolog`);
  });
  p.reading.forEach((r, i) => {
    const text = r.paragraphs.join(" ");
    checkGroups(`R${i + 1}`, r.groups, text, i === 2 ? 14 : 13);
    const w = wordsOf(text);
    if (w < 650 || w > 1050) errors.push(`R${i + 1}: bacaan ${w} kata (harus 650–1050)`);
    if (new Set(r.groups.map((g) => g.type)).size < 2) errors.push(`R${i + 1}: minimal 2 tipe soal`);
  });
  const w1 = wordsOf(p.writing.task1.sampleAnswer);
  const w2 = wordsOf(p.writing.task2.sampleAnswer);
  if (w1 < 150 || w1 > 230) errors.push(`W1: contoh ${w1} kata (150–230)`);
  if (w2 < 250 || w2 > 360) errors.push(`W2: contoh ${w2} kata (250–360)`);
  const v = p.writing.task1.visual;
  if ((v.type === "bar" || v.type === "line") && v.series.some((s) => s.values.length !== v.categories.length))
    errors.push("W1: jumlah nilai tidak sama dengan kategori");
  if (v.type === "table" && v.rows.some((r) => r.length !== v.headers.length))
    errors.push("W1: jumlah kolom tidak sama");
  if (v.type === "pie" && v.unit === "%")
    for (const c of v.charts) {
      const sum = c.slices.reduce((n, [, x]) => n + x, 0);
      if (Math.abs(sum - 100) > 0.5) errors.push(`W1: diagram "${c.title}" berjumlah ${sum}%`);
    }
  const hits = new Map<string, number>();
  for (const t of texts(p))
    for (const s of shingles(t)) {
      const o = owner.get(s);
      if (o && o !== p.code) hits.set(o, (hits.get(o) ?? 0) + 1);
      else owner.set(s, p.code);
    }
  for (const [o, c] of hits)
    (c >= 12 ? errors : warnings).push(`${c} rangkaian ${N} kata sama dengan ${o}`);
  if (!only.length || only.includes(p.code.slice(-2))) report(p.code, errors, warnings);

  // Versi tanpa kunci untuk diselesaikan ulang oleh pemeriksa independen.
  if (blindAt >= 0 && (!only.length || only.includes(p.code.slice(-2)))) {
    const strip = (gs: PackGroup[], from: number) => {
      let n = from;
      return gs.map((g) =>
        [
          `[${g.type}] ${g.instructions}${g.limit ? ` (max ${g.limit} words)` : ""}`,
          g.heading ?? "",
          ...(g.options ?? []).map(([a, b]) => `   ${a}. ${b}`),
          ...g.items.map(
            (it) => `${n++}. ${it.q}${it.options ? " | " + it.options.map(([a, b]) => `${a}) ${b}`).join(" | ") : ""}`,
          ),
        ]
          .filter(Boolean)
          .join("\n"),
      );
    };
    const out: string[] = [`# ${p.code}`];
    p.listening.forEach((s, i) =>
      out.push(`\n## LISTENING PART ${i + 1}: ${s.title}`, ...s.script.map(([a, b]) => `${a}: ${b}`), ...strip(s.groups, i * 10 + 1)),
    );
    p.reading.forEach((r, i) =>
      out.push(`\n## READING PASSAGE ${i + 1}: ${r.title}`, ...r.paragraphs.map((t, k) => `${String.fromCharCode(65 + k)}. ${t}`), ...strip(r.groups, i * 13 + 1)),
    );
    writeFileSync(join(args[blindAt + 1], `${p.code.toLowerCase()}.txt`), out.join("\n"));
  }
}
if (existsSync(dir)) console.log(`\n${packs.length} paket terbaca, ${failed} galat.`);
process.exitCode = failed ? 1 : 0;
