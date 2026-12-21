"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RichText } from "@/components/content/rich-text";
import { ModeChooser } from "@/components/tryout/mode-chooser";
import { SaveNote, SelfRating, type Scores } from "@/components/tryout/self-rating";
import { useLatestSaver } from "@/components/tryout/use-latest-saver";
import { TaskVisual } from "@/components/tryout/task-visual";
import {
  finishPackAttemptAction,
  ratePackAttemptAction,
  savePackWritingAction,
  startPackAttemptAction,
  type PackAttemptState,
  type PackMode,
  type WritingModels,
} from "@/app/(app)/tryout/paket/[code]/actions";
import { countWords } from "@/lib/content/word-count";
import { WRITING_CRITERIA, writingSelfBand } from "@/lib/scoring/self-assessment";
import { useTr } from "@/lib/i18n/locale-provider";
import { cn } from "@/lib/utils";

type TaskKey = "task1" | "task2";
type Texts = Record<TaskKey, string>;
export type WritingTaskPublic = { title: string; prompt: string; visualHtml: string | null };
const MIN_WORDS: Record<TaskKey, number> = { task1: 150, task2: 250 };
const MINUTES: Record<TaskKey, number> = { task1: 20, task2: 40 };
const TASKS: TaskKey[] = ["task1", "task2"];

