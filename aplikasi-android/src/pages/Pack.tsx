import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { SPEAKING_CRITERIA, speakingSelfBand, WRITING_CRITERIA, writingSelfBand } from "../../../lib/scoring/self-assessment";
import { IconClock, IconHeadphones, IconMic, IconOpenBook, IconPen, IconSquare } from "../components/icons";
import { RichText } from "../components/RichText";
import { SelfRating } from "../components/SelfRating";
import { Badge, Button, Card, cx, Empty, ErrorBox, List, Page, Ring, Row, SectionTitle, Sheet, Skeleton, useAsync } from "../components/ui";
import { getPack } from "../lib/data";
import { countWords, dayKey, formatClock } from "../lib/logic";
import { haptic, toast } from "../lib/native";
import { packProgress, TIER_LABEL, type PackSkill } from "../lib/packs";
import { deleteRecording, getRecording, saveRecording } from "../lib/recordings";
import { navigate } from "../lib/router";
import { flush, uid, update, useAppState, type ExamMode, type PackAttempt, type PackPart, type Scores } from "../lib/store";
import type { PackFile, PackInfo } from "../lib/types";

const WRITING_SECONDS = 60 * 60;
type SelfSkill = PackAttempt["skill"];

export default function Pack({ p, step }: { p: PackInfo; step?: string }) {
  if (step === "writing") return <SkillPage p={p} skill="WRITING" key="w" />;
  if (step === "speaking") return <SkillPage p={p} skill="SPEAKING" key="s" />;
  return <Overview p={p} />;
}

export function PackMissing() {
  return (
    <Page title="Paket">
      <Empty title="Paket tidak ditemukan" />
    </Page>
  );
}

function Overview({ p }: { p: PackInfo }) {
  const s = useAppState();
  const r = packProgress(s, p);
  const rows: { k: PackSkill; title: string; info: string; href: string; icon: ComponentChildren; bg: string; fg: string }[] = [
    { k: "LISTENING", title: "Listening", info: "4 part · 40 soal · 32 menit", href: `/tryout/${p.listening}`, icon: <IconHeadphones size={22} />, bg: "bg-blue-50", fg: "text-blue-600" },
    { k: "READING", title: "Academic Reading", info: "3 bacaan · 40 soal · 60 menit", href: `/tryout/${p.reading}`, icon: <IconOpenBook size={22} />, bg: "bg-teal-50", fg: "text-teal-600" },
    { k: "WRITING", title: "Academic Writing", info: "Task 1 + Task 2 · 60 menit", href: `/tryout/${p.code}/writing`, icon: <IconPen size={22} />, bg: "bg-purple-50", fg: "text-purple-600" },
    { k: "SPEAKING", title: "Speaking", info: "Part 1–3 · 11–14 menit", href: `/tryout/${p.code}/speaking`, icon: <IconMic size={22} />, bg: "bg-rose-50", fg: "text-rose-600" },
  ];
  const label = { none: "Mulai", running: "Lanjut", done: "Selesai" };
  return (
    <Page title={p.title} subtitle={`${TIER_LABEL[p.tier]} · sasaran band ${p.targetBand}`}>
      <Card class="flex items-center gap-4 p-4">
        <div class="flex-1">
          <p class="text-[14px] font-semibold text-ink">Perkiraan band keseluruhan</p>
          <p class="mt-0.5 text-[13px] leading-snug text-muted">
            {r.overall === null
              ? "Muncul setelah keempat skill selesai serta Writing dan Speaking Anda nilai."
              : "Gabungan estimasi Listening/Reading dan penilaian diri. Bukan skor resmi IELTS."}
          </p>
        </div>
        <p class="font-serif text-4xl font-bold tabular-nums text-ox">{r.overall?.toFixed(1) ?? "–"}</p>
      </Card>
      <p class="my-4 px-1 text-[14.5px] leading-relaxed text-ink">{p.description}</p>
      <List>
        {rows.map((x) => {
          const st = r[x.k];
          return (
            <Row
              key={x.k}
              href={x.href}
              icon={x.icon}
              iconBg={x.bg}
              iconColor={x.fg}
              title={x.title}
              subtitle={st.note ? `${x.info} · ${st.note}` : x.info}
              right={
                st.band !== null ? (
                  <span class="text-lg font-bold tabular-nums text-ox">{st.band.toFixed(1)}</span>
                ) : (
                  <Badge tone={st.state === "done" ? "ok" : st.state === "running" ? "gold" : "ox"}>{label[st.state]}</Badge>
                )
              }
            />
          );
        })}
      </List>
      <button type="button" class="press mt-4 px-1 text-[14px] font-semibold text-ox underline underline-offset-2" onClick={() => navigate("/skor")}>
        Apa arti angka band ini?
      </button>
      <div class="h-6" />
    </Page>
  );
}

