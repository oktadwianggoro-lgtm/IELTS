import { useEffect, useRef, useState } from "preact/hooks";
import { IconCheck, IconClock, IconPen } from "../components/icons";
import { RichText } from "../components/RichText";
import { Badge, Button, cx, Empty, ErrorBox, List, Page, Row, SectionTitle, Segmented, Skeleton, useAsync } from "../components/ui";
import { getIndex, getWriting } from "../lib/data";
import { LEVEL_LABEL, relativeDay, WRITING_TYPE_LABEL } from "../lib/labels";
import { countWords, dayKey, formatClock } from "../lib/logic";
import { navigate, type Route } from "../lib/router";
import { getState, uid, update, useAppState, type WritingEntry } from "../lib/store";
import type { WritingFile } from "../lib/types";

export default function Writing({ route }: { route: Route }) {
  const [, a, b] = route.parts;
  if (a === "riwayat" && b) return <HistoryDetail id={b} />;
  return a ? <Detail code={a} /> : <ListPage />;
}

function ListPage() {
  const s = useAppState();
  const { data: idx, error } = useAsync(getIndex, "index");
  if (error) return <Page title="Writing Lab"><ErrorBox message={error} /></Page>;
  if (!idx) return <Page title="Writing Lab"><Skeleton /></Page>;
  const doneCodes = new Set(s.writing.map((w) => w.code));
  return (
    <Page title="Writing Lab" subtitle="Tulis, bandingkan, nilai diri">
      {(["TASK1_ACADEMIC", "TASK1_GENERAL_TRAINING", "TASK2"] as const).map((t) => (
        <section key={t} class="mb-4">
          <h2 class="mb-2 px-1 text-[13px] font-bold uppercase tracking-wider text-muted">{WRITING_TYPE_LABEL[t]}</h2>
          <List>
            {idx.writing
              .filter((w) => w.taskType === t)
              .map((w) => (
                <Row
                  key={w.code}
                  href={`/writing/${w.code}`}
                  icon={doneCodes.has(w.code) ? <IconCheck size={20} stroke={3} /> : <IconPen size={20} />}
                  iconBg={doneCodes.has(w.code) ? "bg-ok-soft" : "bg-purple-50"}
                  iconColor={doneCodes.has(w.code) ? "text-ok" : "text-purple-600"}
                  title={w.title}
                  subtitle={`${LEVEL_LABEL[w.level]} · min. ${w.minWords} kata · ${w.minutes} menit${s.writingDrafts[w.code] ? " · ada draf" : ""}`}
                />
              ))}
          </List>
        </section>
      ))}
      {s.writing.length > 0 ? (
        <>
          <SectionTitle>Riwayat tulisan</SectionTitle>
          <List>
            {[...s.writing]
              .reverse()
              .slice(0, 30)
              .map((w) => (
                <Row
                  key={w.id}
                  href={`/writing/riwayat/${w.id}`}
                  title={idx.writing.find((x) => x.code === w.code)?.title ?? w.code}
                  subtitle={`${relativeDay(w.at)} · ${w.words} kata · checklist ${w.checks.filter(Boolean).length}/${w.checks.length}`}
                />
              ))}
          </List>
        </>
      ) : null}
    </Page>
  );
}

function Detail({ code }: { code: string }) {
  const { data: t, error } = useAsync(() => getWriting(code), code);
  if (error) return <Page title="Writing"><ErrorBox message={error} /></Page>;
  if (!t) return <Page title="Memuat…"><Skeleton /></Page>;
  return <Workspace t={t} key={t.code} />;
}

