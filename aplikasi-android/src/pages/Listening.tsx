import { useState } from "preact/hooks";
import { AudioPlayer } from "../components/AudioPlayer";
import { IconCheck, IconHeadphones } from "../components/icons";
import { PassageQuestions, scoreOf } from "../components/PassageQuestions";
import { Inline } from "../components/RichText";
import { Badge, Button, ErrorBox, List, Page, Row, Skeleton, useAsync } from "../components/ui";
import { getIndex, getListening } from "../lib/data";
import { gradeRaw } from "../lib/grade";
import { LEVEL_LABEL, SECTION_LABEL } from "../lib/labels";
import { formatClock } from "../lib/logic";
import type { Route } from "../lib/router";
import { recordAnswer, saveLabScore, useAppState } from "../lib/store";
import type { ListeningFile } from "../lib/types";

export default function Listening({ route }: { route: Route }) {
  const code = route.parts[1];
  return code ? <Detail code={code} /> : <ListPage />;
}

function ListPage() {
  const s = useAppState();
  const { data: idx, error } = useAsync(getIndex, "index");
  if (error) return <Page title="Listening Lab"><ErrorBox message={error} /></Page>;
  if (!idx) return <Page title="Listening Lab"><Skeleton /></Page>;
  const sections = ["SECTION_1", "SECTION_2", "SECTION_3", "SECTION_4"];
  return (
    <Page title="Listening Lab" subtitle="Audio asli dengan transkrip">
      <p class="mb-4 px-1 text-[13px] leading-relaxed text-muted">
        Dengarkan rekaman lalu jawab soal. Mode latihan: boleh jeda dan ulang. Transkrip muncul setelah jawaban diperiksa.
      </p>
      {sections.map((sec) => {
        const items = idx.listening.filter((l) => l.section === sec);
        if (items.length === 0) return null;
        return (
          <section key={sec} class="mb-4">
            <h2 class="mb-2 px-1 text-[13px] font-bold uppercase tracking-wider text-muted">{SECTION_LABEL[sec]}</h2>
            <List>
              {items.map((l) => {
                const sc = s.listening[l.code];
                return (
                  <Row
                    key={l.code}
                    href={`/listening/${l.code}`}
                    icon={sc ? <IconCheck size={20} stroke={3} /> : <IconHeadphones size={20} />}
                    iconBg={sc ? "bg-ok-soft" : "bg-blue-50"}
                    iconColor={sc ? "text-ok" : "text-blue-600"}
                    title={l.title}
                    subtitle={`${LEVEL_LABEL[l.level]} · ${formatClock(l.seconds)} · ${l.q} soal${sc ? ` · terbaik ${sc.best}/${sc.total}` : ""}`}
                  />
                );
              })}
            </List>
          </section>
        );
      })}
    </Page>
  );
}

function Detail({ code }: { code: string }) {
  const { data: p, error } = useAsync(() => getListening(code), code);
  if (error) return <Page title="Listening"><ErrorBox message={error} /></Page>;
  if (!p) return <Page title="Memuat…"><Skeleton /></Page>;
  return <Workspace p={p} key={p.code} />;
}

function Workspace({ p }: { p: ListeningFile }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const answered = p.questions.filter((q) => (answers[q.code] ?? "").trim()).length;
  const score = checked ? scoreOf(p.questions, answers) : 0;

  const check = () => {
    for (const q of p.questions) {
      const raw = answers[q.code] ?? "";
      recordAnswer({ code: q.code, skill: "LISTENING", correct: gradeRaw(q, raw), submitted: raw || "(kosong)", src: "listening", ref: p.code });
    }
    saveLabScore("listening", p.code, scoreOf(p.questions, answers), p.questions.length);
    setChecked(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const retry = () => {
    setAnswers({});
    setChecked(false);
    setShowScript(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <Page title={p.title} subtitle={`${SECTION_LABEL[p.section]} · aksen ${p.accent}`}>
      <div class="sticky top-[calc(3.5rem+var(--sat))] z-20 -mx-4 bg-paper/95 px-4 pb-3 pt-1 backdrop-blur-md">
        <AudioPlayer src={p.audio} />
      </div>

      {checked ? (
        <div class="pop card mb-4 flex items-center gap-4 p-4">
          <div class="grid h-16 w-16 place-items-center rounded-full bg-ox font-serif text-xl font-bold text-white">
            {score}/{p.questions.length}
          </div>
          <div class="flex-1">
            <p class="font-semibold text-ink">{score === p.questions.length ? "Sempurna!" : "Hasil latihan"}</p>
            <p class="text-[13px] text-muted">Soal yang salah masuk Buku Kesalahan. Buka transkrip untuk mencari bagian yang terlewat.</p>
          </div>
        </div>
      ) : (
        <div class="mb-3 flex items-center gap-2 px-1">
          <Badge>{LEVEL_LABEL[p.level]}</Badge>
          <span class="text-xs text-muted">
            {answered}/{p.questions.length} dijawab
          </span>
        </div>
      )}

      <PassageQuestions questions={p.questions} answers={answers} onChange={(c, v) => setAnswers((a) => ({ ...a, [c]: v }))} checked={checked} />

      {checked ? (
        <div class="card mt-4 p-4">
          <button type="button" onClick={() => setShowScript(!showScript)} class="w-full text-left font-semibold text-ox">
            {showScript ? "Sembunyikan transkrip" : "Tampilkan transkrip"}
          </button>
          {showScript ? (
            <div class="mt-3 space-y-2.5 text-[15px] leading-relaxed">
              {p.script.map((t, i) => (
                <p key={i}>
                  <span class="font-semibold text-ox">{t.speaker}: </span>
                  <Inline text={t.text} />
                </p>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <div class="h-24" />
      <div class="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/95 backdrop-blur-md">
        <div class="mx-auto max-w-xl p-3">
          {checked ? (
            <Button block size="lg" variant="outline" onClick={retry}>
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
