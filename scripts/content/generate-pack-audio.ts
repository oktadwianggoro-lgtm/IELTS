/**
 * Audio Listening untuk paket tryout (content/paket/*.json), dibuat offline
 * dengan suara Windows SAPI + ffmpeg bawaan proyek. Satu MP3 per part.
 *
 *   npx tsx scripts/content/generate-pack-audio.ts [01 02 …]
 *
 * Hanya bagian yang naskah/suaranya berubah yang dibuat ulang (sidik naskah di
 * content/paket/audio/naskah.json); durasi asli ditulis ke durasi.json.
 */
import { execFile, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { path as ffmpeg } from "@ffmpeg-installer/ffmpeg";
import { packFileSchema, packTiers, type PackFile } from "../../lib/content/pack-schema";

const run = promisify(execFile);
const dir = path.resolve("content/paket");
const outDir = path.resolve("public/audio/listening/paket");
const metaDir = path.join(dir, "audio");
const VOICE = { m: "Microsoft David Desktop", f: "Microsoft Zira Desktop" };
/** Pembicara ke-2 dan ke-3 dengan jenis suara sama dibedakan lewat nada. */
const PITCH = ["+0%", "-14%", "+14%"];
/** Tempo naik sedikit seiring tingkat paket. */
const RATE = ["-18%", "-14%", "-10%", "-6%", "-2%", "+2%"];

const xml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function ssml(pack: PackFile, part: PackFile["listening"][number]): string {
  const used = { m: 0, f: 0 };
  const cast = new Map<string, { voice: string; pitch: string }>();
  for (const [speaker] of part.script) {
    if (cast.has(speaker)) continue;
    const sex = part.voices[speaker] ?? "f";
    cast.set(speaker, { voice: VOICE[sex], pitch: PITCH[used[sex]++ % PITCH.length] });
  }
  const rate = RATE[packTiers.indexOf(pack.tier)];
  const body = part.script
    .map(([speaker, text]) => {
      const c = cast.get(speaker)!;
      return `<voice name="${c.voice}"><prosody rate="${rate}" pitch="${c.pitch}">${xml(text)}</prosody></voice><break time="350ms"/>`;
    })
    .join("");
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><break time="700ms"/>${body}</speak>`;
}

const readJson = <T>(f: string, fallback: T): T =>
  existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as T) : fallback;

function seconds(file: string): number {
  const { stderr } = spawnSync(ffmpeg, ["-i", file], { encoding: "utf8" });
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(stderr);
  if (!m) throw new Error(`Durasi tidak terbaca: ${file}`);
  return Math.round(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
}

async function main() {
  const only = process.argv.slice(2);
  mkdirSync(outDir, { recursive: true });
  mkdirSync(metaDir, { recursive: true });
  const hashFile = path.join(metaDir, "naskah.json");
  const hashes = readJson<Record<string, string>>(hashFile, {});
  const work = mkdtempSync(path.join(tmpdir(), "paket-audio-"));
  const jobs: { code: string; wav: string; ssml: string; hash: string; mp3: string }[] = [];
  for (const file of readdirSync(dir).filter((f) => /^paket-\d\d\.json$/.test(f))) {
    const nn = file.slice(6, 8);
    if (only.length && !only.includes(nn)) continue;
    const pack = packFileSchema.parse(JSON.parse(readFileSync(path.join(dir, file), "utf8")));
    pack.listening.forEach((part, i) => {
      const code = `P${nn}-L${i + 1}`;
      const text = ssml(pack, part);
      const hash = createHash("sha256").update(text).digest("hex").slice(0, 16);
      const mp3 = path.join(outDir, `${code.toLowerCase()}.mp3`);
      if (hashes[code] !== hash || !existsSync(mp3))
        jobs.push({ code, wav: path.join(work, `${code}.wav`), ssml: text, hash, mp3 });
    });
  }
  const workers = Math.min(jobs.length, Math.max(2, Math.floor(cpus().length / 2)));
  console.log(`${jobs.length} bagian dibuat dengan ${workers} pekerja`);
  let next = 0;
  await Promise.all(
    Array.from({ length: workers }, async (_, w) => {
      while (next < jobs.length) {
        const job = jobs[next++];
        const list = path.join(work, `kerja-${w}.json`);
        writeFileSync(list, JSON.stringify([{ wav: job.wav, ssml: job.ssml }]), "utf8");
        await run("powershell", [
          "-NoProfile",
          // Hanya untuk proses ini, sama seperti Jalankan-Aplikasi.bat.
          "-ExecutionPolicy",
          "Bypass",
          "-File",
          path.resolve("scripts/content/speak-pack-part.ps1"),
          "-Jobs",
          list,
        ]);
        await run(ffmpeg, [
          "-y", "-loglevel", "error", "-i", job.wav,
          "-ac", "1", "-ar", "22050", "-codec:a", "libmp3lame", "-b:a", "24k", job.mp3,
        ]);
        rmSync(job.wav);
        hashes[job.code] = job.hash;
      }
    }),
  );
  rmSync(work, { recursive: true });
  const sorted = Object.fromEntries(Object.entries(hashes).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(hashFile, JSON.stringify(sorted, null, 2) + "\n");
  const durations = Object.fromEntries(
    readdirSync(outDir)
      .filter((f) => /^p\d\d-l\d\.mp3$/.test(f))
      .sort()
      .map((f) => [f.slice(0, 6).toUpperCase(), seconds(path.join(outDir, f))]),
  );
  writeFileSync(path.join(metaDir, "durasi.json"), JSON.stringify(durations, null, 2) + "\n");
  console.log(`${Object.keys(durations).length} berkas audio tercatat`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
