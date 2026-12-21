"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  QuestionContext,
  QuestionInput,
  toSubmittedValue,
  type QuizQuestionPublic,
} from "@/components/content/question-input";
import {
  checkPracticeAnswerAction,
  tagMistakeReasonAction,
} from "@/app/(app)/latihan-harian/actions";
import { getLabels } from "@/lib/content/labels";
import { useLocale, useTr } from "@/lib/i18n/locale-provider";
import { cn } from "@/lib/utils";
import type { ErrorReason } from "@prisma/client";

type CardResult = { correct: boolean; explanation: string };

/** Owns the per-card input and its own answer timer. Keyed by question code
 * in the parent so moving to the next card remounts this fresh — no effect
 * needed to reset `value`, and the timer starts once, on mount, inside an
 * effect rather than during render (see docs/DECISIONS.md D-027). */
function PracticeCard({
  question,
  result,
  pending,
  onCheck,
}: {
  question: QuizQuestionPublic;
  result: CardResult | undefined;
  pending: boolean;
  onCheck: (submittedRaw: string, timeSpentMs: number) => void;
}) {
  const tr = useTr();
  const [value, setValue] = useState("");
  const startedAt = useRef(0);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  return (
    <>
      <Card className={cn(result && (result.correct ? "border-success" : "border-destructive"))}>
        <CardHeader>
          <QuestionContext prompt={question.prompt} />
          <CardTitle className="flex items-start gap-2 text-sm font-medium">
            <span className="flex-1">{question.prompt.text}</span>
            {result ? (
              result.correct ? (
                <CheckCircle2
                  className="text-success h-4 w-4 shrink-0"
                  aria-label={tr("Benar", "Correct")}
                />
              ) : (
                <XCircle
                  className="text-destructive h-4 w-4 shrink-0"
                  aria-label={tr("Salah", "Incorrect")}
                />
              )
            ) : null}
          </CardTitle>
          {question.prompt.instructions ? (
            <p className="text-muted-foreground text-xs">{question.prompt.instructions}</p>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-2">
          <QuestionInput question={question} value={value} onChange={setValue} />
          {result ? <p className="text-muted-foreground text-sm">{result.explanation}</p> : null}
        </CardContent>
      </Card>

      {!result ? (
        <Button
          type="button"
          onClick={() => onCheck(value, Date.now() - startedAt.current)}
          disabled={!value.trim() || pending}
        >
          {pending ? tr("Memeriksa...", "Checking...") : tr("Periksa Jawaban", "Check Answer")}
        </Button>
      ) : null}
    </>
  );
}

export function PracticeSessionForm({
  questions,
  seconds,
}: {
  questions: QuizQuestionPublic[];
  /** Batas waktu sesi (mode "Lawan waktu"). */
  seconds?: number;
}) {
  const tr = useTr();
  const { locale } = useLocale();
  const errorReasonLabel = getLabels(locale).errorReason;
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, CardResult>>({});
  const [reasons, setReasons] = useState<Record<string, ErrorReason | null>>({});
  const [pending, startTransition] = useTransition();

  const current = questions[index];
  const [left, setLeft] = useState(seconds ?? 0);
  const timeUp = seconds !== undefined && left <= 0;
  const done = index >= questions.length || timeUp;

  useEffect(() => {
    if (seconds === undefined || done) return;
    const end = Date.now() + left * 1000;
    const id = setInterval(() => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))), 500);
    return () => clearInterval(id);
    // Hitungan dimulai sekali per sesi, bukan setiap detik.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, done]);

  function handleCheck(submittedRaw: string, timeSpentMs: number) {
    const submitted = toSubmittedValue(current, submittedRaw);
    startTransition(async () => {
      const result = await checkPracticeAnswerAction(current.code, submitted, timeSpentMs);
      if ("error" in result) return;
      setResults((prev) => ({ ...prev, [current.code]: result }));
    });
  }

  /** "Latihan Lagi": a fresh adaptive set — reset this session and ask the
   * server page for a newly sampled set (same URL, so ?fokus= is kept). */
  function handleRestart() {
    setIndex(0);
    setLeft(seconds ?? 0);
    setResults({});
    setReasons({});
    startTransition(() => router.refresh());
  }

  function handleReasonChange(code: string, reason: ErrorReason) {
    setReasons((prev) => ({ ...prev, [code]: reason }));
    startTransition(() => {
      void tagMistakeReasonAction(code, reason);
    });
  }

  if (done) {
    const wrongCodes = questions
      .map((q) => q.code)
      .filter((code) => results[code]?.correct === false);
    const correctCount = questions.filter((q) => results[q.code]?.correct).length;

    return (
      <div className="space-y-4">
        <Card className="border-brand-navy/20 bg-brand-navy/5">
          <CardHeader>
            <CardTitle>
              {timeUp
                ? tr("Waktu habis", "Time is up")
                : tr("Sesi latihan selesai", "Practice session complete")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-sm">
              {tr(
                `${correctCount} / ${questions.length} jawaban benar.`,
                `${correctCount} / ${questions.length} answers correct.`,
              )}
            </p>
            {wrongCodes.length > 0 ? (
              <p className="text-muted-foreground text-sm">
                {tr(
                  `${wrongCodes.length} soal ditambahkan ke Buku Kesalahan untuk direview nanti.`,
                  `${wrongCodes.length} question(s) added to your Mistake Book to review later.`,
                )}
              </p>
            ) : null}
          </CardContent>
        </Card>

        {wrongCodes.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {tr("Tandai alasan kesalahan (opsional)", "Tag why you got it wrong (optional)")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {wrongCodes.map((code) => {
                const q = questions.find((item) => item.code === code)!;
                return (
                  <div
                    key={code}
                    className="border-border space-y-1.5 border-b pb-3 last:border-0 last:pb-0"
                  >
                    <p className="text-sm">{q.prompt.text}</p>
                    <Select
                      value={reasons[code] ?? undefined}
                      onValueChange={(v) => handleReasonChange(code, v as ErrorReason)}
                    >
                      <SelectTrigger className="w-full sm:w-72">
                        <SelectValue placeholder={tr("Pilih alasan", "Choose a reason")} />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(errorReasonLabel) as ErrorReason[]).map((reason) => (
                          <SelectItem key={reason} value={reason}>
                            {errorReasonLabel[reason]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={handleRestart} disabled={pending}>
            {tr("Latihan Lagi", "Practise Again")}
          </Button>
          <Button
            render={
              <Link href="/buku-kesalahan">{tr("Buka Buku Kesalahan", "Open Mistake Book")}</Link>
            }
            variant="outline"
          />
          <Button
            render={<Link href="/dashboard">{tr("Kembali ke Beranda", "Back to Home")}</Link>}
          />
        </div>
      </div>
    );
  }

  const result = results[current.code];

  return (
    <div className="space-y-4">
      <Progress value={(index / questions.length) * 100} />
      <p className="text-muted-foreground text-sm">
        {tr("Soal", "Question")} {index + 1} / {questions.length}
        {seconds !== undefined ? (
          <span role="timer" className="ml-3 font-semibold tabular-nums">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </span>
        ) : null}
      </p>

      <PracticeCard
        key={current.code}
        question={current}
        result={result}
        pending={pending}
        onCheck={handleCheck}
      />

      {result ? (
        <Button type="button" onClick={() => setIndex((i) => i + 1)}>
          {index + 1 < questions.length
            ? tr("Lanjut", "Next")
            : tr("Lihat Ringkasan", "See Summary")}
        </Button>
      ) : null}
    </div>
  );
}
