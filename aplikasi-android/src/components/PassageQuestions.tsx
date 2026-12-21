import { gradeRaw } from "../lib/grade";
import type { Question } from "../lib/types";
import { GroupHeader } from "./GroupHeader";
import { QuestionView } from "./Question";

/** Semua soal sebuah passage dalam satu daftar (Listening/Reading/Tryout). */
export function PassageQuestions({
  questions,
  answers,
  onChange,
  checked,
  hideFeedback,
  startNumber = 1,
}: {
  questions: Question[];
  answers: Record<string, string>;
  onChange: (code: string, v: string) => void;
  checked: boolean;
  hideFeedback?: boolean;
  startNumber?: number;
}) {
  return (
    <div class="space-y-3">
      {questions.map((q, i) => (
        <div key={q.code}>
          <GroupHeader questions={questions} index={i} startNumber={startNumber} />
        <div id={`q-${q.code}`} class="card p-4">
          <QuestionView
            q={q}
            number={startNumber + i}
            value={answers[q.code] ?? ""}
            onChange={(v) => onChange(q.code, v)}
            state={{ checked, correct: checked ? gradeRaw(q, answers[q.code] ?? "") : undefined }}
            hideFeedback={hideFeedback}
            grouped={q.prompt.group !== undefined}
          />
          {checked && !hideFeedback && !(answers[q.code] ?? "").trim() ? <p class="mt-2 text-xs font-semibold text-bad">Tidak dijawab</p> : null}
        </div>
        </div>
      ))}
    </div>
  );
}

export function scoreOf(questions: Question[], answers: Record<string, string>) {
  return questions.filter((q) => gradeRaw(q, answers[q.code] ?? "")).length;
}