const patch = (id: string, fn: (a: PackAttempt) => PackAttempt) =>
  update((s) => ({ ...s, packs: s.packs.map((a) => (a.id === id ? fn(a) : a)) }));

/** Menutup percobaan sekali saja; percobaan lama paket yang sama melepas rekamannya. */
function finish(a: PackAttempt, at: number) {
  update((s) => {
    const cur = s.packs.find((x) => x.id === a.id);
    if (!cur || cur.at !== null) return s;
    const k = dayKey();
    const packs = s.packs.map((x) => {
      if (x.id === a.id) return { ...x, at };
      if (x.pack === a.pack && x.skill === a.skill && x.recs) {
        for (const part of Object.keys(x.recs)) void deleteRecording(`${x.id}:${part}`).catch(() => undefined);
        return { ...x, recs: undefined };
      }
      return x;
    });
    return { ...s, packs: packs.slice(-150), days: { ...s.days, [k]: (s.days[k] ?? 0) + 5 } };
  });
  flush();
}

function SkillPage({ p, skill }: { p: PackInfo; skill: SelfSkill }) {
  const s = useAppState();
  const { data: file, error } = useAsync(() => getPack(p.code), p.code);
  const [again, setAgain] = useState(false);
  const last = s.packs.filter((a) => a.pack === p.code && a.skill === skill).at(-1);
  const name = skill === "WRITING" ? "Writing" : "Speaking";
  if (error)
    return (
      <Page title={name}>
        <ErrorBox message={error} />
      </Page>
    );
  if (!file)
    return (
      <Page title={name}>
        <Skeleton />
      </Page>
    );

  const start = (mode: ExamMode) => {
    const a: PackAttempt = {
      id: uid(),
      pack: p.code,
      skill,
      mode,
      startedAt: Date.now(),
      deadline: skill === "WRITING" && mode === "EXAM" ? Date.now() + WRITING_SECONDS * 1000 : null,
      at: null,
      scores: {},
      band: null,
    };
    update((st) => ({ ...st, packs: [...st.packs, a] }));
    setAgain(false);
    haptic("tap");
    window.scrollTo(0, 0);
  };
  if (!last || (again && last.at !== null))
    return (
      <Page title={name} subtitle={p.title}>
        <ModeCards
          onStart={start}
          exam={
            skill === "WRITING"
              ? "60 menit untuk Task 1 dan Task 2. Contoh jawaban muncul setelah selesai."
              : "Part 1 sampai 3 berurutan, dengan 1 menit persiapan di Part 2. Tiap bagian direkam sekali."
          }
          practice={skill === "WRITING" ? "Tanpa timer; tulisan tersimpan dan bisa dilanjutkan kapan saja." : "Boleh merekam ulang setiap bagian sebelum lanjut."}
        />
      </Page>
    );
  if (last.at === null) return skill === "WRITING" ? <WritingRun a={last} file={file} key={last.id} /> : <SpeakingRun a={last} file={file} key={last.id} />;
  return <SelfReview a={last} p={p} file={file} onAgain={() => setAgain(true)} />;
}

export function ModeCards({ onStart, exam, practice }: { onStart: (m: ExamMode) => void; exam: string; practice: string }) {
  return (
    <div class="space-y-3">
      <Card class="p-5">
        <h2 class="font-serif text-xl font-bold text-ox">Mode Ujian</h2>
        <p class="mb-4 mt-1 text-[14.5px] leading-relaxed text-muted">{exam}</p>
        <Button block size="lg" onClick={() => onStart("EXAM")}>
          Mulai ujian
        </Button>
      </Card>
      <Card class="p-5">
        <h2 class="font-serif text-xl font-bold text-ox">Mode Latihan</h2>
        <p class="mb-4 mt-1 text-[14.5px] leading-relaxed text-muted">{practice}</p>
        <Button block size="lg" variant="outline" onClick={() => onStart("PRACTICE")}>
          Mulai latihan
        </Button>
      </Card>
    </div>
  );
}

