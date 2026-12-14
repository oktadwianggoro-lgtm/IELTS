import { useEffect, useRef, useState } from "preact/hooks";
import { IconCheck, IconMic, IconPlay, IconSquare, IconTrash } from "../components/icons";
import { RichText } from "../components/RichText";
import { Badge, Button, cx, ErrorBox, List, Page, Ring, Row, SectionTitle, Segmented, Skeleton, useAsync } from "../components/ui";
import { getIndex, getSpeaking } from "../lib/data";
import { LEVEL_LABEL, relativeDay, SPEAKING_PART_LABEL } from "../lib/labels";
import { dayKey, formatClock } from "../lib/logic";
import { deleteRecording, getRecording, saveRecording } from "../lib/recordings";
import type { Route } from "../lib/router";
import { uid, update, useAppState, type SpeakingEntry } from "../lib/store";
import type { SpeakingFile } from "../lib/types";

export default function Speaking({ route }: { route: Route }) {
  const code = route.parts[1];
  return code ? <Detail code={code} /> : <ListPage />;
}

function ListPage() {
  const s = useAppState();
  const { data: idx, error } = useAsync(getIndex, "index");
  if (error) return <Page title="Speaking Lab"><ErrorBox message={error} /></Page>;
  if (!idx) return <Page title="Speaking Lab"><Skeleton /></Page>;
  const count = (code: string) => s.speaking.filter((x) => x.code === code).length;
  return (
    <Page title="Speaking Lab" subtitle="Rekam, dengar ulang, bandingkan">
      <p class="mb-4 px-1 text-[13px] leading-relaxed text-muted">Rekaman hanya tersimpan di HP ini dan tidak pernah dikirim ke mana pun.</p>
      {(["PART1", "PART2", "PART3"] as const).map((part) => (
        <section key={part} class="mb-4">
          <h2 class="mb-2 px-1 text-[13px] font-bold uppercase tracking-wider text-muted">
            {SPEAKING_PART_LABEL[part]} · {part === "PART1" ? "Perkenalan" : part === "PART2" ? "Cue card 2 menit" : "Diskusi"}
          </h2>
          <List>
            {idx.speaking
              .filter((x) => x.part === part)
              .map((x) => (
                <Row
                  key={x.code}
                  href={`/speaking/${x.code}`}
                  icon={count(x.code) ? <IconCheck size={20} stroke={3} /> : <IconMic size={20} />}
                  iconBg={count(x.code) ? "bg-ok-soft" : "bg-rose-50"}
                  iconColor={count(x.code) ? "text-ok" : "text-rose-600"}
                  title={x.title}
                  subtitle={`${LEVEL_LABEL[x.level]} · ${x.topic}${count(x.code) ? ` · ${count(x.code)}× latihan` : ""}`}
                />
              ))}
          </List>
        </section>
      ))}
    </Page>
  );
}

function Detail({ code }: { code: string }) {
  const { data: p, error } = useAsync(() => getSpeaking(code), code);
  if (error) return <Page title="Speaking"><ErrorBox message={error} /></Page>;
  if (!p) return <Page title="Memuat…"><Skeleton /></Page>;
  return <Workspace p={p} key={p.code} />;
}

type Phase = "ready" | "prep" | "rec" | "review";

function pickMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  for (const m of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"]) if (MediaRecorder.isTypeSupported(m)) return m;
  return undefined;
}

