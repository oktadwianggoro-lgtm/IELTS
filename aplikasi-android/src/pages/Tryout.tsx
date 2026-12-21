import { useEffect, useState } from "preact/hooks";
import { AudioPlayer } from "../components/AudioPlayer";
import { IconClock, IconFlag, IconLayers, IconTrophy } from "../components/icons";
import { PassageQuestions, scoreOf } from "../components/PassageQuestions";
import { QuestionView } from "../components/Question";
import { Badge, Button, Card, cx, ErrorBox, List, Page, Row, SectionTitle, Sheet, Skeleton, useAsync } from "../components/ui";
import { getIndex, getListening, getReading } from "../lib/data";
import { gradeRaw } from "../lib/grade";
import { EXAM_LABEL, relativeDay } from "../lib/labels";
import { FULL_TEST_QUESTIONS, formatClock, rawToBand } from "../lib/logic";
import { haptic, toast } from "../lib/native";
import { navigate, type Route } from "../lib/router";
import { getState, recordAnswer, uid, update, useAppState, type ExamMode, type TryoutEntry, type TryoutRun } from "../lib/store";
import type { ContentIndex, ListeningFile, Question, ReadingFile, TryoutInfo } from "../lib/types";
import { GroupHeader } from "../components/GroupHeader";
import { packProgress, TIER_LABEL, TIERS } from "../lib/packs";
import Pack, { ModeCards, PackMissing } from "./Pack";
import { PassageText } from "./Reading";

const KIND_LABEL = { SECTION_TEST: "Tes section", MINI_MOCK: "Mini mock", FULL_MOCK: "Full mock" } as const;

export default function Tryout({ route }: { route: Route }) {
  const code = route.parts[1];
  const { data: idx, error } = useAsync(getIndex, "index");
  if (error) return <Page title="Tryout"><ErrorBox message={error} /></Page>;
  if (!idx) return <Page title="Tryout"><Skeleton /></Page>;
  if (!code) return <ListPage idx={idx} />;
  if (code.startsWith("PAKET-")) {
    const p = idx.packs.find((x) => x.code === code);
    return p ? <Pack p={p} step={route.parts[2]} /> : <PackMissing />;
  }
  const t = idx.tryouts.find((x) => x.code === code);
  if (!t) return <Page title="Tryout"><ErrorBox message="Tryout tidak ditemukan." /></Page>;
  return <TryoutFlow t={t} idx={idx} key={t.code} />;
}

