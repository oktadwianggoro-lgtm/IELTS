import type { ComponentChildren } from "preact";
import { useMemo, useState } from "preact/hooks";
import { IconCompass } from "../components/icons";
import { QuizRunner, type QuizResult } from "../components/QuizRunner";
import { Button, ErrorBox, ProgressBar, Skeleton, useAsync } from "../components/ui";
import { getIndex, getQbank } from "../lib/data";
import { LEVEL_LABEL, LEVEL_TO_PATH, PATH_LEVEL_INFO, SKILL_LABEL } from "../lib/labels";
import { estimateDiagnostic, LEVEL_ORDER, shuffle, type DiagnosticEstimate } from "../lib/logic";
import { haptic } from "../lib/native";
import { goBack, navigate } from "../lib/router";
import { recordAnswer, update, useAppState } from "../lib/store";
import type { BankQuestion, Skill } from "../lib/types";

const PER_LEVEL = 4;

/** 4 soal per level (Starter → C1), skill sebanyak mungkin berbeda. */
function buildDiagnostic(bank: BankQuestion[]): BankQuestion[] {
  const out: BankQuestion[] = [];
  for (const level of LEVEL_ORDER) {
    const pool = shuffle(bank.filter((q) => q.level === level));
    const used = new Set<Skill>();
    const pick: BankQuestion[] = [];
    for (const q of pool) {
      if (pick.length >= PER_LEVEL) break;
      if (!used.has(q.skill)) {
        used.add(q.skill);
        pick.push(q);
      }
    }
    for (const q of pool) {
      if (pick.length >= PER_LEVEL) break;
      if (!pick.includes(q)) pick.push(q);
    }
    out.push(...pick);
  }
  return out; // urut naik dari mudah ke sulit, seperti tes penempatan
}

export default function Diagnostic() {
  const s = useAppState();
  const [phase, setPhase] = useState<"intro" | "run" | "done">("intro");
  const [est, setEst] = useState<DiagnosticEstimate | null>(null);
  const { data: bank, error } = useAsync(getQbank, "qbank");
  const [seed, setSeed] = useState(0);
  const questions = useMemo(() => (bank ? buildDiagnostic(bank) : []), [bank, seed]);

  if (error) return <Shell><ErrorBox message={error} /></Shell>;
  if (!bank) return <Shell><Skeleton /></Shell>;

  if (phase === "run")
    return (
      <QuizRunner
        questions={questions}
        showFeedback={false}
        onQuit={() => setPhase("intro")}
        onAnswer={(r) => {
          const q = r.q as BankQuestion;
          recordAnswer({ code: q.code, skill: q.skill, correct: r.correct, submitted: r.raw, src: "lesson", ref: q.lesson });
        }}
        onFinish={(results: QuizResult[]) => {
          const e = estimateDiagnostic(results.map((r) => ({ level: (r.q as BankQuestion).level, skill: (r.q as BankQuestion).skill, correct: r.correct })));
          update((st) => ({
            ...st,
            diagnostic: { level: e.level, confidence: e.confidence, at: Date.now(), skills: e.skills.map((k) => ({ skill: k.skill, percent: k.percent, total: k.total })) },
          }));
          setEst(e);
          haptic("ok");
          setPhase("done");
          window.scrollTo(0, 0);
        }}
      />
    );

  if (phase === "done" && est) return <Result est={est} />;

  return (
    <Shell>
      <div class="flex flex-col items-center text-center">
        <div class="mb-4 grid h-20 w-20 place-items-center rounded-full bg-gold-soft text-gold-2">
          <IconCompass size={38} />
        </div>
        <h1 class="font-serif text-[26px] font-bold leading-tight text-ox">Tes Penempatan</h1>
        <p class="mt-2 max-w-sm text-[15px] leading-relaxed text-muted">
          {questions.length} soal singkat dari level Starter sampai C1 untuk menentukan titik awal belajar Anda. Sekitar 10 menit, tanpa pembahasan di tengah tes.
        </p>
        {s.diagnostic ? (
          <p class="mt-3 rounded-full bg-ox/[0.06] px-3 py-1 text-[13px] font-semibold text-ox">Hasil terakhir: {LEVEL_LABEL[s.diagnostic.level]}</p>
        ) : null}
      </div>
      <ul class="card mt-6 space-y-2 p-4 text-[14px] text-ink/85">
        <li>• Soal makin sulit dari awal ke akhir — wajar bila bagian akhir terasa berat.</li>
        <li>• Jawab sebisanya; jangan menebak asal agar hasilnya akurat.</li>
        <li>• Soal yang salah masuk Buku Kesalahan untuk diulang nanti.</li>
      </ul>
      <div class="mt-6 space-y-2">
        <Button
          block
          size="lg"
          variant="gold"
          onClick={() => {
            setSeed((x) => x + 1);
            setPhase("run");
          }}
        >
          Mulai tes
        </Button>
        <Button block variant="ghost" onClick={() => (s.onboarded ? goBack() : navigate("/", { replace: true }))}>
          {s.onboarded ? "Nanti saja" : "Lewati, langsung belajar"}
        </Button>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: ComponentChildren }) {
  return <div class="pt-safe pb-safe fade-in mx-auto min-h-dvh max-w-xl px-5 pt-14">{children}</div>;
}

