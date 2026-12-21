import { z } from "zod";
import { packTiers } from "./expand-pack";
import { pedagogicalLevels } from "./schema";

/**
 * Paket tryout lengkap (4 skill) — satu file JSON per paket di content/paket/.
 * Soal ditulis per kelompok ("Questions 1–5") seperti kertas ujian, lalu
 * `expandPack()` (expand-pack.ts) mengubahnya menjadi passage/soal/mock test biasa sehingga mesin
 * tryout, penilaian, dan Buku Kesalahan yang sudah ada dipakai apa adanya.
 * Panduan penulisan: docs/PANDUAN-PAKET-TRYOUT.md.
 */
const groupTypes = [
  "MULTIPLE_CHOICE",
  "GAP_FILL",
  "SUMMARY_COMPLETION",
  "SHORT_ANSWER",
  "MATCHING",
  "TRUE_FALSE_NOT_GIVEN",
  "YES_NO_NOT_GIVEN",
] as const;
const optionPair = z.tuple([z.string().min(1), z.string().min(1)]);

const itemSchema = z.strictObject({
  q: z.string().min(3),
  key: z.string().min(1),
  alt: z.array(z.string().min(1)).optional(),
  options: z.array(optionPair).min(3).optional(),
  ex: z.string().min(20),
  ev: z.string().min(5),
});

export const packGroupSchema = z
  .strictObject({
    type: z.enum(groupTypes),
    instructions: z.string().min(10),
    heading: z.string().optional(),
    limit: z.number().int().min(1).max(3).optional(),
    options: z.array(optionPair).min(3).optional(),
    items: z.array(itemSchema).min(1),
  })
  .superRefine((g, ctx) => {
    const bad = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });
    const text = ["GAP_FILL", "SUMMARY_COMPLETION", "SHORT_ANSWER"].includes(g.type);
    if (text && !g.limit) bad(["limit"], "Kelompok isian butuh limit kata");
    g.items.forEach((it, i) => {
      if (g.type === "MULTIPLE_CHOICE" || g.type === "MATCHING") {
        const opts = it.options ?? g.options;
        if (!opts) return bad(["items", i], "Butuh options");
        if (!opts.some(([id]) => id === it.key))
          bad(["items", i, "key"], `Kunci "${it.key}" tidak ada di options`);
        if (new Set(opts.map(([id]) => id)).size !== opts.length)
          bad(["items", i, "options"], "ID opsi ganda");
      }
      if (g.type === "TRUE_FALSE_NOT_GIVEN" && !["TRUE", "FALSE", "NOT GIVEN"].includes(it.key))
        bad(["items", i, "key"], "Kunci harus TRUE/FALSE/NOT GIVEN");
      if (g.type === "YES_NO_NOT_GIVEN" && !["YES", "NO", "NOT GIVEN"].includes(it.key))
        bad(["items", i, "key"], "Kunci harus YES/NO/NOT GIVEN");
      if ((g.type === "GAP_FILL" || g.type === "SUMMARY_COMPLETION") && !it.q.includes("____"))
        bad(["items", i, "q"], "Soal isian harus memuat ____");
      if (g.limit)
        for (const a of [it.key, ...(it.alt ?? [])])
          if (a.trim().split(/\s+/).length > g.limit)
            bad(["items", i], `"${a}" melebihi batas ${g.limit} kata`);
    });
  });

const chartSeries = z.strictObject({
  name: z.string().min(1),
  values: z.array(z.number()).min(1),
});
export const packVisualSchema = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("table"),
    title: z.string().min(3),
    headers: z.array(z.string().min(1)).min(2),
    rows: z.array(z.array(z.string())).min(2),
  }),
  z.strictObject({
    type: z.enum(["bar", "line"]),
    title: z.string().min(3),
    unit: z.string().min(1),
    categories: z.array(z.string().min(1)).min(2),
    series: z.array(chartSeries).min(1).max(5),
  }),
  z.strictObject({
    type: z.literal("pie"),
    title: z.string().min(3),
    unit: z.string().min(1),
    charts: z
      .array(
        z.strictObject({
          title: z.string().min(1),
          slices: z.array(z.tuple([z.string().min(1), z.number().positive()])).min(2),
        }),
      )
      .min(1)
      .max(3),
  }),
  z.strictObject({
    type: z.literal("process"),
    title: z.string().min(3),
    steps: z.array(z.string().min(3)).min(5).max(12),
    cyclical: z.boolean().optional(),
  }),
  z.strictObject({
    type: z.literal("map"),
    title: z.string().min(3),
    /** Kanvas 100 (lebar) x 70 (tinggi); utara di atas. */
    maps: z
      .array(
        z.strictObject({
          title: z.string().min(1),
          features: z
            .array(
              z.strictObject({
                label: z.string().min(1),
                kind: z.enum(["building", "green", "water", "road", "path", "parking", "open"]),
                x: z.number().min(0).max(100),
                y: z.number().min(0).max(70),
                w: z.number().positive().max(100),
                h: z.number().positive().max(70),
              }),
            )
            .min(3),
        }),
      )
      .min(1)
      .max(2),
  }),
]);
export type PackVisual = z.infer<typeof packVisualSchema>;

const writingTask = {
  title: z.string().min(3),
  prompt: z.string().min(40),
  sampleAnswer: z.string().min(700),
  sampleNotes: z.string().min(60),
};
export const packWritingSchema = z.strictObject({
  task1: z.strictObject({ ...writingTask, visual: packVisualSchema }),
  task2: z.strictObject({ ...writingTask, essayType: z.string().min(3) }),
});
export type PackWriting = z.infer<typeof packWritingSchema>;

export const packSpeakingSchema = z.strictObject({
  part1: z.strictObject({
    topics: z
      .array(
        z.strictObject({ topic: z.string().min(3), questions: z.array(z.string().min(8)).min(4) }),
      )
      .min(2),
    modelAnswer: z.string().min(200),
  }),
  part2: z.strictObject({
    promptText: z.string().min(10),
    points: z.array(z.string().min(3)).min(3).max(4),
    modelAnswer: z.string().min(900),
  }),
  part3: z.strictObject({
    topic: z.string().min(3),
    questions: z.array(z.string().min(15)).min(5),
    modelAnswer: z.string().min(300),
  }),
});
export type PackSpeaking = z.infer<typeof packSpeakingSchema>;

export const packFileSchema = z.strictObject({
  code: z.string().regex(/^PAKET-\d\d$/),
  order: z.number().int().min(1),
  title: z.string().min(3),
  description: z.string().min(20),
  tier: z.enum(packTiers),
  targetBand: z.string().min(3),
  level: z.enum(pedagogicalLevels),
  listening: z
    .array(
      z.strictObject({
        title: z.string().min(3),
        topic: z.string().min(1),
        /** Jenis suara per pembicara: "m" (pria) atau "f" (wanita). */
        voices: z.record(z.string(), z.enum(["m", "f"])),
        script: z.array(z.tuple([z.string().min(1), z.string().min(1)])).min(1),
        groups: z.array(packGroupSchema).min(1),
      }),
    )
    .length(4),
  reading: z
    .array(
      z.strictObject({
        title: z.string().min(3),
        topic: z.string().min(1),
        paragraphs: z.array(z.string().min(150)).min(5),
        groups: z.array(packGroupSchema).min(2),
      }),
    )
    .length(3),
  writing: packWritingSchema,
  speaking: packSpeakingSchema,
});
export type PackFile = z.infer<typeof packFileSchema>;
export type PackGroup = z.infer<typeof packGroupSchema>;

export * from "./expand-pack";
