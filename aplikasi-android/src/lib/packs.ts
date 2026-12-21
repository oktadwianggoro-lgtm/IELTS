import { calculateOverallBand } from "../../../lib/scoring/overall-band";
import type { State } from "./store";
import type { PackInfo, PackTier } from "./types";

export const TIER_LABEL: Record<PackTier, string> = {
  FOUNDATION: "Foundation",
  PRE_INTERMEDIATE: "Pre-Intermediate",
  INTERMEDIATE: "Intermediate",
  UPPER_INTERMEDIATE: "Upper-Intermediate",
  ADVANCED: "Advanced",
  EXPERT: "Expert",
};
export const TIERS = Object.keys(TIER_LABEL) as PackTier[];

export type PackSkill = "LISTENING" | "READING" | "WRITING" | "SPEAKING";
export type SkillStatus = { state: "none" | "running" | "done"; band: number | null; note: string | null; at: number };
export type PackProgress = Record<PackSkill, SkillStatus> & { overall: number | null; done: number };

/** Hasil ujian terakhir per skill. Mode latihan tidak menjadi band. */
export function packProgress(s: State, p: PackInfo): PackProgress {
  const test = (code: string): SkillStatus => {
    const last = s.tryouts.filter((t) => t.code === code && t.mode !== "PRACTICE").at(-1);
    const running = s.tryoutRun?.code === code;
    return {
      state: running ? "running" : last ? "done" : "none",
      band: last?.band ?? null,
      note: last ? `${last.raw}/${last.total}` : null,
      at: last?.at ?? 0,
    };
  };
  const self = (skill: "WRITING" | "SPEAKING"): SkillStatus => {
    const mine = s.packs.filter((a) => a.pack === p.code && a.skill === skill);
    const last = mine.at(-1);
    const rated = mine.filter((a) => a.band !== null).at(-1);
    return {
      state: !last ? "none" : last.at === null ? "running" : "done",
      band: rated?.band ?? null,
      note: rated ? "penilaian diri" : last?.at ? "belum dinilai" : null,
      at: last?.at ?? 0,
    };
  };
  const r = { LISTENING: test(p.listening), READING: test(p.reading), WRITING: self("WRITING"), SPEAKING: self("SPEAKING") };
  const list = Object.values(r);
  const bands = list.map((x) => x.band);
  return {
    ...r,
    done: list.filter((x) => x.state === "done").length,
    overall: bands.every((b) => b !== null) ? calculateOverallBand(bands as [number, number, number, number]) : null,
  };
}

/** Band terbaru per skill dari semua paket dan tes penuh. */
export function latestBands(s: State, packs: PackInfo[]): Record<PackSkill, number | null> {
  const out = { LISTENING: null, READING: null, WRITING: null, SPEAKING: null } as Record<PackSkill, number | null>;
  const when = { LISTENING: 0, READING: 0, WRITING: 0, SPEAKING: 0 };
  for (const p of packs) {
    const r = packProgress(s, p);
    for (const k of Object.keys(out) as PackSkill[])
      if (r[k].band !== null && r[k].at >= when[k]) {
        out[k] = r[k].band;
        when[k] = r[k].at;
      }
  }
  return out;
}
