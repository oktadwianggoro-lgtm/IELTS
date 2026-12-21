/**
 * Membandingkan jawaban uji buta (dikerjakan tanpa melihat kunci) dengan kunci
 * paket, memakai fungsi penilaian yang sama dengan aplikasi.
 *   npx tsx --conditions=react-server scripts/content/compare-blind.ts <folder-jawaban>
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { gradeAnswer } from "../../lib/content/grade-answer";
import { expandPack, packFileSchema } from "../../lib/content/pack-schema";

const dir = process.argv[2];
let total = 0;
let same = 0;
for (const f of readdirSync(dir).filter((x) => /^paket-\d\d\.json$/.test(x)).sort()) {
  const mine = JSON.parse(readFileSync(path.join(dir, f), "utf8"));
  const e = expandPack(
    packFileSchema.parse(JSON.parse(readFileSync(path.join("content/paket", f), "utf8"))),
    {},
  );
  const sets = { L: e.listeningPassages, R: e.readingPassages } as const;
  const out: string[] = [];
  for (const k of ["L", "R"] as const) {
    sets[k]
      .flatMap((p) => p.questions)
      .forEach((q, i) => {
        total += 1;
        const given = String(mine[k][i] ?? "");
        const ok = gradeAnswer(
          { type: q.type, answerKey: q.answerKey, acceptedAnswers: q.acceptedAnswers ?? null } as never,
          given,
        );
        if (ok) same += 1;
        else
          out.push(
            `  ${k}${i + 1} ${q.code} uji="${given}" kunci="${q.answerKey}" alt=${JSON.stringify(q.acceptedAnswers ?? [])} | ${q.prompt.text.slice(0, 110)}`,
          );
      });
  }
  console.log(f, out.length ? `${out.length} beda` : "sama");
  out.forEach((x) => console.log(x));
  if (process.argv[3] === "--ragu")
    [...(mine.ragu ?? []), ...(mine.fakta ?? [])].forEach((x: object) =>
      console.log("  ?", Object.values(x).join(" | ")),
    );
}
console.log(`${same}/${total} sama dengan kunci`);