function clock(total: number) {
  const s = Math.max(0, total);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Salinan lokal menyelamatkan ketikan yang belum sempat terkirim ke server
 * (koneksi putus, browser tertutup). Yang lebih baru yang dipakai. */
const draftKey = (id: string) => `paket-writing:${id}`;
function restore(state: PackAttemptState): Texts {
  const server = { task1: state.data.task1 ?? "", task2: state.data.task2 ?? "" };
  if (state.status !== "IN_PROGRESS") return server;
  try {
    const raw = localStorage.getItem(draftKey(state.id));
    const local = raw ? (JSON.parse(raw) as Texts & { at: string }) : null;
    if (local && (!state.data.savedAt || local.at > state.data.savedAt))
      return { task1: local.task1 ?? "", task2: local.task2 ?? "" };
  } catch {
    // Penyimpanan lokal diblokir atau rusak: pakai data server.
  }
  return server;
}

export function WritingExam({
  packageCode,
  tasks,
  initialState,
  initialModels,
}: {
  packageCode: string;
  tasks: Record<TaskKey, WritingTaskPublic>;
  initialState: PackAttemptState | null;
  initialModels: WritingModels | null;
}) {
  const tr = useTr();
  const [state, setState] = useState(initialState);
  const [models, setModels] = useState(initialModels);
  const [texts, setTexts] = useState<Texts>({
    task1: initialState?.data.task1 ?? "",
    task2: initialState?.data.task2 ?? "",
  });
  const [active, setActive] = useState<TaskKey>("task1");
  const [left, setLeft] = useState<number | null>(null);
  const [saved, setSaved] = useState<"saved" | "saving" | "error">("saved");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<TaskKey, Scores>>({
    task1: initialState?.selfCriteria?.task1 ?? {},
    task2: initialState?.selfCriteria?.task2 ?? {},
  });
  const rating = useLatestSaver(async (v: { id: string; all: Record<TaskKey, Scores> }) => {
    return !("error" in (await ratePackAttemptAction(v.id, v.all)));
  });
  const textsRef = useRef(texts);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishing = useRef(false);
  const inProgress = state?.status === "IN_PROGRESS";

  useEffect(() => {
    if (!initialState) return;
    const t = restore(initialState);
    textsRef.current = t;
    // Draf lokal hanya bisa dibaca setelah hidrasi di browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTexts(t);
    // Hanya saat halaman dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!inProgress || !state?.deadlineAt) return;
    const deadline = new Date(state.deadlineAt).getTime();
    const tick = () => {
      const s = Math.round((deadline - Date.now()) / 1000);
      setLeft(Math.max(0, s));
      if (s <= 0 && !finishing.current) void finish();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
    // finish membaca nilai terbaru lewat ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inProgress, state?.deadlineAt]);

  async function start(mode: PackMode) {
    setBusy(true);
    setError(null);
    try {
      const res = await startPackAttemptAction(packageCode, "WRITING", mode);
      if ("error" in res) return setError(res.error);
      const t = restore(res);
      textsRef.current = t;
      setTexts(t);
      setScores({ task1: {}, task2: {} });
      setModels(null);
      setActive("task1");
      finishing.current = false;
      setState(res);
      window.scrollTo(0, 0);
    } catch {
      setError(tr("Gagal memulai. Periksa koneksi.", "Could not start. Check your connection."));
    } finally {
      setBusy(false);
    }
  }

  async function save(id: string) {
    setSaved("saving");
    const sent = textsRef.current;
    try {
      const res = await savePackWritingAction(id, sent);
      if ("error" in res) throw new Error(res.error);
      setSaved(sent === textsRef.current ? "saved" : "saving");
    } catch {
      setSaved("error");
      saveTimer.current = setTimeout(() => void save(id), 5000);
    }
  }

  function edit(value: string) {
    if (!state) return;
    const next = { ...textsRef.current, [active]: value };
    textsRef.current = next;
    setTexts(next);
    setSaved("saving");
    try {
      localStorage.setItem(
        draftKey(state.id),
        JSON.stringify({ ...next, at: new Date().toISOString() }),
      );
    } catch {
      // Tetap tersimpan ke server.
    }
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void save(state.id), 1200);
  }

  async function finish() {
    if (!state || finishing.current) return;
    finishing.current = true;
    setBusy(true);
    setError(null);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    try {
      const res = await finishPackAttemptAction(state.id, textsRef.current);
      if ("error" in res) {
        finishing.current = false;
        return setError(res.error);
      }
      try {
        localStorage.removeItem(draftKey(state.id));
      } catch {
        // Abaikan.
      }
      setTexts({ task1: res.state.data.task1 ?? "", task2: res.state.data.task2 ?? "" });
      setModels(res.models as WritingModels);
      setState(res.state);
      window.scrollTo(0, 0);
    } catch {
      finishing.current = false;
      setError(
        tr(
          "Belum terkirim karena koneksi bermasalah. Tulisan Anda aman di perangkat ini; coba lagi.",
          "Not sent because of a connection problem. Your writing is safe on this device; try again.",
        ),
      );
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  function rate(task: TaskKey, next: Scores) {
    if (!state) return;
    const all = { ...scores, [task]: next };
    setScores(all);
    void rating.save({ id: state.id, all });
  }

  const alert = error ? (
    <p role="alert" className="text-destructive text-sm">
      {error}
    </p>
  ) : null;

  if (!state) {
    return (
      <div className="space-y-4">
        {alert}
        <ModeChooser
          busy={busy}
          onStart={start}
          examLabel={tr("Mulai Writing", "Start Writing")}
          examNote={tr(
            "60 menit untuk Task 1 dan Task 2. Contoh jawaban muncul setelah selesai.",
            "60 minutes for Task 1 and Task 2. Model answers appear when you finish.",
          )}
          practiceNote={tr(
            "Tanpa timer; tulisan tersimpan dan bisa dilanjutkan kapan saja.",
            "No timer; your writing is saved and you can continue any time.",
          )}
        />
      </div>
    );
  }

  if (!inProgress) {
    const band = writingSelfBand(scores.task1, scores.task2);
    return (
      <div className="space-y-4">
        {alert}
        <Card>
          <CardHeader>
            <CardTitle>{tr("Nilai tulisan Anda sendiri", "Assess your own writing")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              {band === null
                ? tr(
                    "Bandingkan dengan contoh jawaban, lalu pilih band untuk setiap kriteria di kedua task.",
                    "Compare with the model answer, then choose a band for each criterion in both tasks.",
                  )
                : tr("Penilaian diri Writing: ", "Self-assessed Writing: ")}
              {band === null ? null : (
                <strong className="text-lg tabular-nums">Band {band.toFixed(1)}</strong>
              )}
            </p>
            <SaveNote status={rating.status} />
            <p className="text-muted-foreground text-xs">
              {tr(
                "Aplikasi ini tidak menilai tulisan secara otomatis. Task 2 berbobot dua kali Task 1. Untuk hasil yang lebih andal, minta guru menilai dengan kriteria yang sama.",
                "This app does not grade writing automatically. Task 2 counts twice as much as Task 1. For a more reliable result, ask a teacher to use the same criteria.",
              )}{" "}
              <Link className="underline" href="/skor-ielts#writing">
                {tr("Lihat contoh Band 5–9", "See Band 5–9 examples")}
              </Link>
            </p>
          </CardContent>
        </Card>
        {TASKS.map((t) => (
          <Card key={t}>
            <CardHeader>
              <CardTitle>{t === "task1" ? "Writing Task 1" : "Writing Task 2"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <details className="text-sm">
                <summary className="cursor-pointer font-medium">{tr("Soal", "Task")}</summary>
                <div className="mt-2 space-y-3">
                  <p className="whitespace-pre-line">{tasks[t].prompt}</p>
                  {tasks[t].visualHtml ? <TaskVisual html={tasks[t].visualHtml} /> : null}
                </div>
              </details>
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">
                    {tr("Tulisan Anda", "Your answer")} · {countWords(texts[t])}{" "}
                    {tr("kata", "words")}
                  </h3>
                  <p className="border-border rounded-lg border p-3 text-sm leading-6 whitespace-pre-line">
                    {texts[t].trim() || tr("(kosong)", "(blank)")}
                  </p>
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">
                    {tr("Contoh jawaban", "Model answer")} ·{" "}
                    {countWords(models?.[t].sampleAnswer ?? "")} {tr("kata", "words")}
                  </h3>
                  <p className="border-border bg-muted/40 rounded-lg border p-3 text-sm leading-6 whitespace-pre-line">
                    {models?.[t].sampleAnswer}
                  </p>
                  {models ? (
                    <div className="text-sm">
                      <RichText text={models[t].sampleNotes} />
                    </div>
                  ) : null}
                </div>
              </div>
              <SelfRating
                part={t}
                criteria={WRITING_CRITERIA}
                scores={scores[t]}
                onChange={(next) => rate(t, next)}
              />
            </CardContent>
          </Card>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button render={<Link href={`/tryout/paket/${packageCode}`} />}>
            {tr("Kembali ke paket", "Back to the pack")}
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => start("EXAM")}>
            {tr("Coba Lagi", "Try again")}
          </Button>
        </div>
      </div>
    );
  }

  const words = countWords(texts[active]);
  return (
    <div className="space-y-4">
      <div className="border-border bg-card/95 sticky top-16 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 shadow-sm backdrop-blur">
        <div className="flex gap-1.5">
          {TASKS.map((t) => (
            <Button
              key={t}
              size="sm"
              variant={t === active ? "default" : "outline"}
              aria-pressed={t === active}
              onClick={() => setActive(t)}
            >
              {t === "task1" ? "Task 1" : "Task 2"}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span role="status" className="text-muted-foreground text-xs">
            {saved === "saved"
              ? tr("Tersimpan", "Saved")
              : saved === "saving"
                ? tr("Menyimpan…", "Saving…")
                : tr("Koneksi putus, disimpan di perangkat", "Offline, kept on this device")}
          </span>
          {state.deadlineAt ? (
            <span
              role="timer"
              aria-label={tr("Sisa waktu", "Time remaining")}
              className={cn(
                "bg-muted inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold tabular-nums",
                left !== null && left < 300 && "bg-destructive/10 text-destructive",
              )}
            >
              <Clock className="h-4 w-4" aria-hidden />
              {left === null ? "--:--" : clock(left)}
            </span>
          ) : (
            <span className="text-brand-teal text-sm font-medium">
              {tr("Mode Latihan", "Practice mode")}
            </span>
          )}
        </div>
      </div>
      {alert}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{active === "task1" ? "Writing Task 1" : "Writing Task 2"}</CardTitle>
            <p className="text-muted-foreground text-sm">
              {tr(
                `Sekitar ${MINUTES[active]} menit, minimal ${MIN_WORDS[active]} kata.`,
                `About ${MINUTES[active]} minutes, at least ${MIN_WORDS[active]} words.`,
              )}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="leading-6 whitespace-pre-line">{tasks[active].prompt}</p>
            {tasks[active].visualHtml ? <TaskVisual html={tasks[active].visualHtml} /> : null}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3">
            <Textarea
              key={active}
              value={texts[active]}
              onChange={(e) => edit(e.target.value)}
              aria-label={
                active === "task1"
                  ? tr("Jawaban Task 1", "Task 1 answer")
                  : tr("Jawaban Task 2", "Task 2 answer")
              }
              spellCheck={false}
              className="min-h-[28rem] text-base leading-7"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p
                className={cn(
                  "text-sm tabular-nums",
                  words >= MIN_WORDS[active] ? "text-success" : "text-muted-foreground",
                )}
              >
                {words} / {MIN_WORDS[active]} {tr("kata", "words")}
              </p>
              <Button onClick={() => setConfirming(true)} disabled={busy}>
                {tr("Selesai & Submit", "Finish & submit")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tr("Kirim tulisan sekarang?", "Submit your writing now?")}</DialogTitle>
            <DialogDescription>
              Task 1: {countWords(texts.task1)} / 150 · Task 2: {countWords(texts.task2)} / 250{" "}
              {tr("kata. Setelah dikirim tidak bisa diubah.", "words. You can't edit it afterwards.")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              {tr("Lanjut menulis", "Keep writing")}
            </Button>
            <Button onClick={() => void finish()} disabled={busy}>
              {tr("Ya, kirim", "Yes, submit")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
