import { useMemo, useState } from "preact/hooks";
import { IconRepeat } from "../components/icons";
import { QuizRunner, QuizSummary, type QuizResult } from "../components/QuizRunner";
import { Button, ErrorBox, Skeleton, useAsync } from "../components/ui";
import { getQbank } from "../lib/data";
import { SKILL_LABEL } from "../lib/labels";
import { generatePracticeSet, LEVEL_ORDER, shuffle } from "../lib/logic";
import { navigate } from "../lib/router";
import { getState, recordAnswer, reviewMistake, skillAccuracy, type State } from "../lib/store";
import type { BankQuestion, Level, Skill } from "../lib/types";

const SET_SIZE = 10;
const CORE_SKILLS: Skill[] = ["GRAMMAR", "VOCABULARY", "LISTENING", "READING", "WRITING", "SPEAKING", "PRONUNCIATION", "TEST_STRATEGY"];

/** Level yang pantas dilatih: level lesson yang sudah selesai + level hasil
 * tes penempatan ±1. Belum ada data → Starter & A1. */
function allowedLevels(s: State, bank: BankQuestion[]): Set<Level> {
  const out = new Set<Level>();
  const byLesson = new Map(bank.map((q) => [q.lesson, q.level]));
  for (const [code, l] of Object.entries(s.lessons)) if (l.done && byLesson.has(code)) out.add(byLesson.get(code)!);
  if (s.diagnostic) {
    const i = LEVEL_ORDER.indexOf(s.diagnostic.level);
    for (const j of [i - 1, i, i + 1]) if (LEVEL_ORDER[j]) out.add(LEVEL_ORDER[j]);
  }
  if (out.size === 0) {
    out.add("STARTER");
    out.add("A1");
  }
  return out;
}

export function buildDailySet(s: State, bank: BankQuestion[]): BankQuestion[] {
  const now = Date.now();
  const levels = allowedLevels(s, bank);
  const due = new Set(Object.values(s.mistakes).filter((m) => m.src === "lesson" && m.next <= now).map((m) => m.code));
  const pool = shuffle(bank.filter((q) => levels.has(q.level) || due.has(q.code)));

  const acc = skillAccuracy(s);
  const practiced = CORE_SKILLS.filter((k) => (acc[k]?.n ?? 0) >= 3);
  const weak = [
    // Skill yang belum pernah dilatih dulu, lalu yang akurasinya paling rendah.
    ...CORE_SKILLS.filter((k) => !practiced.includes(k)),
    ...practiced.sort((a, b) => acc[a]!.pct - acc[b]!.pct),
  ].slice(0, 3);
  const recentLessons = new Set(
    Object.entries(s.lessons)
      .filter(([, l]) => l.done)
      .sort((a, b) => b[1].at - a[1].at)
      .slice(0, 5)
      .map(([c]) => c),
  );
  const chosen = generatePracticeSet({
    candidates: pool.map((q) => ({ code: q.code, skill: q.skill, lesson: q.lesson })),
    weakSkillsAscending: weak,
    recentLessons,
    dueReview: due,
    size: SET_SIZE,
  });
  const byCode = new Map(bank.map((q) => [q.code, q]));
  return shuffle(chosen.map((c) => byCode.get(c.code)!));
}

export default function DailyPractice() {
  const { data: bank, error } = useAsync(getQbank, "qbank");
  const [round, setRound] = useState(0);
  const [results, setResults] = useState<QuizResult[] | null>(null);
  const set = useMemo(() => (bank ? buildDailySet(getState(), bank) : null), [bank, round]);

  if (error) return <div class="pt-safe p-4"><ErrorBox message={error} /></div>;
  if (!set) return <div class="pt-safe mx-auto max-w-xl px-4 pt-20"><Skeleton /></div>;

  if (results) {
    const bySkill = new Map<Skill, { c: number; n: number }>();
    for (const r of results) {
      const k = (r.q as BankQuestion).skill;
      const e = bySkill.get(k) ?? { c: 0, n: 0 };
      e.n++;
      if (r.correct) e.c++;
      bySkill.set(k, e);
    }
    return (
      <QuizSummary
        results={results}
        title="Latihan Harian"
        actions={
          <>
            <Button block size="lg" onClick={() => { setResults(null); setRound(round + 1); }}>
              <IconRepeat size={18} /> 10 soal lagi
            </Button>
            <Button block size="lg" variant="outline" onClick={() => navigate("/", { replace: true })}>
              Selesai
            </Button>
          </>
        }
      >
        <div class="mt-5 w-full space-y-2">
          {[...bySkill.entries()].map(([k, v]) => (
            <div key={k} class="flex items-center justify-between rounded-2xl bg-surface px-4 py-2.5 text-sm shadow-[var(--shadow-card)]">
              <span class="font-medium text-ink">{SKILL_LABEL[k]}</span>
              <span class="font-semibold tabular-nums text-ox">
                {v.c}/{v.n}
              </span>
            </div>
          ))}
        </div>
      </QuizSummary>
    );
  }

  return (
    <QuizRunner
      key={round}
      questions={set}
      onQuit={() => history.back()}
      onAnswer={(r) => {
        const q = r.q as BankQuestion;
        const m = getState().mistakes[q.code];
        // Soal Buku Kesalahan yang muncul di sini dihitung sebagai review.
        if (m && m.next <= Date.now()) reviewMistake(q.code, r.correct ? 4 : 1, r.raw);
        recordAnswer({ code: q.code, skill: q.skill, correct: r.correct, submitted: r.raw, src: "lesson", ref: q.lesson });
      }}
      onFinish={setResults}
    />
  );
}