function PromptCard({ p }: { p: SpeakingFile }) {
  return (
    <div class="card p-4">
      <div class="mb-2 flex flex-wrap gap-1.5">
        <Badge tone="gold">{SPEAKING_PART_LABEL[p.part]}</Badge>
        <Badge>{LEVEL_LABEL[p.level]}</Badge>
        <Badge tone="muted">
          {p.prepSeconds > 0 ? `persiapan ${p.prepSeconds} dtk · ` : ""}bicara {formatClock(p.responseSeconds)}
        </Badge>
      </div>
      <div class="prose-lesson text-[16px] font-medium">
        <RichText text={p.promptText} />
      </div>
      {p.cueCardPoints?.length ? (
        <div class="mt-3 rounded-2xl bg-gold-soft/70 p-3">
          <p class="mb-1 text-[13px] font-semibold text-gold-2">You should say:</p>
          <ul class="list-disc space-y-1 pl-5 text-[15px] marker:text-gold">
            {p.cueCardPoints.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {p.followUpQuestions.length ? (
        <ol class="mt-3 list-decimal space-y-1.5 pl-5 text-[15px] marker:font-semibold marker:text-ox">
          {p.followUpQuestions.map((q, i) => (
            <li key={i}>{q}</li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

function Workspace({ p }: { p: SpeakingFile }) {
  const s = useAppState();
  const [phase, setPhase] = useState<Phase>("ready");
  const [left, setLeft] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [checks, setChecks] = useState<boolean[]>(() => p.checklistItems.map(() => false));
  const [tab, setTab] = useState<"mine" | "model">("mine");
  const [saved, setSaved] = useState(false);
  const rec = useRef<{ mr: MediaRecorder; stream: MediaStream; chunks: Blob[] } | null>(null);
  const blob = useRef<Blob | null>(null);
  const history = s.speaking.filter((x) => x.code === p.code).reverse();

  // Bersihkan mikrofon & URL saat keluar.
  useEffect(
    () => () => {
      rec.current?.stream.getTracks().forEach((t) => t.stop());
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    },
    [],
  );

  // Hitung mundur persiapan / rekaman.
  useEffect(() => {
    if (phase !== "prep" && phase !== "rec") return;
    const id = setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          clearInterval(id);
          if (phase === "prep") void startRecording();
          else stopRecording();
          return 0;
        }
        return l - 1;
      });
      if (phase === "rec") setElapsed((e) => e + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  async function startRecording() {
    setElapsed(0);
    setLeft(p.responseSeconds);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const mime = pickMime();
      const mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const b = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
        blob.current = b;
        setBlobUrl(URL.createObjectURL(b));
      };
      mr.start(1000);
      rec.current = { mr, stream, chunks };
      setMicError(null);
    } catch {
      rec.current = null;
      setMicError("Mikrofon tidak bisa dipakai. Izinkan akses mikrofon di Pengaturan HP, atau berlatih tanpa rekaman dengan timer ini.");
    }
    setPhase("rec");
  }
  function stopRecording() {
    if (rec.current && rec.current.mr.state !== "inactive") rec.current.mr.stop();
    setPhase("review");
    window.scrollTo(0, 0);
  }
  function start() {
    setSaved(false);
    blob.current = null;
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    setBlobUrl(null);
    if (p.prepSeconds > 0) {
      setLeft(p.prepSeconds);
      setPhase("prep");
    } else void startRecording();
  }
  async function save() {
    const id = uid();
    let hasRecording = false;
    if (blob.current && blob.current.size > 0) {
      try {
        await saveRecording(id, blob.current);
        hasRecording = true;
      } catch {
        /* simpan tanpa rekaman */
      }
    }
    const entry: SpeakingEntry = { id, code: p.code, at: Date.now(), seconds: elapsed, hasRecording, checks };
    update((st) => {
      const k = dayKey();
      // Simpan maksimal 30 rekaman terakhir; yang lebih lama dihapus dari IndexedDB.
      const all = [...st.speaking, entry];
      const withRec = all.filter((x) => x.hasRecording);
      for (const old of withRec.slice(0, Math.max(0, withRec.length - 30))) {
        old.hasRecording = false;
        void deleteRecording(old.id).catch(() => undefined);
      }
      return { ...st, speaking: all.slice(-200), days: { ...st.days, [k]: (st.days[k] ?? 0) + 5 } };
    });
    setSaved(true);
  }

  const busy = phase === "prep" || phase === "rec";
  return (
    <Page title={p.title} subtitle={p.topic}>
      <PromptCard p={p} />

      {busy ? (
        <div class="card mt-4 flex flex-col items-center p-6">
          <p class={cx("mb-3 text-sm font-bold uppercase tracking-wider", phase === "rec" ? "text-rose-600" : "text-gold-2")}>
            {phase === "prep" ? "Waktu persiapan" : rec.current ? "● Merekam" : "Bicara sekarang"}
          </p>
          <Ring value={left} max={phase === "prep" ? p.prepSeconds : p.responseSeconds} size={150} stroke={10} color={phase === "rec" ? "#e11d48" : "var(--color-gold)"} track="var(--color-line)">
            <span class="font-serif text-4xl font-bold tabular-nums text-ox">{formatClock(left)}</span>
          </Ring>
          {phase === "prep" ? <p class="mt-3 text-center text-[13px] text-muted">Buat catatan singkat kata kunci di kertas.</p> : null}
          {micError ? <p class="mt-3 text-center text-[13px] font-semibold text-bad">{micError}</p> : null}
        </div>
      ) : null}

      {phase === "review" ? (
        <div class="mt-4">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { id: "mine", label: "Rekaman saya" },
              { id: "model", label: "Model answer" },
            ]}
          />
          <div class="card mt-3 p-4">
            {tab === "mine" ? (
              blobUrl ? (
                <>
                  <audio controls src={blobUrl} class="w-full" />
                  <p class="mt-2 text-[13px] text-muted">Dengarkan: apakah lancar, jelas, dan menjawab semua bagian pertanyaan?</p>
                </>
              ) : (
                <p class="text-sm text-muted">Tidak ada rekaman. Bandingkan jawaban lisan Anda dengan model answer.</p>
              )
            ) : (
              <div class="text-[15px] leading-relaxed">
                <RichText text={p.modelAnswer} />
              </div>
            )}
          </div>
          <SectionTitle>Checklist penilaian diri</SectionTitle>
          <div class="card divide-y divide-line/70">
            {p.checklistItems.map((item, i) => (
              <button
                key={i}
                type="button"
                disabled={saved}
                onClick={() => setChecks((c) => c.map((v, j) => (j === i ? !v : v)))}
                class="press flex w-full items-start gap-3 px-4 py-3 text-left"
              >
                <span class={cx("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2", checks[i] ? "border-ok bg-ok text-white" : "border-slate-300")}>
                  {checks[i] ? <IconCheck size={15} stroke={3.5} /> : null}
                </span>
                <span class="text-[14.5px] leading-snug">{item}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {phase === "ready" && history.length > 0 ? <PastAttempts items={history} /> : null}

      <div class="h-28" />
      <div class="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/95 backdrop-blur-md">
        <div class="mx-auto flex max-w-xl gap-2 p-3">
          {phase === "ready" ? (
            <Button block size="lg" variant="gold" onClick={start}>
              <IconMic size={20} /> {p.prepSeconds > 0 ? "Mulai (persiapan dulu)" : "Mulai bicara"}
            </Button>
          ) : phase === "prep" ? (
            <Button block size="lg" onClick={() => void startRecording()}>
              Lewati persiapan
            </Button>
          ) : phase === "rec" ? (
            <Button block size="lg" onClick={stopRecording} class="!bg-rose-600">
              <IconSquare size={16} /> Selesai bicara
            </Button>
          ) : saved ? (
            <Button block size="lg" variant="outline" onClick={() => setPhase("ready")}>
              <IconCheck size={18} /> Tersimpan · latihan lagi
            </Button>
          ) : (
            <>
              <Button size="lg" variant="outline" onClick={start}>
                Ulangi
              </Button>
              <Button block size="lg" onClick={() => void save()}>
                Simpan latihan
              </Button>
            </>
          )}
        </div>
      </div>
    </Page>
  );
}

function PastAttempts({ items }: { items: SpeakingEntry[] }) {
  const [playing, setPlaying] = useState<{ id: string; url: string } | null>(null);
  useEffect(() => () => playing && URL.revokeObjectURL(playing.url), [playing]);
  const play = async (id: string) => {
    const b = await getRecording(id).catch(() => undefined);
    if (b) setPlaying({ id, url: URL.createObjectURL(b) });
  };
  const remove = (id: string) => {
    void deleteRecording(id).catch(() => undefined);
    update((st) => ({ ...st, speaking: st.speaking.map((x) => (x.id === id ? { ...x, hasRecording: false } : x)) }));
    if (playing?.id === id) setPlaying(null);
  };
  return (
    <>
      <SectionTitle>Latihan sebelumnya</SectionTitle>
      <div class="card divide-y divide-line/70">
        {items.slice(0, 10).map((x) => (
          <div key={x.id} class="px-4 py-3">
            <div class="flex items-center gap-3">
              <div class="min-w-0 flex-1">
                <p class="text-[14px] font-semibold text-ink">{relativeDay(x.at)}</p>
                <p class="text-xs text-muted">
                  {formatClock(x.seconds)} · checklist {x.checks.filter(Boolean).length}/{x.checks.length}
                </p>
              </div>
              {x.hasRecording ? (
                <>
                  <button type="button" onClick={() => void play(x.id)} aria-label="Putar" class="press grid h-10 w-10 place-items-center rounded-full bg-ox text-white">
                    <IconPlay size={16} />
                  </button>
                  <button type="button" onClick={() => remove(x.id)} aria-label="Hapus rekaman" class="press grid h-10 w-10 place-items-center rounded-full text-muted active:bg-paper">
                    <IconTrash size={18} />
                  </button>
                </>
              ) : null}
            </div>
            {playing?.id === x.id ? <audio controls autoplay src={playing.url} class="mt-2 w-full" /> : null}
          </div>
        ))}
      </div>
    </>
  );
}
