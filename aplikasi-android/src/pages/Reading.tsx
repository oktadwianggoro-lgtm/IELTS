import { useState } from "preact/hooks";
import { IconCheck, IconOpenBook } from "../components/icons";
import { PassageQuestions, scoreOf } from "../components/PassageQuestions";
import { Inline } from "../components/RichText";
import { Badge, Button, ErrorBox, List, Page, Row, Segmented, Skeleton, useAsync } from "../components/ui";
import { getIndex, getReading } from "../lib/data";
import { gradeRaw } from "../lib/grade";
import { EXAM_LABEL, LEVEL_LABEL } from "../lib/labels";
import type { Route } from "../lib/router";
import { recordAnswer, saveLabScore, useAppState } from "../lib/store";
import type { ReadingFile } from "../lib/types";

export default function Reading({ route }: { route: Route }) {
  const code = route.parts[1];
  return code ? <Detail code={code} /> : <ListPage />;
}

function ListPage() {
  const s = useAppState();
  const { data: idx, error } = useAsync(getIndex, "index");
  if (error) return <Page title="Reading Lab"><ErrorBox message={error} /></Page>;
  if (!idx) return <Page title="Reading Lab"><Skeleton /></Page>;
  return (
    <Page title="Reading Lab" subtitle="Bacaan dengan ulasan berbasis bukti">
      {(["ACADEMIC", "GENERAL_TRAINING"] as const).map((ex) => (
        <section key={ex} class="mb-4">
          <h2 class="mb-2 px-1 text-[13px] font-bold uppercase tracking-wider text-muted">{EXAM_LABEL[ex]}</h2>
          <List>
            {idx.reading
              .filter((r) => r.examType === ex)
              .map((r) => {
                const sc = s.reading[r.code];
                return (
                  <Row
                    key={r.code}
                    href={`/reading/${r.code}`}
                    icon={sc ? <IconCheck size={20} stroke={3} /> : <IconOpenBook size={20} />}
                    iconBg={sc ? "bg-ok-soft" : "bg-teal-50"}
                    iconColor={sc ? "text-ok" : "text-teal-600"}
                    title={r.title}
                    subtitle={`${LEVEL_LABEL[r.level]} · ${r.q} soal${sc ? ` · terbaik ${sc.best}/${sc.total}` : ""}`}
                  />
                );
              })}
          </List>
        </section>
      ))}
    </Page>
  );
}

function Detail({ code }: { code: string }) {
  const { data: p, error } = useAsync(() => getReading(code), code);
  if (error) return <Page title="Reading"><ErrorBox message={error} /></Page>;
  if (!p) return <Page title="Memuat…"><Skeleton /></Page>;
  return <Workspace p={p} key={p.code} />;
}

export function PassageText({ p }: { p: ReadingFile }) {
  return (
    <article class="card p-4">
      <h2 class="mb-3 font-serif text-xl font-bold leading-snug text-ox">{p.title}</h2>
      <div class="space-y-3.5 text-[16px] leading-[1.75] text-ink">
        {p.paragraphs.map((para) => (
          <p key={para.label}>
            <span class="mr-1.5 inline-grid h-6 min-w-6 place-items-center rounded-md bg-ox px-1 align-[2px] text-xs font-bold text-white">{para.label}</span>
            <Inline text={para.text} />
          </p>
        ))}
      </div>
    </article>
  );
}

function Workspace({ p }: { p: ReadingFile }) {
  const [tab, setTab] = useState<"text" | "q">("text");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const answered = p.questions.filter((q) => (answers[q.code] ?? "").trim()).length;
  const score = checked ? scoreOf(p.questions, answers) : 0;

  const switchTab = (t: "text" | "q") => {
    setTab(t);
    window.scrollTo(0, 0);
  };
  const check = () => {
    for (const q of p.questions) {
      const raw = answers[q.code] ?? "";
      recordAnswer({ code: q.code, skill: "READING", correct: gradeRaw(q, raw), submitted: raw || "(kosong)", src: "reading", ref: p.code });
    }
    saveLabScore("reading", p.code, scoreOf(p.questions, answers), p.questions.length);
    setChecked(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Page title={p.title} subtitle={`${EXAM_LABEL[p.examType]} · ${LEVEL_LABEL[p.level]}`}>
      <div class="sticky top-[calc(3.5rem+var(--sat))] z-20 -mx-4 bg-paper/95 px-4 pb-3 pt-1 backdrop-blur-md">
        <Segmented
          value={tab}
          onChange={switchTab}
          options={[
            { id: "text", label: "Teks bacaan" },
            { id: "q", label: `Soal (${answered}/${p.questions.length})` },
          ]}
        />
      </div>

      {tab === "text" ? (
        <>
          <div class="mb-3 flex gap-1.5 px-1">
            <Badge tone="gold">{p.topic}</Badge>
          </div>
          <PassageText p={p} />
          <div class="h-24" />
        </>
      ) : (
        <>
          {checked ? (
            <div class="pop card mb-4 flex items-center gap-4 p-4">
              <div class="grid h-16 w-16 place-items-center rounded-full bg-ox font-serif text-xl font-bold text-white">
                {score}/{p.questions.length}
              </div>
              <p class="flex-1 text-[13px] text-muted">Ketuk "Lihat bukti di teks" pada tiap soal untuk melihat kalimat yang menjadi kunci jawaban.</p>
            </div>
          ) : null}
          <PassageQuestions questions={p.questions} answers={answers} onChange={(c, v) => setAnswers((a) => ({ ...a, [c]: v }))} checked={checked} />
          <div class="h-24" />
        </>
      )}

      <div class="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/95 backdrop-blur-md">
        <div class="mx-auto max-w-xl p-3">
          {tab === "text" ? (
            <Button block size="lg" onClick={() => switchTab("q")}>
              Ke soal
            </Button>
          ) : checked ? (
            <Button
              block
              size="lg"
              variant="outline"
              onClick={() => {
                setAnswers({});
                setChecked(false);
                switchTab("text");
              }}
            >
              Kerjakan ulang
            </Button>
          ) : (
            <Button block size="lg" disabled={answered === 0} onClick={check}>
              Periksa jawaban ({answered}/{p.questions.length})
            </Button>
          )}
        </div>
      </div>
    </Page>
  );
}
