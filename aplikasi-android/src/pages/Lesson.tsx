import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import { IconBookmark, IconCheck, IconChevron, IconSparkles, IconX } from "../components/icons";
import { QuizRunner, QuizSummary, type QuizResult } from "../components/QuizRunner";
import { Inline, RichText } from "../components/RichText";
import { Badge, Button, cx, ErrorBox, Page, Skeleton, useAsync } from "../components/ui";
import { lessonsOfPath } from "../lib/curriculum";
import { getIndex, getLesson } from "../lib/data";
import { LEVEL_LABEL, SKILL_COLOR, SKILL_LABEL } from "../lib/labels";
import { navigate, type Route } from "../lib/router";
import { haptic, toast } from "../lib/native";
import { completeLesson, openLesson, recordAnswer, toggleBookmark, useAppState } from "../lib/store";
import type { LessonFile } from "../lib/types";

export default function LessonPage({ route }: { route: Route }) {
  const code = route.parts[1] ?? "";
  const quiz = route.parts[2] === "kuis";
  const { data: lesson, error } = useAsync(() => getLesson(code), code);
  if (error) return <Page title="Lesson"><ErrorBox message={error} /></Page>;
  if (!lesson) return <Page title="Memuat…"><Skeleton lines={6} /></Page>;
  return quiz ? <LessonQuiz lesson={lesson} /> : <LessonReader lesson={lesson} />;
}

