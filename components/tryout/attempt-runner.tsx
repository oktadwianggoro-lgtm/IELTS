"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Flag, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  QuestionInput,
  toSubmittedValue,
  type QuizQuestionPublic,
} from "@/components/content/question-input";
import {
  getAttemptStateAction,
  saveAnswerAction,
  startOrResumeAttemptAction,
  submitAttemptAction,
  toggleFlagAction,
  type AttemptResult,
  type AttemptState,
} from "@/app/(app)/tryout/[mockTestCode]/actions";
import { cn } from "@/lib/utils";
import { countWords } from "@/lib/content/word-count";
import { useTr } from "@/lib/i18n/locale-provider";
import type { Tr } from "@/lib/i18n/tr";

import { FULL_TEST_QUESTIONS } from "@/lib/scoring/full-test";

function questionTypeLabel(type: string, tr: Tr): string {
  const labels: Record<string, [string, string]> = {
    MULTIPLE_CHOICE: ["Pilihan ganda", "Multiple choice"],
    GAP_FILL: ["Isian (completion)", "Gap fill / completion"],
    MATCHING: ["Mencocokkan (matching)", "Matching"],
    ORDERING: ["Mengurutkan", "Ordering"],
    SHORT_ANSWER: ["Jawaban singkat", "Short answer"],
    TRUE_FALSE_NOT_GIVEN: ["True / False / Not Given", "True / False / Not Given"],
    YES_NO_NOT_GIVEN: ["Yes / No / Not Given", "Yes / No / Not Given"],
    SENTENCE_TRANSFORMATION: ["Transformasi kalimat", "Sentence transformation"],
    ERROR_CORRECTION: ["Koreksi kesalahan", "Error correction"],
    SUMMARY_COMPLETION: ["Melengkapi ringkasan", "Summary completion"],
  };
  const pair = labels[type];
  return pair ? tr(pair[0], pair[1]) : type;
}

/**
 * Exam-mode audio: like the real IELTS Listening test it plays once only —
 * no controls, no seeking, no replay. "Already played" survives a reload
 * (localStorage, per attempt + section) so refreshing can't buy a replay.
 */