const TASKS = ["task1", "task2"] as const;
type TaskKey = (typeof TASKS)[number];
const MIN: Record<TaskKey, number> = { task1: 150, task2: 250 };

/** HTML dibuat saat build dari data paket (semua teks sudah di-escape). */
function Visual({ html }: { html?: string }) {
  if (!html) return null;
  return (
    <div class="mt-4 overflow-x-auto rounded-2xl border border-line p-3 text-ink" tabIndex={0} role="region" aria-label="Gambar soal">
      <p class="sticky left-0 mb-2 text-[13px] text-muted">Geser ke samping untuk melihat seluruh gambar.</p>
      <div class="min-w-[30rem]" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

function Bottom({ children }: { children: ComponentChildren }) {
  return (
    <div class="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/95 backdrop-blur-md">
      <div class="mx-auto flex max-w-xl items-center gap-2 p-3">{children}</div>
    </div>
  );
}

function WritingRun({ a, file }: { a: PackAttempt; file: PackFile }) {
  const [active, setActive] = useState<TaskKey>("task1");
  const [now, setNow] = useState(Date.now());
  const [confirm, setConfirm] = useState(false);
  const texts = a.texts ?? { task1: "", task2: "" };
  const left = a.deadline === null ? null : Math.max(0, Math.ceil((a.deadline - now) / 1000));
  useEffect(() => {
    if (a.deadline === null) return;
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  useEffect(() => {
    if (left !== 0) return;
    finish(a, a.deadline!);
    toast("Waktu habis. Tulisan Anda tersimpan.");
  }, [left === 0]);
  const task = file.writing[active];
  const words = countWords(texts[active]);
  return (
    <Page
      title="Academic Writing"
      right={
        left === null ? (
          <Badge tone="gold">Latihan</Badge>
        ) : (
          <span
            role="timer"
            class={cx("mr-2 flex items-center gap-1 rounded-full px-3 py-1.5 text-[14px] font-bold tabular-nums text-white", left <= 300 ? "bg-bad" : "bg-ox")}
          >
            <IconClock size={15} /> {formatClock(left)}
          </span>
        )
      }
    >
      <div class="mb-3 flex gap-2">
        {TASKS.map((t, i) => (
          <button
            key={t}
            type="button"
            aria-pressed={t === active}
            onClick={() => {
              setActive(t);
              window.scrollTo(0, 0);
            }}
            class={cx(
              "press h-11 flex-1 rounded-2xl text-sm font-semibold",
              t === active ? "bg-ox text-white" : "bg-surface text-muted shadow-[var(--shadow-card)]",
            )}
          >
            Task {i + 1} · {countWords(texts[t])} kata
          </button>
        ))}
      </div>
      <Card class="p-4">
        <p class="whitespace-pre-line text-[15.5px] leading-relaxed text-ink">{task.prompt}</p>
        <Visual html={task.visualHtml} />
        <p class="mt-3 text-[13px] text-muted">
          Sekitar {active === "task1" ? 20 : 40} menit, minimal {MIN[active]} kata.
        </p>
      </Card>
      <textarea
        key={active}
        value={texts[active]}
        aria-label={active === "task1" ? "Jawaban Task 1" : "Jawaban Task 2"}
        placeholder="Tulis jawaban Anda dalam bahasa Inggris…"
        spellcheck={false}
        onInput={(e) => {
          const v = (e.target as HTMLTextAreaElement).value;
          patch(a.id, (x) => ({ ...x, texts: { task1: "", task2: "", ...x.texts, [active]: v } }));
        }}
        class="mt-4 min-h-[55vh] w-full resize-none rounded-[1.25rem] border-2 border-line bg-surface p-4 leading-relaxed text-ink outline-none focus:border-ox"
      />
      <div class="h-24" />
      <Bottom>
        <div class="w-24 shrink-0">
          <p class={cx("text-lg font-bold tabular-nums leading-none", words >= MIN[active] ? "text-ok" : "text-ink")}>{words}</p>
          <p class="text-[12px] text-muted">/ {MIN[active]} kata</p>
        </div>
        <Button block size="lg" disabled={!texts.task1.trim() && !texts.task2.trim()} onClick={() => setConfirm(true)}>
          Selesai
        </Button>
      </Bottom>
      <Sheet open={confirm} onClose={() => setConfirm(false)}>
        <p class="font-serif text-xl font-bold text-ox">Kirim tulisan sekarang?</p>
        <p class="mt-1 text-sm text-muted">
          Task 1: {countWords(texts.task1)}/150 kata · Task 2: {countWords(texts.task2)}/250 kata. Setelah dikirim tidak bisa diubah.
        </p>
        <div class="mt-5 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            Lanjut menulis
          </Button>
          <Button
            onClick={() => {
              finish(a, Date.now());
              haptic("ok");
              window.scrollTo(0, 0);
            }}
          >
            Ya, kirim
          </Button>
        </div>
      </Sheet>
    </Page>
  );
}

const PARTS: { key: PackPart; label: string; prep: number; max: number }[] = [
  { key: "part1", label: "Part 1", prep: 0, max: 300 },
  { key: "part2", label: "Part 2", prep: 60, max: 120 },
  { key: "part3", label: "Part 3", prep: 0, max: 300 },
];

function pickMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) => MediaRecorder.isTypeSupported(m));
}

function PartPrompt({ part, file }: { part: PackPart; file: PackFile }) {
  const sp = file.speaking;
  if (part === "part2")
    return (
      <Card class="p-4">
        <p class="text-[16.5px] font-semibold leading-relaxed text-ink">{sp.part2.promptText}</p>
        <p class="mb-1 mt-3 text-[14px] text-muted">You should say:</p>
        <ul class="list-disc space-y-1 pl-5 text-[15.5px] text-ink">
          {sp.part2.points.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Card>
    );
  const topics = part === "part1" ? sp.part1.topics : [{ topic: sp.part3.topic, questions: sp.part3.questions }];
  return (
    <Card class="space-y-4 p-4">
      {topics.map((t) => (
        <div key={t.topic}>
          <h3 class="mb-1.5 text-[15px] font-bold text-ox">{t.topic}</h3>
          <ol class="list-decimal space-y-2 pl-5 text-[15.5px] leading-snug text-ink">
            {t.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </div>
      ))}
    </Card>
  );
}

function SpeakingRun({ a, file }: { a: PackAttempt; file: PackFile }) {
  const recs = a.recs ?? {};
  const [i, setI] = useState(() => {
    const n = PARTS.findIndex((x) => recs[x.key] === undefined);
    return n < 0 ? 2 : n;
  });
  const [phase, setPhase] = useState<"ready" | "prep" | "rec">("ready");
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [mic, setMic] = useState<string | null>(null);
  const rec = useRef<{ mr: MediaRecorder; stream: MediaStream } | null>(null);
  const alive = useRef(true);
  const part = PARTS[i];
  const done = recs[part.key] !== undefined;
  const left = Math.max(0, Math.ceil((until - now) / 1000));

  // Keluar halaman saat merekam: rekaman sejauh ini tetap disimpan.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (rec.current && rec.current.mr.state !== "inactive") rec.current.mr.stop();
    };
  }, []);
  useEffect(() => {
    if (phase === "ready") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [phase]);
  useEffect(() => {
    if (left > 0) return;
    if (phase === "prep") void record();
    else if (phase === "rec") stop();
  }, [left === 0, phase]);

  function run(p: "prep" | "rec", sec: number) {
    setNow(Date.now());
    setUntil(Date.now() + sec * 1000);
    setPhase(p);
  }
  async function record() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const mime = pickMime();
      const mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
      const chunks: Blob[] = [];
      const began = Date.now();
      const key = part.key;
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const sec = Math.max(1, Math.round((Date.now() - began) / 1000));
        try {
          await saveRecording(`${a.id}:${key}`, new Blob(chunks, { type: mr.mimeType || "audio/webm" }));
          patch(a.id, (x) => ({ ...x, recs: { ...x.recs, [key]: sec } }));
        } catch {
          setMic("Rekaman gagal disimpan. Periksa ruang penyimpanan HP, lalu rekam lagi.");
        }
      };
      mr.start(1000);
      rec.current = { mr, stream };
      setMic(null);
      run("rec", part.max);
    } catch {
      setPhase("ready");
      setMic("Mikrofon tidak bisa dipakai. Izinkan akses mikrofon di Pengaturan HP, lalu coba lagi.");
    }
  }
  function stop() {
    if (rec.current && rec.current.mr.state !== "inactive") rec.current.mr.stop();
    setPhase("ready");
  }
  const begin = () => (part.prep ? run("prep", part.prep) : void record());
  const end = () => {
    finish(a, Date.now());
    window.scrollTo(0, 0);
  };

  return (
    <Page title="Speaking" subtitle={`${part.label} dari 3`} right={a.mode === "PRACTICE" ? <Badge tone="gold">Latihan</Badge> : null}>
      <div class="mb-3 flex gap-2" aria-hidden="true">
        {PARTS.map((x, k) => (
          <span key={x.key} class={cx("h-1.5 flex-1 rounded-full", recs[x.key] !== undefined ? "bg-ok" : k === i ? "bg-gold" : "bg-line")} />
        ))}
      </div>
      <PartPrompt part={part.key} file={file} />
      {phase !== "ready" ? (
        <div class="card mt-4 flex flex-col items-center p-6">
          <p class={cx("mb-3 text-sm font-bold", phase === "rec" ? "text-rose-600 dark:text-rose-400" : "text-gold-2")}>
            {phase === "prep" ? "Waktu persiapan" : "● Merekam"}
          </p>
          <Ring value={left} max={phase === "prep" ? part.prep : part.max} size={140} stroke={10} color={phase === "rec" ? "#e11d48" : "var(--color-gold)"} track="var(--color-line)">
            <span role="timer" class="font-serif text-4xl font-bold tabular-nums text-ox">
              {formatClock(left)}
            </span>
          </Ring>
        </div>
      ) : done ? (
        <div class="card mt-4 p-4">
          <p class="mb-2 text-[14px] font-semibold text-ok">Rekaman tersimpan · {formatClock(recs[part.key]!)}</p>
          <Playback id={`${a.id}:${part.key}`} key={`${part.key}${recs[part.key]}`} />
        </div>
      ) : null}
      {mic ? (
        <p role="alert" class="mt-3 px-1 text-[14px] font-semibold text-bad">
          {mic}
        </p>
      ) : null}
      <div class="h-28" />
      <Bottom>
        {phase === "prep" ? (
          <Button block size="lg" onClick={() => void record()}>
            Saya siap bicara
          </Button>
        ) : phase === "rec" ? (
          <Button block size="lg" onClick={stop} class="!bg-rose-600">
            <IconSquare size={16} /> Selesai bagian ini
          </Button>
        ) : !done ? (
          <>
            <Button block size="lg" variant="gold" onClick={begin}>
              <IconMic size={20} /> {part.prep ? "Mulai persiapan 1 menit" : "Mulai menjawab"}
            </Button>
            {Object.keys(recs).length ? (
              <Button size="lg" variant="outline" onClick={end}>
                Akhiri
              </Button>
            ) : null}
          </>
        ) : (
          <>
            {a.mode === "PRACTICE" ? (
              <Button size="lg" variant="outline" onClick={begin}>
                Ulangi
              </Button>
            ) : null}
            {i < 2 ? (
              <Button
                block
                size="lg"
                onClick={() => {
                  setI(i + 1);
                  window.scrollTo(0, 0);
                }}
              >
                Lanjut ke Part {i + 2}
              </Button>
            ) : (
              <Button block size="lg" onClick={end}>
                Selesai & nilai jawaban
              </Button>
            )}
          </>
        )}
      </Bottom>
    </Page>
  );
}

