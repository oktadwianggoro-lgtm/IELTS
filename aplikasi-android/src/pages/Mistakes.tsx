import { useEffect, useState } from "preact/hooks";
import { IconCheck, IconRepeat, IconX } from "../components/icons";
import { QuestionView } from "../components/Question";
import { RichText } from "../components/RichText";
import { Badge, Button, Empty, Page, ProgressBar, Skeleton } from "../components/ui";
import { gradeRaw } from "../lib/grade";
import { getLesson, getListening, getReading } from "../lib/data";
import { SKILL_LABEL } from "../lib/labels";
import type { SM2Quality } from "../lib/logic";
import { navigate, type Route } from "../lib/router";
import { getState, reviewMistake, stats, useAppState, type Mistake } from "../lib/store";
import type { Question } from "../lib/types";

export default function Mistakes({ route }: { route: Route }) {
  return route.parts[1] === "review" ? <Review /> : <Overview />;
}

function when(ms: number): string {
  const days = Math.ceil((ms - Date.now()) / 86_400_000);
  if (days <= 0) return "Siap direview";
  if (days === 1) return "Besok";
  return `${days} hari lagi`;
}

function Overview() {
  const s = useAppState();
  const st = stats(s);
  const items = Object.values(s.mistakes).sort((a, b) => a.next - b.next);
  return (
    <Page title="Buku Kesalahan">
      <div class="card mb-4 flex items-center gap-4 p-4">
        <div class="grid h-14 w-14 place-items-center rounded-2xl bg-rose-500 text-white">
          <IconRepeat size={26} />
        </div>
        <div class="flex-1">
          <p class="font-serif text-2xl font-bold text-ox">{st.due}</p>
          <p class="text-sm text-muted">soal siap direview dari {st.mistakes} tersimpan</p>
        </div>
      </div>
      <p class="mb-4 px-1 text-[13px] leading-relaxed text-muted">
        Soal yang salah dijadwalkan ulang dengan metode spaced repetition (SM-2): makin sering benar, makin jarang muncul. Setelah 3 kali benar dengan mudah, soal dianggap dikuasai.
      </p>
      {items.length === 0 ? (
        <Empty icon={<IconCheck size={26} stroke={3} />} title="Belum ada kesalahan" body="Soal yang Anda jawab salah akan otomatis tersimpan di sini." />
      ) : (
        <>
          <Button block size="lg" variant="gold" disabled={st.due === 0} onClick={() => navigate("/buku-kesalahan/review", { fresh: true })}>
            {st.due > 0 ? `Mulai review · ${st.due} soal` : "Belum ada yang jatuh tempo"}
          </Button>
          <div class="card mt-4 divide-y divide-line/70">
            {items.map((m) => (
              <div key={m.code} class="flex items-center justify-between gap-3 px-4 py-3">
                <div class="min-w-0">
                  <p class="truncate text-[14px] font-semibold text-ink">{m.code}</p>
                  <p class="text-xs text-muted">
                    {SKILL_LABEL[m.skill]} · jawaban terakhir: “{m.last.slice(0, 40)}”
                  </p>
                </div>
                <Badge tone={m.next <= Date.now() ? "bad" : "muted"}>{when(m.next)}</Badge>
              </div>
            ))}
          </div>
        </>
      )}
    </Page>
  );
}

type Card = { m: Mistake; q: Question; source?: { title: string; text: string } };

async function loadCard(m: Mistake): Promise<Card | null> {
  if (m.src === "lesson") {
    const l = await getLesson(m.ref);
    const q = l.questions.find((x) => x.code === m.code);
    return q ? { m, q } : null;
  }
  if (m.src === "reading") {
    const r = await getReading(m.ref);
    const q = r.questions.find((x) => x.code === m.code);
    return q ? { m, q, source: { title: r.title, text: r.paragraphs.map((p) => `**${p.label}** ${p.text}`).join("\n\n") } } : null;
  }
  const p = await getListening(m.ref);
  const q = p.questions.find((x) => x.code === m.code);
  return q ? { m, q, source: { title: `Transkrip — ${p.title}`, text: p.script.map((t) => `**${t.speaker}:** ${t.text}`).join("\n\n") } } : null;
}