function ListPage({ idx }: { idx: ContentIndex }) {
  const s = useAppState();
  const run = s.tryoutRun;
  return (
    <Page title="Tryout" subtitle="30 paket lengkap dan tes pendek">
      {run ? (
        <Card onClick={() => navigate(`/tryout/${run.code}`)} class="mb-4 border border-gold/50 bg-gold-soft/70 p-4">
          <p class="text-[13px] font-bold uppercase tracking-wider text-gold-2">Sedang berjalan</p>
          <p class="mt-1 font-semibold text-ink">{idx.tryouts.find((t) => t.code === run.code)?.title}</p>
          <p class="text-[13px] text-muted">
            {run.mode === "PRACTICE" ? "Mode latihan · ketuk untuk melanjutkan" : run.deadline <= Date.now() ? "Waktu habis · ketuk untuk melihat hasil" : `Sisa waktu ${formatClock((run.deadline - Date.now()) / 1000)} · ketuk untuk melanjutkan`}
          </p>
        </Card>
      ) : null}
      <button type="button" onClick={() => navigate("/skor")} class="press mb-4 px-1 text-[14px] font-semibold text-ox underline underline-offset-2">
        Apa arti band 0–9 dan dari mana angkanya?
      </button>
      {TIERS.map((tier) => (
        <section key={tier} class="mb-5">
          <h2 class="mb-2 px-1 text-[15px] font-bold text-ink">{TIER_LABEL[tier]}</h2>
          <List>
            {idx.packs
              .filter((p) => p.tier === tier)
              .map((p) => {
                const r = packProgress(s, p);
                return (
                  <Row
                    key={p.code}
                    href={`/tryout/${p.code}`}
                    icon={<span class="text-[17px] font-bold tabular-nums">{Number(p.code.slice(-2))}</span>}
                    iconBg={r.done === 4 ? "bg-ok-soft" : "bg-gold-soft"}
                    iconColor={r.done === 4 ? "text-ok" : "text-gold-2"}
                    title={p.title.replace(/^Paket \d+ — /, "")}
                    subtitle={`Sasaran band ${p.targetBand}${r.done ? ` · ${r.done}/4 skill selesai` : ""}`}
                    right={r.overall !== null ? <span class="text-lg font-bold tabular-nums text-ox">{r.overall.toFixed(1)}</span> : undefined}
                  />
                );
              })}
          </List>
        </section>
      ))}
      <SectionTitle>Tes pendek</SectionTitle>
      {(["LISTENING", "READING"] as const).map((skill) => (
        <section key={skill} class="mb-4">
          <h2 class="mb-2 px-1 text-[13px] font-bold uppercase tracking-wider text-muted">{skill === "LISTENING" ? "Listening" : "Reading"}</h2>
          <List>
            {idx.tryouts
              .filter((t) => t.skill === skill && !t.pack)
              .map((t) => {
                const best = s.tryouts.filter((x) => x.code === t.code).sort((a, b) => b.raw - a.raw)[0];
                return (
                  <Row
                    key={t.code}
                    href={`/tryout/${t.code}`}
                    icon={<IconTrophy size={20} />}
                    iconBg="bg-gold-soft"
                    iconColor="text-gold-2"
                    title={t.title}
                    subtitle={`${KIND_LABEL[t.kind]} · ${EXAM_LABEL[t.examType]} · ${Math.round(t.seconds / 60)} menit · ${t.q} soal${best ? ` · terbaik ${best.raw}/${best.total}` : ""}`}
                  />
                );
              })}
          </List>
        </section>
      ))}
      {s.tryouts.length > 0 ? (
        <>
          <SectionTitle>Riwayat hasil</SectionTitle>
          <div class="card divide-y divide-line/70">
            {[...s.tryouts]
              .reverse()
              .slice(0, 20)
              .map((r) => (
                <div key={r.id} class="flex items-center justify-between px-4 py-3">
                  <div class="min-w-0">
                    <p class="truncate text-[14px] font-semibold text-ink">{idx.tryouts.find((t) => t.code === r.code)?.title ?? r.code}</p>
                    <p class="text-xs text-muted">
                      {relativeDay(r.at)} · {formatClock(r.seconds)}
                      {r.mode === "PRACTICE" ? " · latihan" : ""}
                    </p>
                  </div>
                  <div class="text-right">
                    <p class="font-bold tabular-nums text-ox">
                      {r.raw}/{r.total}
                    </p>
                    {r.band !== null ? <p class="text-xs font-semibold text-gold-2">Band {r.band.toFixed(1)}</p> : null}
                  </div>
                </div>
              ))}
          </div>
        </>
      ) : null}
    </Page>
  );
}

type Section = { kind: "listening"; file: ListeningFile } | { kind: "reading"; file: ReadingFile };

async function loadSections(t: TryoutInfo): Promise<Section[]> {
  return Promise.all(
    t.sections.map(async (s): Promise<Section> =>
      s.kind === "listening" ? { kind: "listening", file: await getListening(s.code) } : { kind: "reading", file: await getReading(s.code) },
    ),
  );
}

type Result = { entry: TryoutEntry; answers: Record<string, string> };

function TryoutFlow({ t, idx }: { t: TryoutInfo; idx: ContentIndex }) {
  const s = useAppState();
  const { data: sections, error } = useAsync(() => loadSections(t), t.code);
  const [result, setResult] = useState<Result | null>(null);
  const run = s.tryoutRun?.code === t.code ? s.tryoutRun : null;

  if (error) return <Page title={t.title}><ErrorBox message={error} /></Page>;
  if (!sections) return <Page title={t.title}><Skeleton /></Page>;
  if (result) return <ResultView t={t} idx={idx} sections={sections} result={result} />;
  if (run) return <Runner t={t} idx={idx} sections={sections} onDone={setResult} />;
  return <Intro t={t} />;
}