function Playback({ id }: { id: string }) {
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let made: string | null = null;
    let alive = true;
    getRecording(id)
      .then((b) => {
        if (!alive) return;
        made = b ? URL.createObjectURL(b) : null;
        setUrl(made);
      })
      .catch(() => alive && setUrl(null));
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [id]);
  if (url === undefined) return <div class="skeleton h-12" />;
  return url ? <audio controls src={url} class="w-full" /> : <p class="text-[13px] text-muted">Rekaman tidak ada di HP ini (cadangan tidak membawa suara).</p>;
}

function SelfReview({ a, p, file, onAgain }: { a: PackAttempt; p: PackInfo; file: PackFile; onAgain: () => void }) {
  const rate = (key: "task1" | "task2" | "all", sc: Scores) =>
    patch(a.id, (x) => {
      const scores = { ...x.scores, [key]: sc };
      const band = x.skill === "WRITING" ? writingSelfBand(scores.task1 ?? {}, scores.task2 ?? {}) : speakingSelfBand(scores.all ?? {});
      return { ...x, scores, band };
    });
  const writing = a.skill === "WRITING";
  const heading = "mb-1.5 mt-4 px-1 text-[15px] font-bold text-ink";
  return (
    <Page title="Nilai jawaban Anda" subtitle={p.title}>
      <Card class="flex items-center gap-4 p-4">
        <div class="flex-1">
          <p class="font-semibold text-ink">{writing ? "Writing" : "Speaking"}, penilaian diri</p>
          <p class="mt-0.5 text-[13px] leading-snug text-muted">
            {writing
              ? "Pilih band untuk setiap kriteria di kedua task. Task 2 berbobot dua kali Task 1."
              : "Dengarkan rekaman, bandingkan dengan contoh, lalu pilih band tiap kriteria."}{" "}
            Aplikasi tidak menilai otomatis; ini bukan skor resmi.
          </p>
        </div>
        <p class="font-serif text-4xl font-bold tabular-nums text-ox">{a.band?.toFixed(1) ?? "–"}</p>
      </Card>
      {writing ? (
        TASKS.map((t, i) => {
          const mine = a.texts?.[t] ?? "";
          const w = file.writing[t];
          return (
            <section key={t}>
              <SectionTitle>Task {i + 1}</SectionTitle>
              <details class="card p-4 text-[15px]">
                <summary class="font-semibold text-ox">Lihat soal</summary>
                <p class="mt-2 whitespace-pre-line leading-relaxed text-ink">{w.prompt}</p>
                <Visual html={w.visualHtml} />
              </details>
              <h3 class={heading}>Tulisan Anda · {countWords(mine)} kata</h3>
              <div class="card whitespace-pre-wrap p-4 text-[15px] leading-relaxed text-ink">{mine.trim() || "(kosong)"}</div>
              <h3 class={heading}>Contoh jawaban · {countWords(w.sampleAnswer)} kata</h3>
              <div class="card whitespace-pre-line p-4 text-[15px] leading-relaxed text-ink">{w.sampleAnswer}</div>
              <div class="mt-3 rounded-2xl bg-gold-soft/70 p-4 text-[14px] leading-relaxed text-ink">
                <RichText text={w.sampleNotes} />
              </div>
              <h3 class={heading}>Penilaian Anda</h3>
              <SelfRating part={t} criteria={WRITING_CRITERIA} scores={a.scores[t] ?? {}} onChange={(x) => rate(t, x)} />
            </section>
          );
        })
      ) : (
        <>
          {PARTS.map((x) => (
            <section key={x.key}>
              <SectionTitle>{x.label}</SectionTitle>
              <PartPrompt part={x.key} file={file} />
              <div class="card my-3 p-4">
                {a.recs?.[x.key] !== undefined ? <Playback id={`${a.id}:${x.key}`} /> : <p class="text-[14px] text-muted">Tidak ada rekaman untuk bagian ini.</p>}
              </div>
              <details class="card p-4 text-[15px] leading-relaxed">
                <summary class="font-semibold text-ox">Contoh jawaban</summary>
                <p class="mt-2 whitespace-pre-line text-ink">{file.speaking[x.key].modelAnswer}</p>
              </details>
            </section>
          ))}
          <SectionTitle>Penilaian Anda</SectionTitle>
          <SelfRating part="speaking" criteria={SPEAKING_CRITERIA} scores={a.scores.all ?? {}} onChange={(x) => rate("all", x)} />
        </>
      )}
      <button type="button" class="press mt-4 px-1 text-[14px] font-semibold text-ox underline underline-offset-2" onClick={() => navigate("/skor")}>
        Lihat contoh jawaban Band 5–9
      </button>
      <div class="h-28" />
      <Bottom>
        <Button size="lg" variant="outline" onClick={onAgain}>
          Ulangi
        </Button>
        <Button block size="lg" onClick={() => navigate(`/tryout/${p.code}`, { replace: true })}>
          Kembali ke paket
        </Button>
      </Bottom>
    </Page>
  );
}