function Result({ est }: { est: DiagnosticEstimate }) {
  const { data: idx } = useAsync(getIndex, "index");
  const pathCode = LEVEL_TO_PATH[est.level];
  const info = PATH_LEVEL_INFO[pathCode];
  const path = idx?.paths.find((p) => p.code === pathCode);
  const total = est.skills.reduce((a, k) => a + k.total, 0);
  const correct = est.skills.reduce((a, k) => a + k.correct, 0);
  return (
    <Shell>
      <div class="pop overflow-hidden rounded-[1.6rem] bg-gradient-to-br from-ox to-ox-3 p-6 text-center text-white shadow-[var(--shadow-lift)]">
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Level Anda saat ini</p>
        <p class="mt-1 font-serif text-5xl font-bold">{LEVEL_LABEL[est.level]}</p>
        {info ? (
          <p class="mt-2 text-sm text-white/80">
            CEFR {info.cefr} · setara band {info.band}
          </p>
        ) : null}
        <p class="mt-1 text-xs text-white/60">
          {correct}/{total} benar · keyakinan perkiraan {Math.round(est.confidence * 100)}%
        </p>
      </div>
      <p class="mt-3 px-1 text-[12px] leading-relaxed text-muted">Perkiraan dari {total} soal; makin banyak latihan, makin akurat gambaran kemampuan Anda di menu Progres.</p>

      <h2 class="mb-2 mt-6 px-1 text-[13px] font-bold uppercase tracking-wider text-muted">Per keterampilan</h2>
      <div class="card space-y-3 p-4">
        {[...est.skills]
          .sort((a, b) => a.percent - b.percent)
          .map((k) => (
            <div key={k.skill}>
              <div class="mb-1 flex justify-between text-[13px]">
                <span class="font-semibold text-ink">{SKILL_LABEL[k.skill]}</span>
                <span class="tabular-nums text-muted">
                  {k.correct}/{k.total}
                </span>
              </div>
              <ProgressBar value={k.percent} color={k.percent >= 70 ? "var(--color-ok)" : k.percent >= 40 ? "var(--color-gold)" : "var(--color-bad)"} />
            </div>
          ))}
      </div>

      <div class="card mt-4 p-4">
        <p class="text-[13px] font-semibold text-muted">Jalur yang disarankan</p>
        <p class="mt-0.5 font-serif text-lg font-bold text-ox">{path?.title ?? pathCode}</p>
        {path ? <p class="mt-1 text-[13.5px] leading-relaxed text-muted">{path.description}</p> : null}
      </div>
      <div class="mt-6 space-y-2 pb-6">
        <Button block size="lg" onClick={() => navigate(`/jalur/${pathCode}`, { replace: true })}>
          Buka jalur belajar
        </Button>
        <Button block variant="ghost" onClick={() => navigate("/", { replace: true })}>
          Ke Beranda
        </Button>
      </div>
    </Shell>
  );
}