function Intro({ t }: { t: TryoutInfo }) {
  const s = useAppState();
  const other = s.tryoutRun && s.tryoutRun.code !== t.code ? s.tryoutRun : null;
  const start = (mode: ExamMode) => {
    update((st) => ({
      ...st,
      tryoutRun: { code: t.code, startedAt: Date.now(), deadline: Date.now() + t.seconds * 1000, answers: {}, flags: [], section: 0, played: [], mode, checked: [] },
    }));
    haptic("tap");
    window.scrollTo(0, 0);
  };
  return (
    <Page title={t.title} subtitle={`${t.pack ? "Paket 4 skill" : KIND_LABEL[t.kind]} · ${EXAM_LABEL[t.examType]}`}>
      <div class="card p-5">
        <div class="mb-4 grid grid-cols-3 gap-2 text-center">
          <div class="rounded-2xl bg-paper py-3">
            <p class="text-xl font-bold text-ox">{Math.round(t.seconds / 60)}</p>
            <p class="text-[11px] text-muted">menit</p>
          </div>
          <div class="rounded-2xl bg-paper py-3">
            <p class="text-xl font-bold text-ox">{t.q}</p>
            <p class="text-[11px] text-muted">soal</p>
          </div>
          <div class="rounded-2xl bg-paper py-3">
            <p class="text-xl font-bold text-ox">{t.sections.length}</p>
            <p class="text-[11px] text-muted">{t.skill === "LISTENING" ? "part" : "passage"}</p>
          </div>
        </div>
        <p class="text-[14.5px] leading-relaxed text-ink/90">{t.description}</p>
        <ul class="mt-4 space-y-1.5 text-[13.5px] text-muted">
          <li>• Jawaban tersimpan otomatis di HP ini.</li>
          {t.q === FULL_TEST_QUESTIONS ? <li>• Mode ujian 40 soal: hasil disertai perkiraan band (tabel IDP).</li> : <li>• Tes ini kurang dari 40 soal: hasil berupa skor, bukan band.</li>}
        </ul>
      </div>
      {other ? <p class="mt-3 px-1 text-[13px] font-semibold text-bad">Tryout lain sedang berjalan. Memulai yang ini akan membatalkan tryout tersebut.</p> : null}
      <div class="mt-4">
        <ModeCards
          onStart={start}
          exam={`${Math.round(t.seconds / 60)} menit. Timer tetap berjalan walau aplikasi ditutup${t.skill === "LISTENING" ? ", rekaman hanya diputar sekali" : ""}, dan jawaban dikirim otomatis saat waktu habis.`}
          practice={`Tanpa timer. Periksa jawaban per soal${t.skill === "LISTENING" ? " dan putar ulang rekaman" : ""}. Hasilnya tidak menjadi band.`}
        />
      </div>
      <div class="h-6" />
    </Page>
  );
}

function allQuestions(sections: Section[]): { q: Question; section: number; passage: string; kind: Section["kind"] }[] {
  return sections.flatMap((sec, i) => sec.file.questions.map((q) => ({ q, section: i, passage: sec.file.code, kind: sec.kind })));
}

function submit(t: TryoutInfo, idx: ContentIndex, sections: Section[], auto: boolean): Result | null {
  const run = getState().tryoutRun;
  if (!run || run.code !== t.code) return null;
  const qs = allQuestions(sections);
  let raw = 0;
  for (const { q, passage, kind } of qs) {
    const a = run.answers[q.code] ?? "";
    const ok = gradeRaw(q, a);
    if (ok) raw++;
    // Yang sudah diperiksa di mode latihan sudah tercatat saat itu.
    if (run.checked?.includes(q.code)) continue;
    recordAnswer({ code: q.code, skill: kind === "listening" ? "LISTENING" : "READING", correct: ok, submitted: a || "(kosong)", src: kind, ref: passage });
  }
  const practice = run.mode === "PRACTICE";
  const band = !practice && qs.length === FULL_TEST_QUESTIONS ? rawToBand(raw, idx.bandTables[t.skill][t.examType]) : null;
  const entry: TryoutEntry = {
    id: uid(),
    code: t.code,
    raw,
    total: qs.length,
    band,
    seconds: Math.round(((practice ? Date.now() : Math.min(Date.now(), run.deadline)) - run.startedAt) / 1000),
    at: Date.now(),
    mode: practice ? "PRACTICE" : "EXAM",
  };
  update((s) => ({ ...s, tryouts: [...s.tryouts, entry].slice(-100), tryoutRun: null }));
  if (auto) toast("Waktu habis — jawaban dikirim otomatis.");
  return { entry, answers: run.answers };
}