function Block({ title, icon, children, tone = "white" }: { title: string; icon?: ComponentChildren; children: ComponentChildren; tone?: "white" | "ox" | "gold" }) {
  return (
    <section
      class={cx(
        "mb-4 rounded-[1.25rem] p-4",
        tone === "white" && "card",
        tone === "ox" && "bg-ox text-white",
        tone === "gold" && "border border-gold/30 bg-gold-soft/70",
      )}
    >
      <h2 class={cx("mb-2.5 flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider", tone === "ox" ? "text-gold" : "text-muted")}>
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

function PracticePrompt({ n, prompt, hint }: { n: number; prompt: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <li class="rounded-2xl bg-paper p-3">
      <div class="flex gap-2.5">
        <span class="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-ox text-xs font-bold text-white">{n}</span>
        <div class="min-w-0 flex-1 text-[15px] leading-relaxed">
          <Inline text={prompt} />
          {hint ? (
            show ? (
              <p class="mt-1.5 rounded-xl bg-gold-soft px-2.5 py-1.5 text-[13px] text-ink/80">💡 {hint}</p>
            ) : (
              <button type="button" onClick={() => setShow(true)} class="mt-1 block text-[13px] font-semibold text-gold-2">
                Lihat petunjuk
              </button>
            )
          ) : null}
        </div>
      </div>
    </li>
  );
}

function LessonReader({ lesson }: { lesson: LessonFile }) {
  const s = useAppState();
  const c = lesson.content;
  const st = s.lessons[lesson.code];
  const marked = s.bookmarks.includes(lesson.code);
  const [ticks, setTicks] = useState<boolean[]>([]);
  useEffect(() => openLesson(lesson.code), [lesson.code]);

  return (
    <Page
      title={lesson.title}
      subtitle={`${LEVEL_LABEL[lesson.level]} · ${SKILL_LABEL[lesson.skill]}`}
      right={
        <button
          type="button"
          aria-label={marked ? "Hapus tanda" : "Tandai lesson"}
          aria-pressed={marked}
          onClick={() => {
            toggleBookmark(lesson.code);
            haptic("tap");
            toast(marked ? "Tanda dihapus." : "Lesson ditandai — lihat di tab Belajar.");
          }}
          class={cx("press grid h-11 w-11 shrink-0 place-items-center rounded-full active:bg-black/5", marked ? "text-gold-2" : "text-muted")}
        >
          <IconBookmark size={22} filled={marked} />
        </button>
      }
    >
      <div class="prose-lesson pb-24">
        {/* Pembuka */}
        <div class="card mb-4 overflow-hidden">
          <div class="h-1.5" style={{ background: SKILL_COLOR[lesson.skill] }} />
          <div class="p-4">
            <div class="mb-2 flex flex-wrap gap-1.5">
              <Badge tone="gold">{LEVEL_LABEL[lesson.level]}</Badge>
              <Badge>{SKILL_LABEL[lesson.skill]}</Badge>
              <Badge tone="muted">{lesson.minutes} menit</Badge>
              {st?.done ? <Badge tone="ok">Selesai · {st.best}/{st.total}</Badge> : null}
            </div>
            <h1 class="font-serif text-[22px] font-bold leading-snug text-ox">{lesson.title}</h1>
            <p class="mt-3 text-[13px] font-bold uppercase tracking-wider text-muted">Tujuan belajar</p>
            <ul class="mt-1.5 space-y-1.5">
              {lesson.objectives.map((o, i) => (
                <li key={i} class="flex gap-2 text-[15px] leading-snug">
                  <IconCheck size={18} class="mt-0.5 shrink-0 text-ok" stroke={3} />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Block title="Penjelasan">
          <RichText text={c.explanationId} />
        </Block>

        <Block title="Core concept" tone="ox" icon={<IconSparkles size={16} />}>
          <div class="text-white/95">
            <RichText text={c.coreConcept} />
          </div>
        </Block>

        <Block title="Contoh">
          <div class="space-y-3">
            {c.examples.map((e, i) => (
              <div key={i} class="rounded-2xl border border-line p-3">
                <p class="flex gap-2 text-[15px] font-medium text-ink">
                  <IconCheck size={18} class="mt-1 shrink-0 text-ok" stroke={3} />
                  <span>{e.correct}</span>
                </p>
                {e.incorrect ? (
                  <p class="mt-1.5 flex gap-2 text-[15px] text-bad">
                    <IconX size={18} class="mt-1 shrink-0" stroke={3} />
                    <span class="line-through decoration-bad/40">{e.incorrect}</span>
                  </p>
                ) : null}
                <p class="mt-2 border-t border-line pt-2 text-[14px] leading-relaxed text-muted">
                  <Inline text={e.reason} />
                </p>
              </div>
            ))}
          </div>
        </Block>

        {c.realWorldExample || c.ieltsExample ? (
          <Block title="Dalam praktik">
            {c.realWorldExample ? (
              <div class="mb-3">
                <p class="mb-1 text-[13px] font-semibold text-ox">Kehidupan sehari-hari</p>
                <RichText text={c.realWorldExample} />
              </div>
            ) : null}
            {c.ieltsExample ? (
              <div class="rounded-2xl bg-paper p-3">
                <p class="mb-1 text-[13px] font-semibold text-ox">Dalam tes IELTS</p>
                <RichText text={c.ieltsExample} />
              </div>
            ) : null}
          </Block>
        ) : null}

        {(c.tables ?? []).map((t, i) => (
          <Block key={i} title={t.title}>
            <div class="no-scrollbar -mx-4 overflow-x-auto px-4">
              <table class="w-full min-w-max border-separate border-spacing-0 text-[14px]">
                <thead>
                  <tr>
                    {t.headers.map((h, hi) => (
                      <th key={hi} class={cx("bg-ox px-3 py-2 text-left font-semibold text-white", hi === 0 && "rounded-l-xl", hi === t.headers.length - 1 && "rounded-r-xl")}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {t.rows.map((r, ri) => (
                    <tr key={ri} class={ri % 2 ? "bg-paper" : ""}>
                      {r.map((cell, ci) => (
                        <td key={ci} class="max-w-[16rem] px-3 py-2 align-top leading-snug">
                          <Inline text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Block>
        ))}

        <Block title="Kesalahan umum">
          <div class="space-y-2.5">
            {c.commonMistakes.map((m, i) => (
              <div key={i} class="rounded-2xl bg-paper p-3 text-[15px]">
                <p class="text-bad line-through decoration-bad/40">{m.mistake}</p>
                <p class="mt-1 font-semibold text-ok">→ {m.correction}</p>
                {m.note ? (
                  <p class="mt-1 text-[13.5px] leading-relaxed text-muted">
                    <Inline text={m.note} />
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </Block>

        <Block title="Strategi" tone="gold">
          <RichText text={c.strategy} />
        </Block>

        <Block title="Latihan terbimbing">
          <ol class="space-y-2">
            {c.guidedPractice.map((p, i) => (
              <PracticePrompt key={i} n={i + 1} prompt={p.prompt} hint={p.hint} />
            ))}
          </ol>
        </Block>
        <Block title="Latihan mandiri">
          <ol class="space-y-2">
            {c.independentPractice.map((p, i) => (
              <PracticePrompt key={i} n={i + 1} prompt={p.prompt} hint={p.hint} />
            ))}
          </ol>
          <p class="mt-2 text-[13px] text-muted">Kerjakan di buku catatan atau ucapkan dengan suara keras.</p>
        </Block>

        <Block title="Ringkasan">
          <RichText text={c.summary} />
          <p class="mt-4 text-[13px] font-bold uppercase tracking-wider text-muted">Cek pemahaman</p>
          <div class="mt-2 space-y-1.5">
            {c.checklist.map((item, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setTicks((t) => Object.assign([...t], { [i]: !t[i] }))}
                class="press flex w-full items-start gap-2.5 rounded-xl p-2 text-left active:bg-paper"
              >
                <span class={cx("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2", ticks[i] ? "border-ok bg-ok text-white" : "border-slate-300")}>
                  {ticks[i] ? <IconCheck size={14} stroke={3.5} /> : null}
                </span>
                <span class="text-[15px] leading-snug">{item}</span>
              </button>
            ))}
          </div>
        </Block>

        {c.applicationTask ? (
          <Block title="Tugas penerapan" tone="gold">
            <RichText text={c.applicationTask} />
          </Block>
        ) : null}
      </div>

      <div class="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/95 backdrop-blur-md">
        <div class="mx-auto max-w-xl p-3">
          <Button block size="lg" variant="gold" onClick={() => navigate(`/lesson/${lesson.code}/kuis`)}>
            {st?.done ? "Ulangi kuis" : "Mulai kuis"} · {lesson.questions.length} soal
            <IconChevron size={18} />
          </Button>
        </div>
      </div>
    </Page>
  );
}

function LessonQuiz({ lesson }: { lesson: LessonFile }) {
  const [results, setResults] = useState<QuizResult[] | null>(null);
  const { data: idx } = useAsync(getIndex, "index");

  if (results) {
    const score = results.filter((r) => r.correct).length;
    let next: string | null = null;
    if (idx) {
      const info = idx.lessons.find((l) => l.code === lesson.code);
      if (info) {
        const ls = lessonsOfPath(idx, info.pathCode);
        next = ls[ls.findIndex((l) => l.code === lesson.code) + 1]?.code ?? null;
      }
    }
    const wrong = results.length - score;
    return (
      <QuizSummary
        results={results}
        title={lesson.title}
        actions={
          <>
            {next ? (
              <Button block size="lg" onClick={() => navigate(`/lesson/${next}`, { replace: true, fresh: true })}>
                Lesson berikutnya <IconChevron size={18} />
              </Button>
            ) : null}
            <Button block size="lg" variant="outline" onClick={() => history.back()}>
              Kembali ke materi
            </Button>
          </>
        }
      >
        <p class="mt-4 rounded-2xl bg-surface px-4 py-3 text-sm text-muted shadow-[var(--shadow-card)]">
          {wrong > 0 ? `${wrong} soal yang salah masuk Buku Kesalahan untuk diulang nanti.` : "Sempurna! Tidak ada soal yang perlu diulang."}
        </p>
      </QuizSummary>
    );
  }

  return (
    <QuizRunner
      questions={lesson.questions}
      onQuit={() => history.back()}
      onAnswer={(r) =>
        recordAnswer({ code: r.q.code, skill: r.q.skill ?? lesson.skill, correct: r.correct, submitted: r.raw, src: "lesson", ref: lesson.code })
      }
      onFinish={(rs) => {
        completeLesson(lesson.code, rs.filter((r) => r.correct).length, rs.length);
        setResults(rs);
      }}
    />
  );
}
