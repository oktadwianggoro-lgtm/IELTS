import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import { gradeRaw } from "../lib/grade";
import { formatClock } from "../lib/logic";
import { haptic } from "../lib/native";
import type { Question } from "../lib/types";
import { IconX } from "./icons";
import { QuestionView } from "./Question";
import { Button, ProgressBar } from "./ui";

export type QuizResult = { q: Question; raw: string; correct: boolean };

/**
 * Mode belajar: satu soal per layar, "Periksa" → umpan balik → "Lanjut".
 * `onAnswer` dipanggil sekali per soal saat diperiksa (untuk dicatat).
 */
export function QuizRunner({
  questions,
  onAnswer,
  onFinish,
  onQuit,
  header,
  showFeedback = true,
  seconds,
}: {
  questions: Question[];
  onAnswer?: (r: QuizResult) => void;
  onFinish: (results: QuizResult[]) => void;
  onQuit?: () => void;
  header?: ComponentChildren;
  /** false = langsung lanjut tanpa pembahasan (mis. tes penempatan). */
  showFeedback?: boolean;
  /** Batas waktu sesi; habis = langsung ke hasil. */
  seconds?: number;
}) {
  const [i, setI] = useState(0);
  const [raw, setRaw] = useState("");
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState<QuizResult[]>([]);
  const [deadline] = useState(() => (seconds ? Date.now() + seconds * 1000 : null));
  const [left, setLeft] = useState(seconds ?? 0);
  useEffect(() => {
    if (!deadline) return;
    const id = setInterval(() => setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))), 500);
    return () => clearInterval(id);
  }, [deadline]);
  useEffect(() => {
    if (deadline && left === 0) onFinish(results);
  }, [left === 0]);
  const q = questions[i];
  if (!q) return null;
  const last = i === questions.length - 1;
  const correct = checked ? results[results.length - 1]?.correct : undefined;

  function check() {
    if (!raw.trim() || checked) return;
    const r = { q, raw, correct: gradeRaw(q, raw) };
    onAnswer?.(r);
    if (showFeedback) haptic(r.correct ? "ok" : "bad");
    else haptic("tap");
    const next = [...results, r];
    setResults(next);
    if (showFeedback) setChecked(true);
    else advance(next);
  }
  function advance(all = results) {
    if (last) {
      onFinish(all);
      return;
    }
    setI(i + 1);
    setRaw("");
    setChecked(false);
    window.scrollTo(0, 0);
  }

  return (
    <div class="pb-safe flex min-h-dvh flex-col">
      <div class="pt-safe sticky top-0 z-30 bg-paper/95 backdrop-blur-md">
        <div class="mx-auto flex h-14 max-w-xl items-center gap-3 px-3">
          {onQuit ? (
            <button type="button" onClick={onQuit} aria-label="Keluar" class="press grid h-10 w-10 place-items-center rounded-full text-muted active:bg-black/5">
              <IconX size={22} />
            </button>
          ) : null}
          <div class="flex-1">
            <ProgressBar value={i + (checked ? 1 : 0)} max={questions.length} color="var(--color-gold)" h={10} />
          </div>
          {deadline ? <span class={left < 60 ? "text-sm font-bold tabular-nums text-bad" : "text-sm font-bold tabular-nums text-ox"}>{formatClock(left)}</span> : null}
          <span class="w-12 text-right text-sm font-semibold tabular-nums text-muted">
            {i + 1}/{questions.length}
          </span>
        </div>
      </div>
      <div class="fade-in mx-auto w-full max-w-xl flex-1 px-4 pb-32 pt-2" key={q.code}>
        {header}
        <div class="card p-4">
          <QuestionView q={q} value={raw} onChange={setRaw} state={{ checked, correct }} onEnter={check} />
        </div>
      </div>
      <div class="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/95 backdrop-blur-md">
        <div class="mx-auto max-w-xl p-3">
          {!checked ? (
            <Button block size="lg" disabled={!raw.trim()} onClick={check}>
              {showFeedback ? "Periksa" : last ? "Selesai" : "Lanjut"}
            </Button>
          ) : (
            <Button block size="lg" variant={correct ? "primary" : "gold"} onClick={() => advance()}>
              {last ? "Lihat hasil" : "Lanjut"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Layar hasil akhir kuis. */
export function QuizSummary({
  results,
  title,
  children,
  actions,
}: {
  results: QuizResult[];
  title: string;
  children?: ComponentChildren;
  actions: ComponentChildren;
}) {
  const score = results.filter((r) => r.correct).length;
  const pct = results.length ? Math.round((score / results.length) * 100) : 0;
  const msg = pct >= 90 ? "Luar biasa!" : pct >= 70 ? "Bagus sekali!" : pct >= 50 ? "Terus berlatih!" : "Jangan menyerah!";
  return (
    <div class="pt-safe pb-safe mx-auto flex min-h-dvh max-w-xl flex-col px-5">
      <div class="flex flex-1 flex-col items-center justify-center py-10 text-center">
        <div class="pop grid h-32 w-32 place-items-center rounded-full bg-ox text-white shadow-[var(--shadow-lift)]">
          <div>
            <div class="font-serif text-4xl font-bold">{pct}%</div>
            <div class="text-xs text-white/70">
              {score} dari {results.length}
            </div>
          </div>
        </div>
        <p class="mt-5 font-serif text-2xl font-bold text-ox">{msg}</p>
        <p class="mt-1 text-sm text-muted">{title}</p>
        {children}
      </div>
      <div class="space-y-2 pb-4">{actions}</div>
    </div>
  );
}