export function TaskPrompt({ t }: { t: WritingFile }) {
  return (
    <div class="card p-4">
      <div class="mb-2 flex flex-wrap gap-1.5">
        <Badge tone="gold">{WRITING_TYPE_LABEL[t.taskType]}</Badge>
        <Badge>{LEVEL_LABEL[t.level]}</Badge>
        <Badge tone="muted">
          min. {t.minWords} kata · {t.suggestedMinutes} menit
        </Badge>
      </div>
      <div class="prose-lesson text-[15.5px]">
        <RichText text={t.prompt} />
      </div>
      {t.visualData ? (
        <div class="no-scrollbar -mx-4 mt-3 overflow-x-auto px-4">
          <table class="w-full min-w-max border-separate border-spacing-0 text-[13.5px]">
            <thead>
              <tr>
                {t.visualData.headers.map((h, i) => (
                  <th key={i} class="border-b-2 border-ox bg-ox/[0.05] px-2.5 py-2 text-left font-semibold text-ox">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.visualData.rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((c, ci) => (
                    <td key={ci} class={cx("border-b border-line px-2.5 py-2", ci === 0 ? "font-medium" : "tabular-nums")}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

function Workspace({ t }: { t: WritingFile }) {
  const [text, setText] = useState(() => getState().writingDrafts[t.code] ?? "");
  const [phase, setPhase] = useState<"write" | "review">("write");
  const [tab, setTab] = useState<"mine" | "sample">("mine");
  const [checks, setChecks] = useState<boolean[]>(() => t.checklistItems.map(() => false));
  const [seconds, setSeconds] = useState(0);
  const [saved, setSaved] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const words = countWords(text);

  // Timer berjalan selama menulis.
  useEffect(() => {
    if (phase !== "write") return;
    const id = setInterval(() => setSeconds((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);
  // Draf otomatis tersimpan (1 detik setelah berhenti mengetik).
  const onInput = (v: string) => {
    setText(v);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => update((s) => ({ ...s, writingDrafts: { ...s.writingDrafts, [t.code]: v } })), 1000);
  };
  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  const finish = () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setPhase("review");
    window.scrollTo(0, 0);
  };
  const save = () => {
    const entry: WritingEntry = { id: uid(), code: t.code, text, words, seconds, checks, at: Date.now() };
    update((s) => {
      const drafts = { ...s.writingDrafts };
      delete drafts[t.code];
      const k = dayKey();
      return { ...s, writing: [...s.writing, entry].slice(-100), writingDrafts: drafts, days: { ...s.days, [k]: (s.days[k] ?? 0) + 5 } };
    });
    setSaved(true);
  };
  const target = t.suggestedMinutes * 60;

  if (phase === "review")
    return (
      <Page title="Bandingkan & nilai diri" subtitle={t.title}>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { id: "mine", label: `Tulisan saya (${words})` },
            { id: "sample", label: "Contoh jawaban" },
          ]}
        />
        <div class="card mt-3 whitespace-pre-wrap p-4 text-[15.5px] leading-relaxed text-ink">
          {tab === "mine" ? text || <span class="text-muted">(kosong)</span> : <RichText text={t.sampleAnswer} />}
        </div>
        {tab === "mine" && words < t.minWords ? (
          <p class="mt-2 px-1 text-[13px] font-semibold text-bad">
            Kurang {t.minWords - words} kata dari minimum {t.minWords}. Di tes asli, tulisan yang terlalu pendek menurunkan skor.
          </p>
        ) : null}

        <SectionTitle>Checklist penilaian diri</SectionTitle>
        <div class="card divide-y divide-line/70">
          {t.checklistItems.map((item, i) => (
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
        <div class="h-28" />
        <div class="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/95 backdrop-blur-md">
          <div class="mx-auto flex max-w-xl gap-2 p-3">
            {saved ? (
              <Button block size="lg" onClick={() => navigate("/writing", { replace: true })}>
                <IconCheck size={18} /> Tersimpan — kembali
              </Button>
            ) : (
              <>
                <Button size="lg" variant="outline" onClick={() => setPhase("write")}>
                  Edit
                </Button>
                <Button block size="lg" onClick={save}>
                  Simpan hasil
                </Button>
              </>
            )}
          </div>
        </div>
      </Page>
    );

  return (
    <Page
      title={t.title}
      right={
        <span class={cx("mr-2 flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums", seconds > target ? "bg-bad-soft text-bad" : "bg-ox/[0.07] text-ox")}>
          <IconClock size={14} /> {formatClock(seconds)}
        </span>
      }
    >
      <TaskPrompt t={t} />
      <div class="mt-4">
        <textarea
          value={text}
          onInput={(e) => onInput((e.target as HTMLTextAreaElement).value)}
          placeholder="Mulai menulis jawaban Anda di sini…"
          spellcheck={false}
          autocapitalize="sentences"
          class="min-h-[50vh] w-full resize-none rounded-[1.25rem] border-2 border-line bg-surface p-4 text-[16px] leading-relaxed text-ink outline-none focus:border-ox"
        />
      </div>
      <div class="h-24" />
      <div class="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/95 backdrop-blur-md">
        <div class="mx-auto flex max-w-xl items-center gap-3 p-3">
          <div class="w-24 shrink-0">
            <p class={cx("text-lg font-bold tabular-nums leading-none", words >= t.minWords ? "text-ok" : "text-ink")}>{words}</p>
            <p class="text-[11px] text-muted">/ {t.minWords} kata</p>
          </div>
          <Button block size="lg" disabled={words < 10} onClick={finish}>
            Selesai & bandingkan
          </Button>
        </div>
      </div>
    </Page>
  );
}

function HistoryDetail({ id }: { id: string }) {
  const s = useAppState();
  const w = s.writing.find((x) => x.id === id);
  const { data: t } = useAsync(() => (w ? getWriting(w.code) : Promise.resolve(null)), w?.code ?? "none");
  if (!w) return <Page title="Riwayat"><Empty title="Tulisan tidak ditemukan" /></Page>;
  return (
    <Page title={t?.title ?? "Riwayat tulisan"} subtitle={`${relativeDay(w.at)} · ${w.words} kata · ${formatClock(w.seconds)}`}>
      <div class="card whitespace-pre-wrap p-4 text-[15.5px] leading-relaxed">{w.text}</div>
      {t ? (
        <>
          <SectionTitle>Checklist</SectionTitle>
          <div class="card divide-y divide-line/70">
            {t.checklistItems.map((item, i) => (
              <div key={i} class="flex items-start gap-3 px-4 py-3">
                <span class={cx("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md", w.checks[i] ? "bg-ok text-white" : "bg-slate-200")}>
                  {w.checks[i] ? <IconCheck size={13} stroke={3.5} /> : null}
                </span>
                <span class="text-[14px] leading-snug">{item}</span>
              </div>
            ))}
          </div>
          <SectionTitle>Contoh jawaban</SectionTitle>
          <div class="card p-4 text-[15px] leading-relaxed">
            <RichText text={t.sampleAnswer} />
          </div>
        </>
      ) : null}
      <div class="h-6" />
    </Page>
  );
}
