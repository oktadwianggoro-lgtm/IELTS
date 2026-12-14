// Mengubah materi aplikasi web (../content, ../public/audio) menjadi paket
// data kecil untuk APK offline:
//   public/data/index.json        katalog ringan (dimuat sekali saat start)
//   public/data/qbank.json        bank soal lesson (hanya dimuat oleh Latihan/Diagnostic)
//   public/data/<jenis>/<CODE>.json  satu file per lesson/passage/task (dimuat saat dibuka)
//   public/audio/*.mp3            audio Listening
// Tidak ada data yang diubah isinya — hanya dipecah agar memori tetap kecil.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, "..");
const webRoot = path.resolve(appRoot, "..");
const contentDir = path.join(webRoot, "content");
const outDir = path.join(appRoot, "public", "data");
const audioSrc = path.join(webRoot, "public", "audio", "listening");
const audioOut = path.join(appRoot, "public", "audio");

const readJson = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
function jsonFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...jsonFiles(p));
    else if (e.name.endsWith(".json")) out.push(p);
  }
  return out.sort();
}
const writeJson = (rel, data) => {
  const f = path.join(outDir, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(data));
  return fs.statSync(f).size;
};

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const LEVELS = ["STARTER", "A1", "A2", "B1", "B2", "C1_ENRICHMENT"];
const errors = [];

// ---- Jalur, modul, lesson ----
const paths = jsonFiles(path.join(contentDir, "course-paths"))
  .map(readJson)
  .sort((a, b) => a.order - b.order)
  .map((p) => ({ code: p.code, title: p.title, description: p.description ?? "", order: p.order }));
const modules = jsonFiles(path.join(contentDir, "modules"))
  .map(readJson)
  .map((m) => ({
    code: m.code,
    pathCode: m.coursePathCode,
    title: m.title,
    description: m.description ?? "",
    level: m.level,
    skill: m.skill,
    order: m.order,
  }));
const moduleCodes = new Set(modules.map((m) => m.code));

const lessons = [];
const qbank = [];
for (const f of jsonFiles(path.join(contentDir, "lessons"))) {
  const l = readJson(f);
  if (!moduleCodes.has(l.moduleCode)) errors.push(`${l.code}: modul ${l.moduleCode} tidak ada`);
  lessons.push({
    code: l.code,
    moduleCode: l.moduleCode,
    pathCode: l.coursePathCode,
    title: l.title,
    level: l.level,
    skill: l.skill,
    minutes: l.estimatedMinutes,
    order: l.order,
    q: l.questions.length,
  });
  writeJson(`lessons/${l.code}.json`, {
    code: l.code,
    moduleCode: l.moduleCode,
    title: l.title,
    level: l.level,
    skill: l.skill,
    minutes: l.estimatedMinutes,
    objectives: l.objectives,
    content: l.content,
    questions: l.questions,
  });
  for (const q of l.questions) {
    qbank.push({
      ...q,
      skill: q.skill ?? l.skill,
      level: q.level ?? l.level,
      lesson: l.code,
    });
  }
}
lessons.sort((a, b) => a.order - b.order || (a.code < b.code ? -1 : 1));

// ---- Listening ----
fs.rmSync(audioOut, { recursive: true, force: true });
fs.mkdirSync(audioOut, { recursive: true });
const listening = [];
for (const f of jsonFiles(path.join(contentDir, "listening"))) {
  const p = readJson(f);
  const src = path.join(audioSrc, p.audioFile);
  if (!fs.existsSync(src)) errors.push(`${p.code}: audio ${p.audioFile} tidak ada`);
  else fs.copyFileSync(src, path.join(audioOut, p.audioFile));
  listening.push({
    code: p.code,
    title: p.title,
    section: p.section,
    level: p.level,
    accent: p.accent,
    seconds: p.durationSeconds,
    q: p.questions.length,
  });
  writeJson(`listening/${p.code}.json`, {
    code: p.code,
    title: p.title,
    section: p.section,
    level: p.level,
    accent: p.accent,
    audio: `audio/${p.audioFile}`,
    seconds: p.durationSeconds,
    script: p.script,
    questions: p.questions,
  });
}

// ---- Reading ----
const reading = [];
for (const f of jsonFiles(path.join(contentDir, "reading"))) {
  const p = readJson(f);
  reading.push({
    code: p.code,
    title: p.title,
    examType: p.examType,
    level: p.level,
    topic: p.topic,
    q: p.questions.length,
  });
  writeJson(`reading/${p.code}.json`, {
    code: p.code,
    title: p.title,
    examType: p.examType,
    level: p.level,
    topic: p.topic,
    paragraphs: p.paragraphs,
    questions: p.questions,
  });
}

