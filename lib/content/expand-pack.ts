import type { PackFile, PackGroup } from "./pack-schema";
import type {
  ListeningPassageFile,
  MockTestFile,
  QuestionContent,
  ReadingPassageFile,
} from "./schema";

// Hanya impor tipe: berkas ini juga dijalankan oleh skrip konten Android,
// yang tidak memasang zod.

export const packTiers = [
  "FOUNDATION",
  "PRE_INTERMEDIATE",
  "INTERMEDIATE",
  "UPPER_INTERMEDIATE",
  "ADVANCED",
  "EXPERT",
] as const;
export type PackTier = (typeof packTiers)[number];

/** `sourceType` untuk soal/passage yang hanya boleh muncul di paket tryout. */
export const MOCK_SOURCE = "mock";

export const LISTENING_SECONDS = 32 * 60;
export const READING_SECONDS = 60 * 60;
export const WRITING_SECONDS = 60 * 60;

function expandQuestions(
  prefix: string,
  groups: PackGroup[],
  topic: string,
  difficulty: number,
): QuestionContent[] {
  let n = 0;
  return groups.flatMap((g, gi) =>
    g.items.map((it) => {
      n += 1;
      const options = it.options ?? g.options;
      return {
        code: `${prefix}-Q${n}`,
        type: g.type,
        difficulty,
        prompt: {
          text: it.q,
          instructions: g.instructions,
          group: gi + 1,
          ...(g.heading ? { heading: g.heading } : {}),
        },
        ...(options ? { options: options.map(([id, text]) => ({ id, text })) } : {}),
        answerKey: it.key,
        ...(it.alt?.length ? { acceptedAnswers: it.alt } : {}),
        explanation: it.ex,
        evidence: it.ev,
        ...(g.limit ? { wordLimit: g.limit } : {}),
        topics: [topic],
        sourceType: MOCK_SOURCE,
      } satisfies QuestionContent;
    }),
  );
}

export type ExpandedPack = {
  pack: PackFile;
  listeningPassages: ListeningPassageFile[];
  readingPassages: ReadingPassageFile[];
  mockTests: MockTestFile[];
  listeningTestCode: string;
  readingTestCode: string;
};

export function expandPack(pack: PackFile, audioSeconds: Record<string, number>): ExpandedPack {
  const id = `P${pack.code.slice(-2)}`;
  const difficulty = Math.min(5, packTiers.indexOf(pack.tier) + 1);
  const note = "Naskah dan soal orisinal bergaya IELTS; bukan soal resmi IELTS.";
  const listeningPassages = pack.listening.map((s, i): ListeningPassageFile => {
    const code = `${id}-L${i + 1}`;
    const words = s.script.reduce((sum, [, t]) => sum + t.split(/\s+/).length, 0);
    return {
      code,
      title: s.title,
      section: `SECTION_${i + 1}` as ListeningPassageFile["section"],
      level: pack.level,
      accent: "American (synthesized)",
      difficulty,
      audioFile: `paket/${code.toLowerCase()}.mp3`,
      durationSeconds: audioSeconds[code] ?? Math.round(words / 2.5),
      script: s.script.map(([speaker, text]) => ({ speaker, text })),
      sourceNotes: note,
      questions: expandQuestions(code, s.groups, s.topic, difficulty),
    };
  });
  const readingPassages = pack.reading.map((p, i): ReadingPassageFile => {
    const code = `${id}-R${i + 1}`;
    return {
      code,
      title: p.title,
      examType: "ACADEMIC",
      level: pack.level,
      topic: p.topic,
      paragraphs: p.paragraphs.map((text, k) => ({ label: String.fromCharCode(65 + k), text })),
      sourceNotes: note,
      questions: expandQuestions(code, p.groups, p.topic, difficulty),
    };
  });
  const listeningTestCode = `${id}-LISTENING`;
  const readingTestCode = `${id}-READING`;
  const mockTests: MockTestFile[] = [
    {
      code: listeningTestCode,
      title: `${pack.title} — Listening`,
      blueprint: {
        code: `${listeningTestCode}-BP`,
        title: `${pack.title} — Listening`,
        examType: "ACADEMIC",
        kind: "FULL_MOCK",
        skill: "LISTENING",
        description: "4 part, 40 soal. Setiap rekaman diputar satu kali.",
        totalSeconds: LISTENING_SECONDS,
      },
      sections: listeningPassages.map((p, i) => ({ order: i + 1, listeningPassageCode: p.code })),
    },
    {
      code: readingTestCode,
      title: `${pack.title} — Reading`,
      blueprint: {
        code: `${readingTestCode}-BP`,
        title: `${pack.title} — Reading`,
        examType: "ACADEMIC",
        kind: "FULL_MOCK",
        skill: "READING",
        description: "3 passage Academic, 40 soal, 60 menit.",
        totalSeconds: READING_SECONDS,
      },
      sections: readingPassages.map((p, i) => ({ order: i + 1, readingPassageCode: p.code })),
    },
  ];
  return { pack, listeningPassages, readingPassages, mockTests, listeningTestCode, readingTestCode };
}
