"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Mic, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ModeChooser } from "@/components/tryout/mode-chooser";
import { SaveNote, SelfRating, type Scores } from "@/components/tryout/self-rating";
import { useLatestSaver } from "@/components/tryout/use-latest-saver";
import {
  finishPackAttemptAction,
  ratePackAttemptAction,
  startPackAttemptAction,
  uploadPackRecordingAction,
  type PackAttemptState,
  type PackMode,
  type PackPart,
  type SpeakingModels,
} from "@/app/(app)/tryout/paket/[code]/actions";
import { SPEAKING_CRITERIA, speakingSelfBand } from "@/lib/scoring/self-assessment";
import { useTr } from "@/lib/i18n/locale-provider";

export type SpeakingPartPublic = {
  key: PackPart;
  title: string;
  /** Part 1/3: pertanyaan satu per satu. Part 2: satu kartu. */
  questions: { topic: string; text: string }[];
  card: { promptText: string; points: string[] } | null;
  prepSeconds: number;
  maxSeconds: number;
};
type Step = "ready" | "prep" | "recording" | "preview" | "uploading";
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function PartRecorder({
  attemptId,
  part,
  mode,
  onSaved,
}: {
  attemptId: string;
  part: SpeakingPartPublic;
  mode: PackMode;
  onSaved: (r: { id: string; seconds: number }) => void;
}) {
  const tr = useTr();
  const [step, setStep] = useState<Step>("ready");
  const [seconds, setSeconds] = useState(0);
  const [question, setQuestion] = useState(0);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const blob = useRef<Blob | null>(null);
  const elapsed = useRef(0);
  const url = useRef<string | null>(null);

  function stopTimer() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }
  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      if (recorder.current?.state === "recording") {
        recorder.current.onstop = null;
        recorder.current.stop();
      }
      stream.current?.getTracks().forEach((t) => t.stop());
      if (url.current) URL.revokeObjectURL(url.current);
      window.speechSynthesis?.cancel();
    },
    [],
  );

  function speak(text: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB";
    window.speechSynthesis.speak(u);
  }

  async function begin() {
    setError(null);
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError(
        tr(
          "Mikrofon tidak tersedia. Izinkan akses mikrofon di browser, lalu coba lagi.",
          "The microphone is unavailable. Allow microphone access in your browser, then try again.",
        ),
      );
      return;
    }
    if (part.prepSeconds === 0) return record();
    setStep("prep");
    let left = part.prepSeconds;
    setSeconds(left);
    timer.current = setInterval(() => {
      left -= 1;
      setSeconds(left);
      if (left <= 0) {
        stopTimer();
        record();
      }
    }, 1000);
  }

  function record() {
    stopTimer();
    const s = stream.current;
    if (!s) return;
    const chunks: Blob[] = [];
    let rec: MediaRecorder;
    try {
      // 32 kbps cukup untuk suara dan menjaga unggahan 5 menit tetap kecil.
      rec = new MediaRecorder(s, { audioBitsPerSecond: 32_000 });
    } catch {
      setError(
        tr(
          "Browser ini tidak mendukung perekaman audio.",
          "This browser does not support audio recording.",
        ),
      );
      setStep("ready");
      return;
    }
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      stopTimer();
      s.getTracks().forEach((t) => t.stop());
      const b = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
      blob.current = b;
      if (url.current) URL.revokeObjectURL(url.current);
      url.current = URL.createObjectURL(b);
      setPreview(url.current);
      if (mode === "EXAM") void upload();
      else setStep("preview");
    };
    rec.start(1000);
    recorder.current = rec;
    elapsed.current = 0;
    setSeconds(0);
    setQuestion(0);
    setStep("recording");
    if (part.questions[0]) speak(part.questions[0].text);
    timer.current = setInterval(() => {
      elapsed.current += 1;
      setSeconds(elapsed.current);
      if (elapsed.current >= part.maxSeconds) stop();
    }, 1000);
  }

  function stop() {
    stopTimer();
    window.speechSynthesis?.cancel();
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  async function upload() {
    const b = blob.current;
    if (!b) return;
    setStep("uploading");
    setError(null);
    const fd = new FormData();
    const ext = b.type.includes("mp4") ? "mp4" : b.type.includes("ogg") ? "ogg" : "webm";
    fd.append("audio", b, `${part.key}.${ext}`);
    fd.append("seconds", String(elapsed.current));
    try {
      const res = await uploadPackRecordingAction(attemptId, part.key, fd);
      if ("error" in res) {
        setStep("preview");
        setError(res.error);
        return;
      }
      setStep("ready");
      onSaved(res);
    } catch {
      setStep("preview");
      setError(
        tr(
          "Rekaman belum terunggah. Jangan tutup halaman ini; coba lagi.",
          "The recording was not uploaded. Keep this page open and try again.",
        ),
      );
    }
  }

  const q = part.questions[question];
  return (
    <div className="space-y-4">
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
      {part.card && step !== "ready" ? (
        <div className="border-brand-navy/40 rounded-xl border-2 p-4">
          <p className="text-lg font-semibold">{part.card.promptText}</p>
          <p className="mt-2 text-sm">You should say:</p>
          <ul className="list-disc pl-5 text-sm">
            {part.card.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {step === "prep" || (step === "recording" && part.card) ? (
        <label className="block text-sm">
          <span className="font-medium">{tr("Catatan persiapan", "Preparation notes")}</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            className="border-input bg-background mt-1 w-full rounded-md border p-2"
          />
        </label>
      ) : null}
      {step === "recording" && q ? (
        <div className="bg-muted/50 rounded-xl p-5" aria-live="polite">
          <p className="text-muted-foreground text-xs">
            {q.topic} · {question + 1} / {part.questions.length}
          </p>
          <p className="mt-1 text-xl font-semibold">{q.text}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => speak(q.text)}>
              <Volume2 aria-hidden /> {tr("Ulangi pertanyaan", "Repeat the question")}
            </Button>
            {question < part.questions.length - 1 ? (
              <Button
                size="sm"
                onClick={() => {
                  setQuestion(question + 1);
                  speak(part.questions[question + 1].text);
                }}
              >
                {tr("Pertanyaan berikutnya", "Next question")}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        {step === "ready" ? (
          <Button size="lg" onClick={() => void begin()}>
            <Mic aria-hidden />
            {part.prepSeconds > 0
              ? tr("Mulai persiapan 1 menit", "Start the 1-minute preparation")
              : tr("Mulai menjawab", "Start answering")}
          </Button>
        ) : null}
        {step === "prep" ? (
          <>
            <span role="timer" className="text-2xl font-semibold tabular-nums">
              {clock(seconds)}
            </span>
            <Button variant="outline" onClick={record}>
              {tr("Saya siap bicara", "I'm ready to speak")}
            </Button>
          </>
        ) : null}
        {step === "recording" ? (
          <>
            <span
              role="timer"
              className="text-destructive inline-flex items-center gap-2 font-semibold tabular-nums"
            >
              <span className="bg-destructive h-2.5 w-2.5 animate-pulse rounded-full" aria-hidden />
              {clock(seconds)} / {clock(part.maxSeconds)}
            </span>
            <Button variant="outline" onClick={stop}>
              <Square aria-hidden /> {tr("Selesai bagian ini", "Finish this part")}
            </Button>
          </>
        ) : null}
        {step === "uploading" ? (
          <p role="status">{tr("Menyimpan rekaman…", "Saving the recording…")}</p>
        ) : null}
        {step === "preview" ? (
          <>
            {preview ? <audio controls src={preview} className="w-full max-w-md" /> : null}
            <Button onClick={() => void upload()}>
              {tr("Simpan rekaman", "Save the recording")}
            </Button>
            {mode === "PRACTICE" ? (
              <Button variant="outline" onClick={() => void begin()}>
                {tr("Rekam ulang", "Record again")}
              </Button>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}

export function SpeakingExam({
  packageCode,
  parts,
  initialState,
  initialModels,
}: {
  packageCode: string;
  parts: SpeakingPartPublic[];
  initialState: PackAttemptState | null;
  initialModels: SpeakingModels | null;
}) {
  const tr = useTr();
  const [state, setState] = useState(initialState);
  const [models, setModels] = useState(initialModels);
  const [scores, setScores] = useState<Scores>(initialState?.selfCriteria?.all ?? {});
  const rating = useLatestSaver(async (v: { id: string; all: Scores }) => {
    return !("error" in (await ratePackAttemptAction(v.id, { all: v.all })));
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [redo, setRedo] = useState<PackPart | null>(null);
  const [active, setActive] = useState(() => {
    const i = parts.findIndex((p) => !initialState?.data.recordings?.[p.key]);
    return i < 0 ? parts.length - 1 : i;
  });

  async function start(mode: PackMode) {
    setBusy(true);
    setError(null);
    try {
      const res = await startPackAttemptAction(packageCode, "SPEAKING", mode);
      if ("error" in res) return setError(res.error);
      setState(res);
      setModels(null);
      setScores({});
      setActive(0);
      window.scrollTo(0, 0);
    } catch {
      setError(tr("Gagal memulai. Periksa koneksi.", "Could not start. Check your connection."));
    } finally {
      setBusy(false);
    }
  }

  async function finish() {
    if (!state) return;
    setBusy(true);
    setError(null);
    try {
      const res = await finishPackAttemptAction(state.id);
      if ("error" in res) return setError(res.error);
      setState(res.state);
      setModels(res.models as SpeakingModels);
      window.scrollTo(0, 0);
    } catch {
      setError(tr("Koneksi bermasalah. Coba lagi.", "Connection problem. Try again."));
    } finally {
      setBusy(false);
    }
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
          examLabel={tr("Mulai Speaking", "Start Speaking")}
          examNote={tr(
            "11–14 menit, tiga bagian, sekali rekam. Pertanyaan dibacakan satu per satu.",
            "11–14 minutes, three parts, one take each. Questions are read out one by one.",
          )}
          practiceNote={tr(
            "Dengarkan rekaman sebelum disimpan dan rekam ulang sesuka Anda.",
            "Listen before saving, and record again as often as you like.",
          )}
        />
      </div>
    );
  }

  const recordings = state.data.recordings ?? {};
  const doneCount = Object.keys(recordings).length;

  if (state.status !== "IN_PROGRESS") {
    const band = speakingSelfBand(scores);
    return (
      <div className="space-y-4">
        {alert}
        {parts.map((p) => {
          const rec = recordings[p.key];
          return (
            <Card key={p.key}>
              <CardHeader>
                <CardTitle>{p.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {rec ? (
                  <audio
                    controls
                    preload="none"
                    src={`/api/speaking-recordings/${rec.id}`}
                    className="w-full max-w-xl"
                  />
                ) : (
                  <p className="text-muted-foreground">{tr("Tidak direkam.", "Not recorded.")}</p>
                )}
                <details>
                  <summary className="cursor-pointer font-medium">
                    {tr("Pertanyaan", "Questions")}
                  </summary>
                  {p.card ? (
                    <p className="mt-2">
                      {p.card.promptText} {p.card.points.join("; ")}
                    </p>
                  ) : (
                    <ul className="mt-2 list-disc pl-5">
                      {p.questions.map((q) => (
                        <li key={q.text}>{q.text}</li>
                      ))}
                    </ul>
                  )}
                </details>
                <div>
                  <h3 className="font-semibold">{tr("Contoh jawaban", "Model answer")}</h3>
                  <p className="border-border bg-muted/40 mt-1 rounded-lg border p-3 leading-6 whitespace-pre-line">
                    {models?.[p.key]}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
        <Card>
          <CardHeader>
            <CardTitle>
              {tr("Nilai jawaban Anda sendiri", "Assess your own speaking")}
              {band !== null ? ` · Band ${band.toFixed(1)}` : ""}
            </CardTitle>
            <p className="text-muted-foreground text-xs">
              {tr(
                "Dengarkan rekaman, lalu pilih band per kriteria. Ini penilaian diri, bukan skor otomatis atau resmi.",
                "Listen to your recordings, then choose a band per criterion. This is self-assessment, not an automatic or official score.",
              )}{" "}
              <Link className="underline" href="/skor-ielts#speaking">
                {tr("Lihat contoh Band 5–9", "See Band 5–9 examples")}
              </Link>
            </p>
          </CardHeader>
          <CardContent>
            <SelfRating
              part="speaking"
              criteria={SPEAKING_CRITERIA}
              scores={scores}
              onChange={(next) => {
                setScores(next);
                void rating.save({ id: state.id, all: next });
              }}
            />
            <SaveNote status={rating.status} />
          </CardContent>
        </Card>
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

  const part = parts[active];
  const rec = recordings[part.key];
  return (
    <div className="space-y-4">
      {alert}
      <ol className="flex flex-wrap gap-2">
        {parts.map((p, i) => (
          <li
            key={p.key}
            aria-current={i === active ? "step" : undefined}
            className={
              i === active
                ? "bg-brand-navy text-brand-navy-foreground rounded-full px-3 py-1 text-sm"
                : "bg-muted rounded-full px-3 py-1 text-sm"
            }
          >
            Part {i + 1} {recordings[p.key] ? "✓" : ""}
          </li>
        ))}
      </ol>
      <Card>
        <CardHeader>
          <CardTitle>{part.title}</CardTitle>
          <p className="text-muted-foreground text-sm">
            {part.key === "part2"
              ? tr(
                  "1 menit persiapan, lalu bicara 1–2 menit.",
                  "One minute to prepare, then speak for one to two minutes.",
                )
              : tr(
                  "Jawab setiap pertanyaan, lalu tekan Pertanyaan berikutnya.",
                  "Answer each question, then press Next question.",
                )}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {!rec || redo === part.key ? (
            <PartRecorder
              key={part.key}
              attemptId={state.id}
              part={part}
              mode={state.data.mode}
              onSaved={(r) => {
                setRedo(null);
                setState((prev) =>
                  prev
                    ? {
                        ...prev,
                        data: {
                          ...prev.data,
                          recordings: { ...prev.data.recordings, [part.key]: r },
                        },
                      }
                    : prev,
                );
              }}
            />
          ) : (
            <div className="space-y-3">
              <p className="text-success text-sm font-medium">
                {tr("Rekaman tersimpan.", "Recording saved.")} ({clock(rec.seconds)})
              </p>
              {state.data.mode === "PRACTICE" ? (
                <audio
                  controls
                  preload="none"
                  src={`/api/speaking-recordings/${rec.id}`}
                  className="w-full max-w-xl"
                />
              ) : null}
              <div className="flex flex-wrap gap-2">
                {active < parts.length - 1 ? (
                  <Button onClick={() => setActive(active + 1)}>
                    {tr("Lanjut ke", "Continue to")} Part {active + 2}
                  </Button>
                ) : null}
                {state.data.mode === "PRACTICE" ? (
                  <Button variant="outline" onClick={() => setRedo(part.key)}>
                    {tr("Rekam ulang", "Record again")}
                  </Button>
                ) : null}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      {doneCount > 0 ? (
        <div className="flex justify-end">
          <Button
            variant={doneCount === 3 ? "default" : "outline"}
            disabled={busy}
            onClick={() => void finish()}
          >
            {doneCount === 3
              ? tr("Selesai & nilai jawaban", "Finish and assess")
              : tr("Akhiri sekarang", "End now")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
