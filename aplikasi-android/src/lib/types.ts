// Bentuk data hasil scripts/build-content.mjs (sumber: ../content, skema di
// ../lib/content/schema.ts aplikasi web).

export type Level = "STARTER" | "A1" | "A2" | "B1" | "B2" | "C1_ENRICHMENT";
export type Skill =
  | "LISTENING"
  | "READING"
  | "WRITING"
  | "SPEAKING"
  | "GRAMMAR"
  | "VOCABULARY"
  | "PRONUNCIATION"
  | "TEST_STRATEGY";
export type ExamType = "ACADEMIC" | "GENERAL_TRAINING";

export type Option = { id: string; text: string };

export type Question = {
  code: string;
  type: string;
  skill?: Skill;
  level?: Level;
  difficulty?: number;
  prompt: { text: string; instructions?: string; context?: string };
  options?: Option[];
  answerKey: string | string[];
  acceptedAnswers?: string[];
  explanation: string;
  evidence?: string;
  wordLimit?: number;
  topics?: string[];
};

/** Soal di qbank.json: skill/level sudah diisi dari lesson-nya. */
export type BankQuestion = Question & { skill: Skill; level: Level; lesson: string };

export type PathInfo = { code: string; title: string; description: string; order: number };
export type ModuleInfo = {
  code: string;
  pathCode: string;
  title: string;
  description: string;
  level: Level;
  skill: Skill;
  order: number;
};
export type LessonInfo = {
  code: string;
  moduleCode: string;
  pathCode: string;
  title: string;
  level: Level;
  skill: Skill;
  minutes: number;
  order: number;
  q: number;
};
export type ListeningInfo = {
  code: string;
  title: string;
  section: string;
  level: Level;
  accent: string;
  seconds: number;
  q: number;
};
export type ReadingInfo = {
  code: string;
  title: string;
  examType: ExamType;
  level: Level;
  topic: string;
  q: number;
};
export type WritingInfo = {
  code: string;
  title: string;
  taskType: "TASK1_ACADEMIC" | "TASK1_GENERAL_TRAINING" | "TASK2";
  level: Level;
  minutes: number;
  minWords: number;
};
export type SpeakingInfo = {
  code: string;
  title: string;
  part: "PART1" | "PART2" | "PART3";
  level: Level;
  topic: string;
};
export type TryoutInfo = {
  code: string;
  title: string;
  kind: "SECTION_TEST" | "MINI_MOCK" | "FULL_MOCK";
  skill: "LISTENING" | "READING";
  examType: ExamType;
  description: string;
  seconds: number;
  sections: { kind: "listening" | "reading"; code: string }[];
  q: number;
};
export type BandRow = { min: number; max: number; band: number };

export type ContentIndex = {
  paths: PathInfo[];
  modules: ModuleInfo[];
  lessons: LessonInfo[];
  listening: ListeningInfo[];
  reading: ReadingInfo[];
  writing: WritingInfo[];
  speaking: SpeakingInfo[];
  tryouts: TryoutInfo[];
  bandTables: {
    source: Record<"LISTENING" | "READING", string>;
    LISTENING: Record<ExamType, BandRow[]>;
    READING: Record<ExamType, BandRow[]>;
  };
};

export type LessonContent = {
  explanationId: string;
  coreConcept: string;
  examples: { correct: string; incorrect?: string; reason: string }[];
  realWorldExample?: string;
  ieltsExample?: string;
  tables?: { title: string; headers: string[]; rows: string[][] }[];
  commonMistakes: { mistake: string; correction: string; note?: string }[];
  strategy: string;
  guidedPractice: { prompt: string; hint?: string }[];
  independentPractice: { prompt: string; hint?: string }[];
  summary: string;
  checklist: string[];
  applicationTask?: string;
};
export type LessonFile = {
  code: string;
  moduleCode: string;
  title: string;
  level: Level;
  skill: Skill;
  minutes: number;
  objectives: string[];
  content: LessonContent;
  questions: Question[];
};
export type ListeningFile = {
  code: string;
  title: string;
  section: string;
  level: Level;
  accent: string;
  audio: string;
  seconds: number;
  script: { speaker: string; text: string }[];
  questions: Question[];
};
export type ReadingFile = {
  code: string;
  title: string;
  examType: ExamType;
  level: Level;
  topic: string;
  paragraphs: { label: string; text: string }[];
  questions: Question[];
};
export type WritingFile = {
  code: string;
  title: string;
  taskType: WritingInfo["taskType"];
  level: Level;
  prompt: string;
  visualData?: { type: "table"; headers: string[]; rows: string[][] };
  minWords: number;
  suggestedMinutes: number;
  sampleAnswer: string;
  checklistItems: string[];
};
export type SpeakingFile = {
  code: string;
  title: string;
  part: SpeakingInfo["part"];
  level: Level;
  topic: string;
  promptText: string;
  cueCardPoints?: string[];
  followUpQuestions: string[];
  prepSeconds: number;
  responseSeconds: number;
  modelAnswer: string;
  checklistItems: string[];
};