// ---- Writing & Speaking ----
const writing = [];
for (const f of jsonFiles(path.join(contentDir, "writing"))) {
  const t = readJson(f);
  writing.push({ code: t.code, title: t.title, taskType: t.taskType, level: t.level, minutes: t.suggestedMinutes, minWords: t.minWords });
  const { sourceNotes: _s, ...rest } = t;
  writeJson(`writing/${t.code}.json`, rest);
}
const speaking = [];
for (const f of jsonFiles(path.join(contentDir, "speaking"))) {
  const s = readJson(f);
  speaking.push({ code: s.code, title: s.title, part: s.part, level: s.level, topic: s.topic });
  const { sourceNotes: _s, ...rest } = s;
  writeJson(`speaking/${s.code}.json`, rest);
}

// ---- Tryout ----
const listeningCodes = new Set(listening.map((l) => l.code));
const readingCodes = new Set(reading.map((r) => r.code));
const qCount = new Map([...listening, ...reading].map((p) => [p.code, p.q]));
const tryouts = jsonFiles(path.join(contentDir, "tryout"))
  .map(readJson)
  .map((t) => {
    const sections = [...t.sections]
      .sort((a, b) => a.order - b.order)
      .map((s) => {
        const code = s.listeningPassageCode ?? s.readingPassageCode;
        const kind = s.listeningPassageCode ? "listening" : "reading";
        if (!(kind === "listening" ? listeningCodes : readingCodes).has(code)) {
          errors.push(`${t.code}: passage ${code} tidak ada`);
        }
        return { kind, code };
      });
    return {
      code: t.code,
      title: t.title,
      kind: t.blueprint.kind,
      skill: t.blueprint.skill,
      examType: t.blueprint.examType,
      description: t.blueprint.description,
      seconds: t.blueprint.totalSeconds,
      sections,
      q: sections.reduce((n, s) => n + (qCount.get(s.code) ?? 0), 0),
    };
  });

// ---- Tabel konversi band (sama dengan prisma/seed.ts, sumber IDP) ----
const band = (rows) => rows.map(([min, max, b]) => ({ min, max, band: b }));
const listeningRows = band([[39,40,9],[37,38,8.5],[35,36,8],[32,34,7.5],[30,31,7],[26,29,6.5],[23,25,6],[18,22,5.5],[16,17,5],[13,15,4.5],[11,12,4]]);
const bandTables = {
  source: {
    LISTENING: "ielts.idp.com — Listening scores (diverifikasi 2026-10-19)",
    READING: "ielts.idp.com — Reading scores (diverifikasi 2026-10-19)",
  },
  LISTENING: { ACADEMIC: listeningRows, GENERAL_TRAINING: listeningRows },
  READING: {
    ACADEMIC: band([[39,40,9],[37,38,8.5],[35,36,8],[33,34,7.5],[30,32,7],[27,29,6.5],[23,26,6],[19,22,5.5],[15,18,5],[13,14,4.5],[10,12,4]]),
    GENERAL_TRAINING: band([[40,40,9],[39,39,8.5],[37,38,8],[36,36,7.5],[34,35,7],[32,33,6.5],[30,31,6],[27,29,5.5],[23,26,5],[19,22,4.5],[15,18,4]]),
  },
};

for (const l of lessons) if (!LEVELS.includes(l.level)) errors.push(`${l.code}: level ${l.level}`);
if (errors.length) {
  console.error("[content] GAGAL:\n  " + errors.join("\n  "));
  process.exit(1);
}

const indexSize = writeJson("index.json", {
  paths,
  modules,
  lessons,
  listening,
  reading,
  writing,
  speaking,
  tryouts,
  bandTables,
});
const qbankSize = writeJson("qbank.json", qbank);
console.log(
  `[content] ${paths.length} jalur, ${modules.length} modul, ${lessons.length} lesson, ` +
    `${qbank.length} soal lesson, ${listening.length} listening, ${reading.length} reading, ` +
    `${writing.length} writing, ${speaking.length} speaking, ${tryouts.length} tryout. ` +
    `index.json ${(indexSize / 1024).toFixed(0)} KB, qbank.json ${(qbankSize / 1024).toFixed(0)} KB.`,
);
