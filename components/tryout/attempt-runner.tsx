"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BookOpenCheck, CheckCircle2, Clock, Flag, Headphones, Timer, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  QuestionInput,
  toSubmittedValue,
  type QuizQuestionPublic,
} from "@/components/content/question-input";
import {
  checkAnswerAction,
  getAttemptReviewAction,
  getAttemptStateAction,
  saveAnswerAction,
  startOrResumeAttemptAction,
  submitAttemptAction,
  toggleFlagAction,
  type AnswerFeedback,
  type AttemptMode,
  type AttemptResult,
  type AttemptReview,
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
    <div className="border-border bg-muted/40 rounded-xl border p-3">
      <audio
        ref={audioRef}
        src={src}
        preload="none"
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
        <Button type="button" onClick={handlePlay} disabled={status !== "idle"}>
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
                "Baca soalnya dulu. Seperti tes asli, audio tidak bisa dijeda atau diulang.",
                "Read the questions first. As in the real test, the audio can't be paused or replayed.",
              )
            : status === "playing"
              ? tr("Jawab soal sambil mendengarkan.", "Answer the questions as you listen.")
              : status === "ended"
                ? tr(
                    "Audio selesai. Periksa jawaban, lalu lanjut ke part berikutnya.",
                    "The audio has finished. Check your answers, then go to the next part.",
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

export type AttemptQuestionData = Omit<QuizQuestionPublic, "prompt"> & {
  prompt: { text: string; instructions?: string; group?: number; heading?: string };
  wordLimit: number | null;
};
export type AttemptSectionData = {
  order: number;
  skill: "LISTENING" | "READING";
  title: string;
  audioUrl: string | null;
  paragraphs: { label: string; text: string }[] | null;
  questions: AttemptQuestionData[];
};

type Phase = "loading" | "not-started" | "in-progress" | "completed";
type SaveStatus = "saved" | "saving" | "error";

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

type Group = { key: string; from: number; questions: AttemptQuestionData[] };

/** "Questions 1–5": nomor kelompok dari paket, atau (tes lama) deretan soal
 * dengan tipe dan petunjuk yang sama. */
export function groupQuestions(questions: AttemptQuestionData[], from: number): Group[] {
  const groups: Group[] = [];
  let last = "";
  questions.forEach((q, i) => {
    const key = q.prompt.group
      ? `g${q.prompt.group}`
      : `${q.type}|${q.prompt.instructions ?? ""}|${JSON.stringify(q.type === "MATCHING" ? q.options : "")}`;
    if (key !== last) groups.push({ key: `${key}-${i}`, from: from + i, questions: [] });
    last = key;
    groups[groups.length - 1].questions.push(q);
  });
  return groups;
}

export function AttemptRunner({
  mockTestCode,
  sections,
  latestAttemptId,
  minutes,
  backHref = "/tryout",
}: {
  mockTestCode: string;
  sections: AttemptSectionData[];
  latestAttemptId: string | null;
  minutes: number;
  /** Halaman paket bila tes ini bagian dari paket 4 skill. */
  backHref?: string;
}) {
  const tr = useTr();
  const [phase, setPhase] = useState<Phase>(latestAttemptId ? "loading" : "not-started");
  const [attemptId, setAttemptId] = useState<string | null>(latestAttemptId);
  const [mode, setMode] = useState<AttemptMode>("EXAM");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [feedback, setFeedback] = useState<Record<string, AnswerFeedback>>({});
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [active, setActive] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const deadlineRef = useRef<number | null>(null);
  const saveTimeoutsRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pendingRef = useRef<Map<string, string | string[]>>(new Map());
  const autoSubmitGuardRef = useRef(false);
  const questionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Real IELTS numbers questions continuously (1–40) across all parts.
  const ordered = useMemo(() => {
    const list = sections.slice().sort((a, b) => a.order - b.order);
    return list.map((section, i) => ({
      section,
      from: 1 + list.slice(0, i).reduce((n, s) => n + s.questions.length, 0),
    }));
  }, [sections]);
  const allQuestions = ordered.flatMap((o) => o.section.questions);

  function applyState(state: AttemptState) {
    setAttemptId(state.id);
    setMode(state.mode);
    setResult(state.result);
    if (state.status === "IN_PROGRESS") {
      const raw: Record<string, string> = {};
      for (const [code, v] of Object.entries(state.answers)) raw[code] = toRawAnswer(v);
      setAnswers(raw);
      setFeedback({});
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
    if (phase !== "in-progress" || mode !== "EXAM") return;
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
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
    // handleSubmit closes over attemptId, which only changes together with phase.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, mode, attemptId]);

  useEffect(() => {
    const timeouts = saveTimeoutsRef.current;
    return () => {
      for (const t of Object.values(timeouts)) clearTimeout(t);
    };
  }, []);

  function handleStart(nextMode: AttemptMode) {
    setStarting(true);
    setError(null);
    startOrResumeAttemptAction(mockTestCode, nextMode)
      .then((res) => {
        if ("error" in res) {
          setError(res.error);
          return;
        }
        setActive(0);
        applyState(res);
        window.scrollTo(0, 0);
      })
      .catch(() => setError(tr("Gagal memulai. Coba lagi.", "Could not start. Try again.")))
      .finally(() => setStarting(false));
  }

  async function save(code: string): Promise<void> {
    const value = pendingRef.current.get(code);
    if (value === undefined || !attemptId) return;
    setSaveStatus("saving");
    try {
      const res = await saveAnswerAction(attemptId, code, value);
      if ("error" in res) throw new Error(res.error);
      if (pendingRef.current.get(code) === value) pendingRef.current.delete(code);
      setSaveStatus(pendingRef.current.size ? "saving" : "saved");
      if (res.autoSubmitted) {
        const state = await getAttemptStateAction(attemptId);
        if (!("error" in state)) applyState(state);
      }
    } catch {
      // Koneksi putus: jawaban tetap di antrean dan dikirim lagi.
      setSaveStatus("error");
      clearTimeout(saveTimeoutsRef.current[code]);
      saveTimeoutsRef.current[code] = setTimeout(() => void save(code), 5000);
    }
  }

  function handleAnswerChange(question: AttemptQuestionData, raw: string) {
    setAnswers((prev) => ({ ...prev, [question.code]: raw }));
    if (feedback[question.code])
      setFeedback((prev) => {
        const next = { ...prev };
        delete next[question.code];
        return next;
      });
    pendingRef.current.set(question.code, toSubmittedValue(question, raw));
    clearTimeout(saveTimeoutsRef.current[question.code]);
    saveTimeoutsRef.current[question.code] = setTimeout(() => void save(question.code), 800);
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

  function handleCheck(q: AttemptQuestionData) {
    if (!attemptId) return;
    checkAnswerAction(attemptId, q.code, toSubmittedValue(q, answers[q.code] ?? "")).then((res) => {
      if ("error" in res) setError(res.error);
      else setFeedback((prev) => ({ ...prev, [q.code]: res }));
    });
  }

  async function handleSubmit() {
    if (!attemptId || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      // Kirim dulu ketikan terakhir yang belum sempat tersimpan otomatis.
      await Promise.all([...pendingRef.current.keys()].map((code) => save(code)));
      if (pendingRef.current.size > 0 && (deadlineRef.current ?? 0) > Date.now())
        throw new Error("offline");
      const res = await submitAttemptAction(attemptId);
      if ("error" in res) setError(res.error);
      else {
        applyState(res);
        window.scrollTo(0, 0);
      }
    } catch {
      autoSubmitGuardRef.current = false;
      setError(
        tr(
          "Jawaban belum terkirim karena koneksi bermasalah. Jangan tutup halaman ini; coba submit lagi.",
          "Your answers were not sent because of a connection problem. Keep this page open and submit again.",
        ),
      );
    } finally {
      setSubmitting(false);
      setConfirming(false);
    }
  }

  function goTo(sectionIndex: number, code?: string) {
    setActive(sectionIndex);
    if (code)
      setTimeout(
        () => questionRefs.current[code]?.scrollIntoView({ behavior: "smooth", block: "center" }),
        50,
      );
    else window.scrollTo({ top: 0 });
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
      <div className="space-y-4">
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="ring-brand-navy/40">
            <CardHeader>
              <Timer className="text-brand-navy h-6 w-6" aria-hidden />
              <CardTitle className="text-lg">{tr("Mode Ujian", "Exam mode")}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
                <li>
                  {tr(
                    `Timer ${minutes} menit berjalan terus, juga saat halaman ditutup.`,
                    `A ${minutes}-minute timer that keeps running even if you close the page.`,
                  )}
                </li>
                <li>
                  {tr(
                    "Kunci dan pembahasan baru muncul setelah submit.",
                    "Answers and explanations appear only after you submit.",
                  )}
                </li>
                <li>
                  {tr(
                    "Tes 40 soal menghasilkan estimasi band.",
                    "A 40-question test gives a band estimate.",
                  )}
                </li>
              </ul>
              <Button
                type="button"
                size="lg"
                className="mt-auto"
                onClick={() => handleStart("EXAM")}
                disabled={starting}
              >
                {starting ? tr("Memulai...", "Starting...") : tr("Mulai Tryout", "Start test")}
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <BookOpenCheck className="text-brand-teal h-6 w-6" aria-hidden />
              <CardTitle className="text-lg">{tr("Mode Latihan", "Practice mode")}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-sm">
                <li>{tr("Tanpa batas waktu, bisa dilanjutkan kapan saja.", "No time limit; resume any time.")}</li>
                <li>
                  {tr(
                    "Periksa jawaban per soal beserta pembahasannya.",
                    "Check each answer and read its explanation.",
                  )}
                </li>
                <li>
                  {tr(
                    "Audio bisa dijeda dan diulang; tidak ada estimasi band.",
                    "Pause and replay the audio; no band estimate.",
                  )}
                </li>
              </ul>
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="mt-auto"
                onClick={() => handleStart("PRACTICE")}
                disabled={starting}
              >
                {tr("Mulai Latihan", "Start practice")}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (phase === "completed" && result && attemptId) {
    return (
      <AttemptResultView
        attemptId={attemptId}
        mode={mode}
        result={result}
        sections={ordered}
        onRetry={handleStart}
        starting={starting}
        backHref={backHref}
      />
    );
  }

  const isAnswered = (code: string) => (answers[code] ?? "").trim().length > 0;
  const answeredCount = allQuestions.filter((q) => isAnswered(q.code)).length;
  const unanswered = allQuestions.length - answeredCount;
  const partLabel = (s: AttemptSectionData, i: number) =>
    s.skill === "LISTENING" ? `Part ${i + 1}` : `Passage ${i + 1}`;

  return (
    <div className="space-y-4">
      <div className="border-border bg-card/95 sticky top-16 z-20 space-y-2 rounded-xl border p-3 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {ordered.length > 1
              ? ordered.map(({ section }, i) => (
                  <Button
                    key={section.order}
                    type="button"
                    size="sm"
                    variant={i === active ? "default" : "outline"}
                    aria-pressed={i === active}
                    onClick={() => goTo(i)}
                  >
                    {partLabel(section, i)}
                  </Button>
                ))
              : null}
            <span className="text-muted-foreground px-1 text-sm">
              {answeredCount} / {allQuestions.length} {tr("terjawab", "answered")}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "text-xs",
                saveStatus === "error" ? "text-destructive" : "text-muted-foreground",
              )}
              role="status"
            >
              {saveStatus === "saved"
                ? tr("Tersimpan", "Saved")
                : saveStatus === "saving"
                  ? tr("Menyimpan…", "Saving…")
                  : tr("Koneksi putus, mencoba lagi…", "Offline, retrying…")}
            </span>
            {mode === "EXAM" ? (
              <span
                role="timer"
                aria-label={tr("Sisa waktu", "Time remaining")}
                className={cn(
                  "bg-muted inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-base font-semibold tabular-nums",
                  secondsLeft !== null && secondsLeft < 300 && "bg-destructive/10 text-destructive",
                )}
              >
                <Clock className="h-4 w-4" aria-hidden />
                {secondsLeft !== null ? formatTime(secondsLeft) : "--:--"}
              </span>
            ) : (
              <span className="bg-brand-teal/10 text-brand-teal rounded-full px-3 py-1 text-sm font-medium">
                {tr("Mode Latihan", "Practice mode")}
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto pt-1 pb-1">
          {ordered.flatMap(({ section, from }, si) =>
            section.questions.map((q, i) => {
              const n = from + i;
              const isFlagged = flagged.has(q.code);
              return (
                <button
                  key={q.code}
                  type="button"
                  onClick={() => goTo(si, q.code)}
                  className={cn(
                    "relative flex h-8 min-w-8 items-center justify-center rounded-md border text-xs font-medium",
                    isAnswered(q.code)
                      ? "border-brand-navy bg-brand-navy text-brand-navy-foreground"
                      : "border-border",
                    isFlagged && "border-brand-amber ring-brand-amber ring-1",
                    si !== active && "opacity-75",
                  )}
                  aria-label={
                    tr(`Ke soal ${n}`, `Go to question ${n}`) +
                    (isAnswered(q.code) ? tr(" (terjawab)", " (answered)") : "") +
                    (isFlagged ? tr(" (ditandai)", " (flagged)") : "")
                  }
                >
                  {n}
                </button>
              );
            }),
          )}
        </div>
      </div>

      {/* Semua part tetap terpasang (hanya disembunyikan) supaya audio tidak
          terputus saat berpindah part. */}
      {ordered.map(({ section, from }, si) => (
        <section
          key={section.order}
          hidden={si !== active}
          aria-label={partLabel(section, si)}
          className={cn(section.paragraphs && "lg:grid lg:grid-cols-2 lg:gap-6")}
        >
          <div
            className={cn(
              "mb-4",
              section.paragraphs &&
                "lg:sticky lg:top-48 lg:mb-0 lg:max-h-[calc(100vh-13rem)] lg:overflow-y-auto",
            )}
            {...(section.paragraphs
              ? { tabIndex: 0, role: "region", "aria-label": tr("Teks bacaan", "Reading passage") }
              : {})}
          >
            <Card>
              <CardHeader>
                <p className="text-muted-foreground text-xs font-medium">
                  {partLabel(section, si)} · {tr("Soal", "Questions")} {from}–
                  {from + section.questions.length - 1}
                </p>
                <CardTitle className="text-lg">{section.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {section.audioUrl ? (
                  mode === "EXAM" ? (
                    <ExamAudio
                      src={section.audioUrl}
                      storageKey={`tryout-audio-played:${attemptId}:${section.order}`}
                    />
                  ) : (
                    <audio src={section.audioUrl} controls preload="none" className="w-full" />
                  )
                ) : null}
                {section.paragraphs?.map((p) => (
                  <p key={p.label} className="text-base leading-7">
                    <span className="text-brand-navy mr-1 font-semibold">{p.label}</span> {p.text}
                  </p>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            {groupQuestions(section.questions, from).map((g) => {
              const first = g.questions[0];
              const shared =
                first.type === "MATCHING" &&
                g.questions.length > 1 &&
                g.questions.every((q) => JSON.stringify(q.options) === JSON.stringify(first.options));
              return (
                <Card key={g.key}>
                  <CardHeader>
                    <CardTitle className="text-sm font-semibold">
                      {tr("Soal", "Questions")} {g.from}
                      {g.questions.length > 1 ? `–${g.from + g.questions.length - 1}` : ""}
                    </CardTitle>
                    {first.prompt.instructions ? (
                      <p className="text-muted-foreground text-sm">{first.prompt.instructions}</p>
                    ) : null}
                    {shared ? (
                      <ul className="bg-muted/50 mt-2 space-y-1 rounded-lg p-3 text-sm">
                        {first.options?.map((o) => (
                          <li key={o.id}>
                            <span className="font-semibold">{o.id}</span>
                            {o.text === o.id ? "" : ` — ${o.text}`}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {first.prompt.heading ? (
                      <p className="mt-2 text-base font-semibold">{first.prompt.heading}</p>
                    ) : null}
                  </CardHeader>
                  <CardContent className="divide-border divide-y">
                    {g.questions.map((q, i) => {
                      const value = answers[q.code] ?? "";
                      const wc = countWords(value);
                      const overLimit = q.wordLimit != null && wc > q.wordLimit;
                      const fb = feedback[q.code];
                      const n = g.from + i;
                      return (
                        <div
                          key={q.code}
                          className="scroll-mt-52 space-y-2 py-3 first:pt-0 last:pb-0"
                          ref={(el) => {
                            questionRefs.current[q.code] = el;
                          }}
                        >
                          <div className="flex items-start gap-2 text-sm">
                            <span className="font-semibold tabular-nums">{n}.</span>
                            <span className="flex-1 leading-6">{q.prompt.text}</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className={cn(
                                "h-8 w-8 shrink-0",
                                flagged.has(q.code) && "text-brand-amber",
                              )}
                              onClick={() => handleToggleFlag(q.code)}
                              aria-pressed={flagged.has(q.code)}
                              aria-label={tr("Tandai untuk ditinjau", "Flag for review")}
                            >
                              <Flag className="h-4 w-4" />
                            </Button>
                          </div>
                          {shared ? (
                            <select
                              value={value}
                              onChange={(e) => handleAnswerChange(q, e.target.value)}
                              aria-label={tr(`Jawaban soal ${n}`, `Answer to question ${n}`)}
                              className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
                            >
                              <option value="">{tr("Pilih jawaban…", "Choose an answer…")}</option>
                              {q.options?.map((o) => (
                                <option key={o.id} value={o.id}>
                                  {o.text === o.id ? o.id : `${o.id} — ${o.text}`}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <QuestionInput
                              question={q}
                              value={value}
                              onChange={(v) => handleAnswerChange(q, v)}
                            />
                          )}
                          {overLimit ? (
                            <p className="text-destructive text-xs">
                              {wc} / {q.wordLimit}{" "}
                              {tr("kata — melebihi batas kata", "words — over the word limit")}
                            </p>
                          ) : null}
                          {mode === "PRACTICE" && !fb ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={!value.trim()}
                              onClick={() => handleCheck(q)}
                            >
                              {tr("Periksa", "Check")}
                            </Button>
                          ) : null}
                          {fb ? <Explanation item={fb} /> : null}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              );
            })}

            {error ? (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2">
              {si < ordered.length - 1 ? (
                <Button type="button" variant="outline" onClick={() => goTo(si + 1)}>
                  {tr("Lanjut ke", "Go to")} {partLabel(ordered[si + 1].section, si + 1)}
                </Button>
              ) : null}
              <Button type="button" onClick={() => setConfirming(true)} disabled={submitting}>
                {submitting
                  ? tr("Mengirim...", "Submitting...")
                  : tr("Selesai & Submit", "Finish & submit")}
              </Button>
            </div>
          </div>
        </section>
      ))}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tr("Kirim jawaban sekarang?", "Submit your answers now?")}</DialogTitle>
            <DialogDescription>
              {unanswered > 0
                ? tr(
                    `${unanswered} soal belum dijawab. Jawaban salah tidak mengurangi nilai, jadi sebaiknya isi semuanya.`,
                    `${unanswered} question(s) are blank. Wrong answers are not penalised, so it is worth answering them all.`,
                  )
                : tr(
                    "Semua soal sudah dijawab. Setelah dikirim, jawaban tidak bisa diubah.",
                    "All questions are answered. You can't change them after submitting.",
                  )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
              {tr("Periksa lagi", "Keep checking")}
            </Button>
            <Button type="button" onClick={() => void handleSubmit()} disabled={submitting}>
              {submitting ? tr("Mengirim...", "Submitting...") : tr("Ya, kirim", "Yes, submit")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Explanation({ item }: { item: AnswerFeedback }) {
  const tr = useTr();
  return (
    <div
      className={cn(
        "space-y-1 rounded-lg border-l-4 p-3 text-sm",
        item.correct ? "border-success bg-success/5" : "border-destructive bg-destructive/5",
      )}
    >
      <p className="flex items-center gap-1.5 font-medium">
        {item.correct ? (
          <CheckCircle2 className="text-success h-4 w-4" aria-hidden />
        ) : (
          <XCircle className="text-destructive h-4 w-4" aria-hidden />
        )}
        {item.correct ? tr("Benar", "Correct") : tr("Belum tepat", "Incorrect")} ·{" "}
        {tr("Kunci", "Answer")}: {item.expected}
      </p>
      <p>{item.explanation}</p>
      {item.evidence ? (
        <p className="text-muted-foreground italic">
          {tr("Bukti", "Evidence")}: “{item.evidence}”
        </p>
      ) : null}
    </div>
  );
}

function AttemptResultView({
  attemptId,
  mode,
  result,
  sections,
  onRetry,
  starting,
  backHref,
}: {
  attemptId: string;
  mode: AttemptMode;
  result: AttemptResult;
  sections: { section: AttemptSectionData; from: number }[];
  onRetry: (mode: AttemptMode) => void;
  starting: boolean;
  backHref: string;
}) {
  const tr = useTr();
  const [review, setReview] = useState<AttemptReview | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [loadingReview, setLoadingReview] = useState(false);
  const [onlyWrong, setOnlyWrong] = useState(true);
  // Older results may carry a band computed for a short mini mock; only a
  // full 40-question paper can be converted to a band.
  const fullTest = result.maxRawScore === FULL_TEST_QUESTIONS;
  const band = fullTest ? result.band : null;
  const pct = result.maxRawScore > 0 ? Math.round((result.rawScore / result.maxRawScore) * 100) : 0;

  function loadReview() {
    setLoadingReview(true);
    getAttemptReviewAction(attemptId)
      .then((res) => ("error" in res ? setReviewError(res.error) : setReview(res)))
      .catch(() => setReviewError(tr("Gagal memuat pembahasan.", "Could not load the review.")))
      .finally(() => setLoadingReview(false));
  }

  const itemByCode = new Map(review?.items.map((i) => [i.code, i]));

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{tr("Hasil", "Result")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
            <div className="bg-brand-navy text-brand-navy-foreground rounded-2xl px-8 py-5 text-center">
              <p className="text-xs">
                {band !== null ? tr("Estimasi band", "Estimated band") : tr("Benar", "Correct")}
              </p>
              <p className="text-4xl font-bold tabular-nums">
                {band !== null ? band.toFixed(1) : `${pct}%`}
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-3">
              <div>
                <dt className="text-muted-foreground text-xs">Raw score</dt>
                <dd className="text-xl font-semibold">
                  {result.rawScore} / {result.maxRawScore}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">
                  {tr("Persentase benar", "Percentage correct")}
                </dt>
                <dd className="text-xl font-semibold">{pct}%</dd>
              </div>
              {mode === "EXAM" ? (
                <div>
                  <dt className="text-muted-foreground text-xs">
                    {tr("Waktu dipakai", "Time used")}
                  </dt>
                  <dd className="text-xl font-semibold">
                    {Math.floor(result.timeUsedSeconds / 60)} {tr("menit", "min")}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
          <p className="text-muted-foreground text-xs">
            {mode === "PRACTICE"
              ? tr(
                  "Hasil mode latihan tidak dikonversi ke band karena dikerjakan tanpa batas waktu.",
                  "Practice results are not converted to a band because there was no time limit.",
                )
              : band !== null
                ? tr(
                    "Estimasi dari tabel konversi yang dikutip di halaman Skor IELTS — bukan skor resmi IELTS.",
                    "Estimated from the conversion table cited on the IELTS Scores page — not an official IELTS score.",
                  )
                : !fullTest
                  ? tr(
                      `Estimasi band hanya bisa dihitung dari tes lengkap ${FULL_TEST_QUESTIONS} soal. Tes ini berisi ${result.maxRawScore} soal.`,
                      `A band estimate needs a full ${FULL_TEST_QUESTIONS}-question test. This one has ${result.maxRawScore} questions.`,
                    )
                  : tr(
                      "Raw score ini di bawah cakupan tabel konversi, jadi band tidak ditebak.",
                      "This raw score is below the range of the conversion table, so no band is guessed.",
                    )}{" "}
            <Link href="/skor-ielts" className="underline">
              {tr("Cara skor dihitung", "How scores work")}
            </Link>
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {tr("Akurasi per Tipe Soal", "Accuracy by question type")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {Object.entries(result.accuracyByType).map(([type, acc]) => (
              <div key={type}>
                <p className="flex justify-between">
                  <span>{questionTypeLabel(type, tr)}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {acc.correct} / {acc.total}
                  </span>
                </p>
                <div className="bg-muted mt-1 h-1.5 overflow-hidden rounded-full">
                  <div
                    className="bg-brand-teal h-full"
                    style={{ width: `${(acc.correct / Math.max(1, acc.total)) * 100}%` }}
                  />
                </div>
              </div>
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
      </div>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">
            {tr("Pembahasan", "Answers and explanations")}
          </CardTitle>
          {review ? (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={onlyWrong}
                onChange={(e) => setOnlyWrong(e.target.checked)}
              />
              {tr("Hanya yang salah", "Incorrect only")}
            </label>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-6">
          {!review ? (
            <Button type="button" variant="outline" onClick={loadReview} disabled={loadingReview}>
              {loadingReview
                ? tr("Memuat...", "Loading...")
                : tr("Lihat pembahasan semua soal", "Show all explanations")}
            </Button>
          ) : null}
          {reviewError ? (
            <p role="alert" className="text-destructive text-sm">
              {reviewError}
            </p>
          ) : null}
          {review
            ? sections.map(({ section, from }) => {
                const transcript = review.transcripts.find((t) => t.order === section.order);
                const rows = section.questions
                  .map((q, i) => ({ q, n: from + i, item: itemByCode.get(q.code) }))
                  .filter((r) => r.item && (!onlyWrong || !r.item.correct));
                return (
                  <section key={section.order} className="space-y-3">
                    <h3 className="font-semibold">{section.title}</h3>
                    {transcript ? (
                      <details className="border-border rounded-lg border p-3 text-sm">
                        <summary className="cursor-pointer font-medium">
                          {tr("Audio dan transkrip", "Audio and transcript")}
                        </summary>
                        {section.audioUrl ? (
                          <audio src={section.audioUrl} controls preload="none" className="mt-3 w-full" />
                        ) : null}
                        <div className="mt-3 space-y-2">
                          {transcript.turns.map((t, i) => (
                            <p key={i}>
                              <span className="font-medium">{t.speaker}:</span> {t.text}
                            </p>
                          ))}
                        </div>
                      </details>
                    ) : section.paragraphs ? (
                      <details className="border-border rounded-lg border p-3 text-sm">
                        <summary className="cursor-pointer font-medium">
                          {tr("Teks bacaan", "Reading passage")}
                        </summary>
                        <div className="mt-3 space-y-3">
                          {section.paragraphs.map((p) => (
                            <p key={p.label} className="leading-6">
                              <span className="font-semibold">{p.label}</span> {p.text}
                            </p>
                          ))}
                        </div>
                      </details>
                    ) : null}
                    {rows.length === 0 ? (
                      <p className="text-success text-sm">
                        {tr("Semua benar di bagian ini.", "All correct in this part.")}
                      </p>
                    ) : (
                      rows.map(({ q, n, item }) => (
                        <div key={q.code} className="space-y-1 text-sm">
                          <p>
                            <span className="font-semibold">{n}.</span> {q.prompt.text}
                          </p>
                          <p className="text-muted-foreground">
                            {tr("Jawaban Anda", "Your answer")}: {item!.submitted || "—"}
                          </p>
                          <Explanation item={item!} />
                        </div>
                      ))
                    )}
                  </section>
                );
              })
            : null}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button render={<Link href={backHref} />}>
          {backHref === "/tryout"
            ? tr("Kembali ke Tryout", "Back to Tryout")
            : tr("Kembali ke paket", "Back to the pack")}
        </Button>
        <Button type="button" onClick={() => onRetry("EXAM")} disabled={starting} variant="outline">
          {starting ? tr("Memulai...", "Starting...") : tr("Coba Lagi", "Try again")}
        </Button>
        <Button
          type="button"
          onClick={() => onRetry("PRACTICE")}
          disabled={starting}
          variant="outline"
        >
          {tr("Ulangi sebagai latihan", "Redo as practice")}
        </Button>
      </div>
    </div>
  );
}