function Review() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [i, setI] = useState(0);
  const [raw, setRaw] = useState("");
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [showSource, setShowSource] = useState(false);
  const [done, setDone] = useState({ ok: 0, n: 0 });

  useEffect(() => {
    const now = Date.now();
    const due = Object.values(getState().mistakes).filter((m) => m.next <= now).sort((a, b) => a.next - b.next).slice(0, 20);
    void Promise.all(due.map((m) => loadCard(m).catch(() => null))).then((cs) => setCards(cs.filter((c): c is Card => !!c)));
  }, []);

  if (!cards) return <Page title="Review" noNav><Skeleton /></Page>;
  if (cards.length === 0 || i >= cards.length)
    return (
      <Page title="Review selesai" noNav>
        <Empty
          icon={<IconCheck size={26} stroke={3} />}
          title={cards.length === 0 ? "Tidak ada soal jatuh tempo" : `Review selesai: ${done.ok}/${done.n} benar`}
          body="Soal akan muncul lagi sesuai jadwal."
          action={<Button onClick={() => navigate("/buku-kesalahan", { replace: true })}>Kembali</Button>}
        />
      </Page>
    );

  const c = cards[i];
  const next = (quality: SM2Quality) => {
    reviewMistake(c.m.code, quality, raw);
    setDone((d) => ({ ok: d.ok + (correct ? 1 : 0), n: d.n + 1 }));
    setI(i + 1);
    setRaw("");
    setChecked(false);
    setShowSource(false);
    window.scrollTo(0, 0);
  };
  const check = () => {
    if (!raw.trim()) return;
    setCorrect(gradeRaw(c.q, raw));
    setChecked(true);
  };

  return (
    <Page title="Review Buku Kesalahan" subtitle={`${i + 1} dari ${cards.length}`} noNav>
      <ProgressBar value={i} max={cards.length} color="var(--color-gold)" />
      <div class="card mt-4 p-4" key={c.m.code}>
        <p class="mb-3 text-xs text-muted">
          Jawaban Anda sebelumnya: <span class="font-semibold text-bad">“{c.m.last}”</span>
        </p>
        {c.source ? (
          <div class="mb-3">
            <button type="button" onClick={() => setShowSource(!showSource)} class="text-sm font-semibold text-ox-3">
              {showSource ? "Sembunyikan teks" : `Lihat teks: ${c.source.title}`}
            </button>
            {showSource ? (
              <div class="mt-2 max-h-80 overflow-y-auto rounded-2xl bg-paper p-3 text-[14px] leading-relaxed">
                <RichText text={c.source.text} />
              </div>
            ) : null}
          </div>
        ) : null}
        <QuestionView q={c.q} value={raw} onChange={setRaw} state={{ checked, correct }} onEnter={check} />
      </div>
      <div class="h-28" />
      <div class="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line/70 bg-surface/95 backdrop-blur-md">
        <div class="mx-auto max-w-xl p-3">
          {!checked ? (
            <Button block size="lg" disabled={!raw.trim()} onClick={check}>
              Periksa
            </Button>
          ) : !correct ? (
            <Button block size="lg" variant="gold" onClick={() => next(1)}>
              <IconX size={18} /> Ulangi besok
            </Button>
          ) : (
            <div>
              <p class="mb-2 text-center text-xs font-semibold text-muted">Seberapa mudah soal ini?</p>
              <div class="grid grid-cols-3 gap-2">
                <Button variant="outline" onClick={() => next(3)}>
                  Sulit
                </Button>
                <Button variant="soft" onClick={() => next(4)}>
                  Bisa
                </Button>
                <Button onClick={() => next(5)}>Mudah</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}