function Runner({ t, idx, sections, onDone }: { t: TryoutInfo; idx: ContentIndex; sections: Section[]; onDone: (r: Result) => void }) {
  const s = useAppState();
  const run = s.tryoutRun!;
  const [now, setNow] = useState(Date.now());
  const [navOpen, setNavOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [readTab, setReadTab] = useState<"text" | "q">("text");
  // Section yang audionya diputar di sesi ini: pemutar tetap tampil sampai pindah section.
  const [live, setLive] = useState<number[]>([]);
  const practice = run.mode === "PRACTICE";
  const left = Math.max(0, Math.ceil((run.deadline - now) / 1000));
  const check = (q: Question) => {
    const a = run.answers[q.code] ?? "";
    if (!a.trim() || run.checked?.includes(q.code)) return;
    const correct = gradeRaw(q, a);
    haptic(correct ? "ok" : "bad");
    update((st) => (st.tryoutRun ? { ...st, tryoutRun: { ...st.tryoutRun, checked: [...(st.tryoutRun.checked ?? []), q.code] } } : st));
    recordAnswer({ code: q.code, skill: cur.kind === "listening" ? "LISTENING" : "READING", correct, submitted: a, src: cur.kind, ref: cur.file.code });
  };
  const qs = allQuestions(sections);
  const answered = qs.filter(({ q }) => (run.answers[q.code] ?? "").trim()).length;
  const cur = sections[run.section];

  // Timer dari tenggat absolut: tetap benar setelah aplikasi diminimalkan.
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  useEffect(() => {
    if (left === 0 && !practice) {
      const r = submit(t, idx, sections, true);
      if (r) onDone(r);
    }
  }, [left === 0]);

  const setAnswer = (code: string, v: string) => update((st) => (st.tryoutRun ? { ...st, tryoutRun: { ...st.tryoutRun, answers: { ...st.tryoutRun.answers, [code]: v } } } : st));
  const toggleFlag = (code: string) =>
    update((st) =>
      st.tryoutRun
        ? { ...st, tryoutRun: { ...st.tryoutRun, flags: st.tryoutRun.flags.includes(code) ? st.tryoutRun.flags.filter((c) => c !== code) : [...st.tryoutRun.flags, code] } }
        : st,
    );
  const goSection = (i: number) => {
    update((st) => (st.tryoutRun ? { ...st, tryoutRun: { ...st.tryoutRun, section: i } } : st));
    setReadTab("text");
    setLive([]);
    window.scrollTo(0, 0);
  };
  const jump = (code: string, section: number) => {
    setNavOpen(false);
    if (section !== run.section) goSection(section);
    if (cur.kind === "reading" || sections[section].kind === "reading") setReadTab("q");
    setTimeout(() => document.getElementById(`q-${code}`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 80);
  };
  const markPlayed = () => update((st) => (st.tryoutRun ? { ...st, tryoutRun: { ...st.tryoutRun, played: [...new Set([...st.tryoutRun.played, run.section])] } } : st));

  const startNumber = qs.findIndex((x) => x.section === run.section) + 1;
  const sectionLabel = (i: number) => (sections[i].kind === "listening" ? `Part ${i + 1}` : `Passage ${i + 1}`);

  return (
    <div class="pb-safe min-h-dvh">
      <header class="pt-safe sticky top-0 z-30 border-b border-line/70 bg-paper/95 backdrop-blur-md">
        <div class="mx-auto flex h-14 max-w-xl items-center gap-2 px-3">
          <button type="button" onClick={() => history.back()} class="press rounded-full px-2 py-1.5 text-sm font-semibold text-muted active:bg-black/5">
            Jeda
          </button>
          {practice ? (
            <div class="mx-auto text-[15px] font-bold text-ox">Mode latihan</div>
          ) : (
            <div role="timer" class={cx("mx-auto flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[15px] font-bold tabular-nums", left <= 300 ? "bg-bad text-white" : "bg-ox text-white")}>
              <IconClock size={16} /> {formatClock(left)}
            </div>
          )}
          <button type="button" onClick={() => setNavOpen(true)} class="press flex items-center gap-1 rounded-full px-2.5 py-1.5 text-sm font-semibold text-ox active:bg-black/5">
            <IconLayers size={18} /> {answered}/{qs.length}
          </button>
        </div>
        {sections.length > 1 ? (
          <div class="no-scrollbar mx-auto flex max-w-xl gap-1.5 overflow-x-auto px-3 pb-2">
            {sections.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goSection(i)}
                class={cx("press shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold", i === run.section ? "bg-ox text-white" : "bg-surface text-muted shadow-[var(--shadow-card)]")}
              >
                {sectionLabel(i)}
              </button>
            ))}
          </div>
        ) : null}
      </header>

      <main class="fade-in mx-auto max-w-xl px-4 pt-4" key={run.section}>
        {cur.kind === "listening" ? (
          <>
            {!practice && run.played.includes(run.section) && !live.includes(run.section) ? (
              <div class="mb-4 rounded-2xl bg-ox/[0.06] p-3 text-[13px] text-muted">Rekaman {sectionLabel(run.section)} sudah diputar. Selesaikan jawaban Anda.</div>
            ) : (
              <div class="mb-4">
                <AudioPlayer
                  key={run.section}
                  src={cur.file.audio}
                  once={!practice}
                  onStart={() => {
                    setLive((l) => [...l, run.section]);
                    markPlayed();
                  }}
                  title={`${sectionLabel(run.section)} — ${cur.file.title}`}
                />
              </div>
            )}
            <QuestionsWithFlags qs={cur.file.questions} startNumber={startNumber} run={run} onChange={setAnswer} onFlag={toggleFlag} onCheck={practice ? check : undefined} />
          </>
        ) : (
          <>
            <div class="mb-3 flex rounded-2xl bg-slate-200/60 p-1 dark:bg-white/10">
              {(["text", "q"] as const).map((k) => (
                <button key={k} type="button" onClick={() => { setReadTab(k); window.scrollTo(0, 0); }} class={cx("press flex-1 rounded-xl py-2 text-sm font-semibold", readTab === k ? "bg-surface text-ox shadow-sm" : "text-muted")}>
                  {k === "text" ? "Teks bacaan" : `Soal ${startNumber}–${startNumber + cur.file.questions.length - 1}`}
                </button>
              ))}
            </div>
            {readTab === "text" ? <PassageText p={cur.file} /> : <QuestionsWithFlags qs={cur.file.questions} startNumber={startNumber} run={run} onChange={setAnswer} onFlag={toggleFlag} onCheck={practice ? check : undefined} />}
          </>
        )}
        <div class="h-28" />
      </main>

      <div class="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/95 backdrop-blur-md">
        <div class="mx-auto flex max-w-xl gap-2 p-3">
          {run.section < sections.length - 1 ? (
            <>
              <Button size="lg" variant="outline" onClick={() => setConfirm(true)}>
                Kirim
              </Button>
              <Button block size="lg" onClick={() => goSection(run.section + 1)}>
                {sectionLabel(run.section + 1)} →
              </Button>
            </>
          ) : (
            <Button block size="lg" variant="gold" onClick={() => setConfirm(true)}>
              Kirim jawaban
            </Button>
          )}
        </div>
      </div>

      <Sheet open={navOpen} onClose={() => setNavOpen(false)}>
        <p class="mb-1 font-semibold text-ink">Navigasi soal</p>
        <p class="mb-3 text-xs text-muted">Biru = dijawab · bendera = ditandai untuk dicek ulang</p>
        <div class="grid max-h-[50vh] grid-cols-8 gap-1.5 overflow-y-auto">
          {qs.map(({ q, section }, i) => {
            const a = (run.answers[q.code] ?? "").trim();
            const f = run.flags.includes(q.code);
            return (
              <button
                key={q.code}
                type="button"
                onClick={() => jump(q.code, section)}
                class={cx("press relative grid aspect-square place-items-center rounded-xl text-[13px] font-bold", a ? "bg-ox text-white" : "bg-paper text-muted", f && "ring-2 ring-gold")}
              >
                {i + 1}
                {f ? <span class="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-gold" /> : null}
              </button>
            );
          })}
        </div>
      </Sheet>

      <Sheet open={confirm} onClose={() => setConfirm(false)}>
        <p class="font-serif text-xl font-bold text-ox">Kirim jawaban sekarang?</p>
        <p class="mt-1 text-sm text-muted">
          {answered} dari {qs.length} soal dijawab{run.flags.length ? ` · ${run.flags.length} ditandai` : ""}.{practice ? "" : ` Sisa waktu ${formatClock(left)}.`}
        </p>
        <div class="mt-5 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            Periksa lagi
          </Button>
          <Button
            onClick={() => {
              const r = submit(t, idx, sections, false);
              setConfirm(false);
              if (r) {
                haptic("ok");
                onDone(r);
              }
            }}
          >
            Kirim
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

function QuestionsWithFlags({
  qs,
  startNumber,
  run,
  onChange,
  onFlag,
  onCheck,
}: {
  qs: Question[];
  startNumber: number;
  run: TryoutRun;
  onChange: (c: string, v: string) => void;
  onFlag: (c: string) => void;
  /** Mode latihan: periksa satu soal. */
  onCheck?: (q: Question) => void;
}) {
  return (
    <div class="space-y-3">
      {qs.map((q, i) => {
        const checked = run.checked?.includes(q.code) ?? false;
        const value = run.answers[q.code] ?? "";
        const flagged = run.flags.includes(q.code);
        return (
          <div key={q.code}>
            <GroupHeader questions={qs} index={i} startNumber={startNumber} />
            <div id={`q-${q.code}`} class="card relative p-4">
              <button
                type="button"
                onClick={() => onFlag(q.code)}
                aria-label="Tandai soal"
                aria-pressed={flagged}
                class={cx("press absolute right-1 top-1 grid h-11 w-11 place-items-center rounded-full", flagged ? "bg-gold-soft text-gold-2" : "text-slate-400")}
              >
                <IconFlag size={18} />
              </button>
              <QuestionView
                q={q}
                number={startNumber + i}
                value={value}
                onChange={(v) => onChange(q.code, v)}
                state={{ checked, correct: checked ? gradeRaw(q, value) : undefined }}
                grouped={q.prompt.group !== undefined}
              />
              {onCheck && !checked ? (
                <Button size="sm" variant="soft" class="mt-3" disabled={!value.trim()} onClick={() => onCheck(q)}>
                  Periksa
                </Button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ResultView({ t, idx, sections, result }: { t: TryoutInfo; idx: ContentIndex; sections: Section[]; result: Result }) {
  const { entry, answers } = result;
  const pct = Math.round((entry.raw / entry.total) * 100);
  let n = 1;
  return (
    <Page title="Hasil tryout" subtitle={t.title}>
      <div class="pop overflow-hidden rounded-[1.6rem] bg-gradient-to-br from-ox to-ox-3 p-6 text-center text-white shadow-[var(--shadow-lift)]">
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">{entry.band !== null ? "Perkiraan band" : "Skor"}</p>
        <p class="mt-1 font-serif text-6xl font-bold">{entry.band !== null ? entry.band.toFixed(1) : `${pct}%`}</p>
        <p class="mt-2 text-sm text-white/75">
          {entry.raw} dari {entry.total} benar · {formatClock(entry.seconds)}
        </p>
      </div>
      <p class="mt-3 px-1 text-[12px] leading-relaxed text-muted">
        {entry.mode === "PRACTICE"
          ? "Hasil mode latihan. Kerjakan mode ujian untuk mendapat perkiraan band."
          : entry.band !== null
          ? `Perkiraan dari skor mentah memakai tabel konversi ${idx.bandTables.source[t.skill]}. Ini bukan skor resmi IELTS.`
          : entry.total === FULL_TEST_QUESTIONS
            ? `Skor ${entry.raw} berada di bawah rentang tabel konversi ${idx.bandTables.source[t.skill]}, jadi band tidak diperkirakan. Terus berlatih — skor akan naik.`
            : "Tabel konversi band hanya berlaku untuk tes penuh 40 soal, jadi hasil ini ditampilkan sebagai skor."}
      </p>
      {sections.map((sec, i) => {
        const start = n;
        n += sec.file.questions.length;
        const score = scoreOf(sec.file.questions, answers);
        return (
          <section key={sec.file.code} class="mt-6">
            <div class="mb-2 flex items-center justify-between px-1">
              <h2 class="text-[15px] font-bold text-ink">
                {sec.kind === "listening" ? `Part ${i + 1}` : `Passage ${i + 1}`} · {sec.file.title}
              </h2>
              <Badge tone={score === sec.file.questions.length ? "ok" : "ox"}>
                {score}/{sec.file.questions.length}
              </Badge>
            </div>
            <PassageQuestions questions={sec.file.questions} answers={answers} onChange={() => undefined} checked startNumber={start} />
            <details class="card mt-3 p-4">
              <summary class="font-semibold text-ox">{sec.kind === "listening" ? "Transkrip rekaman" : "Teks bacaan"}</summary>
              <div class="mt-3">
                {sec.kind === "listening" ? (
                  <div class="space-y-2 text-[15px] leading-relaxed text-ink">
                    {sec.file.script.map((l, k) => (
                      <p key={k}>
                        <b>{l.speaker}:</b> {l.text}
                      </p>
                    ))}
                  </div>
                ) : (
                  <PassageText p={sec.file} />
                )}
              </div>
            </details>
          </section>
        );
      })}
      <div class="h-24" />
      <div class="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/95 backdrop-blur-md">
        <div class="mx-auto max-w-xl p-3">
          <Button block size="lg" onClick={() => navigate(t.pack ? `/tryout/${t.pack}` : "/tryout", { replace: true })}>
            {t.pack ? "Kembali ke paket" : "Selesai"}
          </Button>
        </div>
      </div>
    </Page>
  );
}