function ExamAudio({ src, storageKey }: { src: string; storageKey: string }) {
  const tr = useTr();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [status, setStatus] = useState<"idle" | "playing" | "ended" | "error">(() => {
    try {
      return localStorage.getItem(storageKey) ? "ended" : "idle";
    } catch {
      return "idle";
    }
  });

  function markPlayed() {
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      // Storage blocked: play-once still holds for this page view.
    }
  }

  function handlePlay() {
    const audio = audioRef.current;
    if (!audio || status !== "idle") return;
    audio
      .play()
      .then(() => {
        markPlayed();
        setStatus("playing");
      })
      .catch(() => setStatus("error"));
  }

  return (
    <div className="border-border bg-muted/40 space-y-2 rounded-md border p-3">
      <audio
        ref={audioRef}
        src={src}
        preload="auto"
        onEnded={() => setStatus("ended")}
        // Block seeking via media keys / devtools-free UI: snap back.
        onSeeking={(e) => {
          const el = e.currentTarget;
          if (
            status === "playing" &&
            Math.abs(el.currentTime - (el.dataset.t ? Number(el.dataset.t) : 0)) > 1
          ) {
            el.currentTime = Number(el.dataset.t ?? 0);
          }
        }}
        onTimeUpdate={(e) => {
          e.currentTarget.dataset.t = String(e.currentTarget.currentTime);
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" onClick={handlePlay} disabled={status !== "idle"}>
          <Headphones aria-hidden />
          {status === "idle"
            ? tr("Putar audio (hanya sekali)", "Play audio (once only)")
            : status === "playing"
              ? tr("Audio sedang diputar…", "Audio playing…")
              : status === "ended"
                ? tr("Audio sudah diputar", "Audio already played")
                : tr("Audio gagal diputar", "Audio failed to play")}
        </Button>
        <p className="text-muted-foreground text-xs" aria-live="polite">
          {status === "idle"
            ? tr(
                "Seperti tes asli: audio diputar satu kali tanpa jeda atau putar ulang.",
                "As in the real test: the audio plays once, with no pause or replay.",
              )
            : status === "playing"
              ? tr("Jawab soal sambil mendengarkan.", "Answer the questions as you listen.")
              : status === "ended"
                ? tr(
                    "Audio selesai. Periksa kembali jawaban Anda sebelum submit.",
                    "The audio has finished. Check your answers before submitting.",
                  )
                : tr(
                    "Browser memblokir pemutaran. Muat ulang halaman lalu coba lagi.",
                    "Your browser blocked playback. Reload the page and try again.",
                  )}
        </p>
      </div>
    </div>
  );
}

export type AttemptQuestionData = QuizQuestionPublic & { wordLimit: number | null };
export type AttemptSectionData = {
  order: number;
  skill: "LISTENING" | "READING";
  title: string;
  audioUrl: string | null;
  paragraphs: { label: string; text: string }[] | null;
  questions: AttemptQuestionData[];
};

type Phase = "loading" | "not-started" | "in-progress" | "completed";

function formatTime(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = m.toString().padStart(2, "0");
  const ss = sec.toString().padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function toRawAnswer(value: string | string[]): string {
  return Array.isArray(value) ? value.join(", ") : value;
}

export function AttemptRunner({
  mockTestCode,
  sections,
  latestAttemptId,
}: {
  mockTestCode: string;
  sections: AttemptSectionData[];
  latestAttemptId: string | null;
}) {
  const tr = useTr();
  const [phase, setPhase] = useState<Phase>(latestAttemptId ? "loading" : "not-started");
  const [attemptId, setAttemptId] = useState<string | null>(latestAttemptId);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deadlineRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const saveTimeoutsRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const autoSubmitGuardRef = useRef(false);
  const questionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const allQuestions = sections.flatMap((s) => s.questions);

  function applyState(state: AttemptState) {
    setAttemptId(state.id);
    setResult(state.result);
    if (state.status === "IN_PROGRESS") {
      const raw: Record<string, string> = {};
      for (const [code, v] of Object.entries(state.answers)) raw[code] = toRawAnswer(v);
      setAnswers(raw);
      setFlagged(new Set(state.flaggedQuestionCodes));
      deadlineRef.current = new Date(state.deadlineAt).getTime();
      autoSubmitGuardRef.current = false;
      setPhase("in-progress");
    } else {
      setPhase("completed");
    }
  }

  useEffect(() => {
    if (!latestAttemptId) return;
    getAttemptStateAction(latestAttemptId).then((res) => {
      if ("error" in res) {
        setPhase("not-started");
        return;
      }
      applyState(res);
    });
    // Only ever runs for the attempt id this component mounted with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase !== "in-progress") {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    function tick() {
      const deadline = deadlineRef.current;
      if (deadline === null) return;
      const left = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= 0 && !autoSubmitGuardRef.current) {
        autoSubmitGuardRef.current = true;
        void handleSubmit();
      }
    }
    tick();
    intervalRef.current = setInterval(tick, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // handleSubmit is stable enough for this purpose (closes over attemptId
    // via state, re-created each render, but the interval is torn down and
    // recreated whenever `phase` changes anyway).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => {
    const timeouts = saveTimeoutsRef.current;
    return () => {
      for (const t of Object.values(timeouts)) clearTimeout(t);
    };
  }, []);

  function handleStart() {
    setStarting(true);
    setError(null);
    startOrResumeAttemptAction(mockTestCode)
      .then((res) => {
        if ("error" in res) {
          setError(res.error);
          return;
        }
        applyState(res);
      })
      .finally(() => setStarting(false));
  }

  function handleAnswerChange(question: AttemptQuestionData, raw: string) {
    setAnswers((prev) => ({ ...prev, [question.code]: raw }));
    if (!attemptId) return;
    if (saveTimeoutsRef.current[question.code]) {
      clearTimeout(saveTimeoutsRef.current[question.code]);
    }
    saveTimeoutsRef.current[question.code] = setTimeout(() => {
      const value = toSubmittedValue(question, raw);
      saveAnswerAction(attemptId, question.code, value).then((res) => {
        if ("ok" in res && res.autoSubmitted) {
          void refreshAfterAutoSubmit();
        }
      });
    }, 800);
  }

  function refreshAfterAutoSubmit() {
    if (!attemptId) return;
    getAttemptStateAction(attemptId).then((res) => {
      if (!("error" in res)) applyState(res);
    });
  }

  function handleToggleFlag(code: string) {
    if (!attemptId) return;
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
    void toggleFlagAction(attemptId, code);
  }

  function handleSubmit() {
    if (!attemptId || submitting) return Promise.resolve();
    setSubmitting(true);
    return submitAttemptAction(attemptId)
      .then((res) => {
        if ("error" in res) {
          setError(res.error);
          return;
        }
        applyState(res);
      })
      .finally(() => setSubmitting(false));
  }

  function scrollToQuestion(code: string) {
    questionRefs.current[code]?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  if (phase === "loading") {
    return (
      <Card>
        <CardContent className="text-muted-foreground py-6 text-center text-sm">
          {tr("Memuat attempt...", "Loading attempt...")}
        </CardContent>
      </Card>
    );
  }

  if (phase === "not-started") {
    return (
      <Card>
        <CardContent className="space-y-3 py-6 text-center">
          <p className="text-muted-foreground text-sm">
            {tr(
              "Mode ujian: timer berjalan terus tanpa jeda, auto-submit saat waktu habis, dan jawaban tidak bisa diperiksa satu per satu sebelum selesai.",
              "Exam mode: the timer runs continuously without pausing, auto-submits when time is up, and answers can't be checked one by one before you finish.",
            )}
          </p>
          {error ? (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
          <Button type="button" onClick={handleStart} disabled={starting}>
            {starting ? tr("Memulai...", "Starting...") : tr("Mulai Tryout", "Start test")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (phase === "completed" && result) {
    return <AttemptResultView result={result} onRetry={handleStart} starting={starting} />;
  }

  // Real IELTS numbers questions continuously (1–40) across all parts.
  const orderedSections = sections.slice().sort((a, b) => a.order - b.order);
  const numberByCode = new Map(
    orderedSections.flatMap((s) => s.questions).map((q, i) => [q.code, i + 1] as const),
  );

  const answeredCount = allQuestions.filter(
    (q) => (answers[q.code] ?? "").trim().length > 0,
  ).length;

  return (
    <div className="space-y-4">
      <div className="border-border bg-card flex flex-wrap items-center justify-between gap-2 rounded-md border p-2">
        <span className="text-muted-foreground text-sm">
          {answeredCount} / {allQuestions.length} {tr("terjawab", "answered")}
        </span>
        <div className="flex flex-wrap gap-1">
          {allQuestions.map((q, i) => {
            const answeredThis = (answers[q.code] ?? "").trim().length > 0;
            const isFlagged = flagged.has(q.code);
            return (
              <button
                key={q.code}
                type="button"
                onClick={() => scrollToQuestion(q.code)}
                className={cn(
                  "relative flex h-7 w-7 items-center justify-center rounded border text-xs",
                  answeredThis ? "border-brand-navy bg-brand-navy/10" : "border-border",
                  isFlagged && "border-brand-amber",
                )}
                aria-label={
                  tr(`Ke soal ${i + 1}`, `Go to question ${i + 1}`) +
                  (isFlagged ? tr(" (ditandai)", " (flagged)") : "")
                }
              >
                {i + 1}
                {isFlagged ? (
                  <Flag className="text-brand-amber absolute -top-1 -right-1 h-3 w-3" aria-hidden />
                ) : null}
              </button>
            );
          })}
        </div>
        <span
          role="timer"
          aria-label={tr("Sisa waktu", "Time remaining")}
          className={cn(
            "text-sm font-medium tabular-nums",
            secondsLeft !== null && secondsLeft < 120 && "text-destructive",
          )}
        >
          {secondsLeft !== null ? formatTime(secondsLeft) : "--:--"}
        </span>
      </div>

      {orderedSections.map((section) => (
        <div key={section.order} className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{section.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {section.audioUrl ? (
                <ExamAudio
                  src={section.audioUrl}
                  storageKey={`tryout-audio-played:${attemptId}:${section.order}`}
                />
              ) : null}
              {section.paragraphs
                ? section.paragraphs.map((p) => (
                    <p key={p.label} className="leading-relaxed">
                      <span className="font-medium">{p.label}.</span> {p.text}
                    </p>
                  ))
                : null}
            </CardContent>
          </Card>

          {section.questions.map((q) => {
            const number = numberByCode.get(q.code) ?? 0;
            const value = answers[q.code] ?? "";
            const wc = countWords(value);
            const overLimit = q.wordLimit != null && wc > q.wordLimit;
            return (
              <Card
                key={q.code}
                ref={(el) => {
                  questionRefs.current[q.code] = el;
                }}
              >
                <CardHeader>
                  <CardTitle className="flex items-start gap-2 text-sm font-medium">
                    <span>{number}.</span>
                    <span className="flex-1">
                      {q.prompt.text}
                      {q.wordLimit ? (
                        <span className="text-muted-foreground font-normal">
                          {" "}
                          ({tr("maks.", "max.")} {q.wordLimit} {tr("kata", "words")})
                        </span>
                      ) : null}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={cn("h-6 w-6 shrink-0", flagged.has(q.code) && "text-brand-amber")}
                      onClick={() => handleToggleFlag(q.code)}
                      aria-label={tr("Tandai untuk ditinjau", "Flag for review")}
                    >
                      <Flag className="h-4 w-4" />
                    </Button>
                  </CardTitle>
                  {q.prompt.instructions ? (
                    <p className="text-muted-foreground text-xs">{q.prompt.instructions}</p>
                  ) : null}
                </CardHeader>
                <CardContent className="space-y-2">
                  <QuestionInput
                    question={q}
                    value={value}
                    onChange={(v) => handleAnswerChange(q, v)}
                  />
                  {q.wordLimit ? (
                    <p
                      className={cn(
                        "text-xs",
                        overLimit ? "text-destructive" : "text-muted-foreground",
                      )}
                    >
                      {wc} / {q.wordLimit} {tr("kata", "words")}
                      {overLimit ? tr(" — melebihi batas kata", " — over the word limit") : ""}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ))}

      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
      <Button type="button" onClick={() => void handleSubmit()} disabled={submitting}>
        {submitting
          ? tr("Mengirim...", "Submitting...")
          : tr("Selesai & Submit", "Finish & submit")}
      </Button>
    </div>
  );
}

function AttemptResultView({
  result,
  onRetry,
  starting,
}: {
  result: AttemptResult;
  onRetry: () => void;
  starting: boolean;
}) {
  const tr = useTr();
  // Older results may carry a band computed for a short mini mock; only a
  // full 40-question paper can be converted to a band.
  const fullTest = result.maxRawScore === FULL_TEST_QUESTIONS;
  const band = fullTest ? result.band : null;
  const pct = result.maxRawScore > 0 ? Math.round((result.rawScore / result.maxRawScore) * 100) : 0;
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{tr("Hasil", "Result")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <p className="text-muted-foreground text-xs">Raw score</p>
              <p className="text-xl font-semibold">
                {result.rawScore} / {result.maxRawScore}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">
                {tr("Persentase benar", "Percentage correct")}
              </p>
              <p className="text-xl font-semibold">{pct}%</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">
                {tr("Estimasi band", "Estimated band")}
              </p>
              <p className="text-xl font-semibold">{band ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">{tr("Waktu dipakai", "Time used")}</p>
              <p className="text-xl font-semibold">
                {Math.floor(result.timeUsedSeconds / 60)} {tr("menit", "min")}
              </p>
            </div>
          </div>
          {band !== null ? (
            <p className="text-muted-foreground text-xs">
              {tr(
                "Estimasi band berdasarkan tabel konversi yang diverifikasi",
                "Band estimate based on a verified conversion table",
              )}{" "}
              (
              {result.bandSourceUrl ? (
                <a
                  href={result.bandSourceUrl}
                  className="underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  {tr("sumber", "source")}
                </a>
              ) : (
                tr("sumber", "source")
              )}
              ) — {tr("bukan skor resmi IELTS.", "not an official IELTS score.")}
            </p>
          ) : !fullTest ? (
            <p className="text-muted-foreground text-xs">
              {tr(
                `Estimasi band hanya bisa dihitung dari tes lengkap ${FULL_TEST_QUESTIONS} soal (seperti tes Listening/Reading asli). Tes ini berisi ${result.maxRawScore} soal, jadi yang ditampilkan adalah raw score dan persentase.`,
                `A band estimate needs a full ${FULL_TEST_QUESTIONS}-question test (like the real Listening/Reading paper). This test has ${result.maxRawScore} questions, so only the raw score and percentage are shown.`,
              )}
            </p>
          ) : (
            <p className="text-muted-foreground text-xs">
              {tr(
                "Raw score ini di luar cakupan tabel konversi yang diverifikasi, jadi estimasi band tidak ditampilkan — lihat raw score di atas.",
                "This raw score is outside the range of the verified conversion table, so no band estimate is shown — see the raw score above.",
              )}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {tr("Akurasi per Tipe Soal", "Accuracy by question type")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          {Object.entries(result.accuracyByType).map(([type, acc]) => (
            <p key={type} className="flex justify-between">
              <span>{questionTypeLabel(type, tr)}</span>
              <span className="text-muted-foreground">
                {acc.correct} / {acc.total}
              </span>
            </p>
          ))}
        </CardContent>
      </Card>

      {result.weakTopics.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {tr("Topik yang Perlu Diperkuat", "Topics to strengthen")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            {result.weakTopics.map((t) => (
              <p key={t.topic} className="flex justify-between">
                <span>{t.topic}</span>
                <span className="text-muted-foreground">
                  {tr(`${t.wrongCount}x salah`, `${t.wrongCount} wrong`)}
                </span>
              </p>
            ))}
            <p className="text-muted-foreground mt-2 text-xs">
              {tr(
                "Soal yang salah sudah masuk ke Buku Kesalahan untuk direview.",
                "Questions you got wrong have been added to your Mistake Book for review.",
              )}
            </p>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex gap-2">
        <Button type="button" onClick={onRetry} disabled={starting} variant="outline">
          {starting ? tr("Memulai...", "Starting...") : tr("Coba Lagi", "Try again")}
        </Button>
        <Button render={<Link href="/tryout" />}>
          {tr("Kembali ke Tryout", "Back to Tryout")}
        </Button>
      </div>
    </div>
  );
}
