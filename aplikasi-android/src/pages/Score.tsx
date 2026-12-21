import { useState } from "preact/hooks";
import { DESCRIBED_BANDS, SPEAKING_DESCRIPTORS, WRITING_DESCRIPTORS } from "../../../lib/scoring/band-descriptors";
import { BAND_EXAMPLES, BAND_SCALE } from "../../../lib/scoring/band-examples";
import { interpretBands, SKILL_KEYS, type SkillKey } from "../../../lib/scoring/interpret-bands";
import { RichText } from "../components/RichText";
import { Card, cx, ErrorBox, Page, SectionTitle, Skeleton, useAsync } from "../components/ui";
import { getIndex } from "../lib/data";
import type { BandRow } from "../lib/types";

const TABS = [
  { id: "arti", label: "Arti band" },
  { id: "hitung", label: "Kalkulator" },
  { id: "mentah", label: "Listening & Reading" },
  { id: "writing", label: "Writing" },
  { id: "speaking", label: "Speaking" },
] as const;
type Tab = (typeof TABS)[number]["id"];
const NAME: Record<SkillKey, string> = { listening: "Listening", reading: "Reading", writing: "Writing", speaking: "Speaking" };
const STEPS = Array.from({ length: 19 }, (_, i) => 9 - i / 2);
const LEAD = "mb-3 px-1 text-[15px] leading-relaxed text-ink";

export default function Score() {
  const { data: idx, error } = useAsync(getIndex, "index");
  const [tab, setTab] = useState<Tab>("arti");
  if (error)
    return (
      <Page title="Skor IELTS">
        <ErrorBox message={error} />
      </Page>
    );
  if (!idx)
    return (
      <Page title="Skor IELTS">
        <Skeleton />
      </Page>
    );
  const [task1, task2, speaking] = BAND_EXAMPLES;
  return (
    <Page title="Skor IELTS" subtitle="Arti band dan cara menghitungnya">
      <div class="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            class={cx("press h-10 shrink-0 rounded-full px-4 text-[14px] font-semibold", tab === t.id ? "bg-ox text-white" : "bg-surface text-muted shadow-[var(--shadow-card)]")}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "arti" ? (
        <>
          <p class={LEAD}>Setiap skill dinilai 0–9, boleh setengah band. Skor akhir adalah rata-rata keempat skill, dibulatkan ke 0,5 terdekat.</p>
          <Card class="divide-y divide-line/70">
            {BAND_SCALE.map((b) => (
              <div key={b.band} class="flex gap-3 px-4 py-3">
                <span class="w-7 shrink-0 font-serif text-2xl font-bold leading-7 text-ox">{b.band}</span>
                <div>
                  <p class="font-semibold text-ink">{b.name}</p>
                  <p class="text-[14px] leading-snug text-muted">{b.ability.id}</p>
                </div>
              </div>
            ))}
          </Card>
          <SectionTitle>Jenis skor di aplikasi ini</SectionTitle>
          <Card class="space-y-2.5 p-4 text-[14.5px] leading-relaxed text-ink">
            <p>
              <b>Skor latihan:</b> jumlah benar di pelajaran, Lab, dan mode latihan. Tidak diubah menjadi band.
            </p>
            <p>
              <b>Estimasi band:</b> dari tryout Listening/Reading 40 soal dengan tabel konversi.
            </p>
            <p>
              <b>Penilaian diri:</b> band Writing/Speaking yang Anda pilih sendiri per kriteria.
            </p>
            <p>
              <b>Skor resmi:</b> hanya dari tes IELTS di pusat tes resmi. Aplikasi ini tidak bisa memberikannya.
            </p>
          </Card>
        </>
      ) : null}
      {tab === "hitung" ? <Calculator /> : null}
      {tab === "mentah" ? (
        <>
          <p class={LEAD}>
            Ada 40 soal. Jawaban benar bernilai 1 dan jawaban salah tidak mengurangi nilai. Batasnya sedikit berbeda antarversi tes, jadi tabel ini perkiraan.
          </p>
          <RawTable title="Listening" rows={idx.bandTables.LISTENING.ACADEMIC} />
          <RawTable title="Academic Reading" rows={idx.bandTables.READING.ACADEMIC} />
          <RawTable title="General Training Reading" rows={idx.bandTables.READING.GENERAL_TRAINING} />
          <p class="px-1 text-[13px] text-muted">
            Sumber: {idx.bandTables.source.LISTENING}; {idx.bandTables.source.READING}.
          </p>
        </>
      ) : null}
      {tab === "writing" ? (
        <>
          <p class={LEAD}>Empat kriteria berbobot sama. Task 2 lebih berat daripada Task 1; penilaian diri di aplikasi ini menghitungnya dua kali.</p>
          <Descriptors
            table={WRITING_DESCRIPTORS}
            names={[
              ["task1", "Task Achievement (Task 1)"],
              ["task2", "Task Response (Task 2)"],
              ["coherence", "Coherence & Cohesion"],
              ["lexical", "Lexical Resource"],
              ["grammar", "Grammatical Range & Accuracy"],
            ]}
          />
          <Examples set={task1} />
          <Examples set={task2} />
        </>
      ) : null}
      {tab === "speaking" ? (
        <>
          <p class={LEAD}>Empat kriteria berbobot sama, dinilai dari keseluruhan wawancara.</p>
          <Descriptors
            table={SPEAKING_DESCRIPTORS}
            names={[
              ["fluency", "Fluency & Coherence"],
              ["lexical", "Lexical Resource"],
              ["grammar", "Grammatical Range & Accuracy"],
              ["pronunciation", "Pronunciation"],
            ]}
          />
          <Examples set={speaking} />
        </>
      ) : null}
      <div class="h-6" />
    </Page>
  );
}

function RawTable({ title, rows }: { title: string; rows: BandRow[] }) {
  return (
    <Card class="mb-3 p-4">
      <table class="w-full text-[15px]">
        <caption class="mb-2 text-left font-bold text-ink">{title}</caption>
        <thead>
          <tr class="text-left text-[13px] text-muted">
            <th scope="col" class="pb-1 font-medium">
              Jumlah benar
            </th>
            <th scope="col" class="pb-1 text-right font-medium">
              Band
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.band} class="border-t border-line/70">
              <td class="py-1.5 tabular-nums">{r.min === r.max ? r.min : `${r.min}–${r.max}`}</td>
              <td class="py-1.5 text-right font-bold tabular-nums text-ox">{r.band.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function Calculator() {
  const [bands, setBands] = useState<Record<SkillKey, number>>({ listening: 6, reading: 6, writing: 6, speaking: 6 });
  const r = interpretBands(bands);
  return (
    <>
      <Card class="grid grid-cols-2 gap-3 p-4">
        {SKILL_KEYS.map((k) => (
          <label key={k} class="text-[14px] font-semibold text-ink">
            {NAME[k]}
            <select
              value={String(bands[k])}
              onChange={(e) => setBands({ ...bands, [k]: Number((e.target as HTMLSelectElement).value) })}
              class="mt-1 h-12 w-full rounded-xl border border-line bg-surface px-3 text-[16px]"
            >
              {STEPS.map((b) => (
                <option key={b} value={b}>
                  {b.toFixed(1)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </Card>
      <Card class="mt-3 p-4">
        <div class="flex items-center justify-between" role="status">
          <p class="font-semibold text-ink">Overall band</p>
          <p class="font-serif text-4xl font-bold tabular-nums text-ox">{r.overall.toFixed(1)}</p>
        </div>
        <p class="text-[14px] text-muted">
          Rata-rata {r.average.toLocaleString("id-ID", { maximumFractionDigits: 3 })}. Berakhiran ,25 naik ke setengah band; berakhiran ,75 naik ke band utuh.
        </p>
        {r.strongest.length ? (
          <p class="mt-3 text-[14.5px] text-ink">
            Terkuat: <b>{r.strongest.map((k) => NAME[k]).join(", ")}</b>. Terlemah: <b>{r.weakest.map((k) => NAME[k]).join(", ")}</b>.
          </p>
        ) : null}
        <ul class="mt-2 list-disc space-y-1.5 pl-5 text-[14.5px] leading-snug text-ink">
          {r.advice.map((a) => (
            <li key={a.id}>{a.id}</li>
          ))}
        </ul>
      </Card>
    </>
  );
}

function Descriptors({ table, names }: { table: Record<string, Record<number, { id: string }>>; names: [string, string][] }) {
  const [band, setBand] = useState<number>(6);
  return (
    <Card class="p-4">
      <h2 class="mb-2 font-bold text-ink">Deskriptor per band</h2>
      <BandPicker bands={[...DESCRIBED_BANDS].reverse()} value={band} onChange={setBand} />
      <dl class="mt-3 space-y-3">
        {names.map(([k, n]) => (
          <div key={k}>
            <dt class="text-[14.5px] font-semibold text-ink">{n}</dt>
            <dd class="text-[14.5px] leading-relaxed text-muted">{table[k][band].id}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function BandPicker({ bands, value, onChange }: { bands: number[]; value: number; onChange: (b: number) => void }) {
  return (
    <div class="flex gap-1.5">
      {bands.map((b) => (
        <button
          key={b}
          type="button"
          aria-pressed={b === value}
          aria-label={`Band ${b}`}
          onClick={() => onChange(b)}
          class={cx("press h-11 flex-1 rounded-xl text-[15px] font-bold", b === value ? "bg-ox text-white" : "bg-paper text-muted")}
        >
          {b}
        </button>
      ))}
    </div>
  );
}

function Examples({ set }: { set: (typeof BAND_EXAMPLES)[number] }) {
  const [band, setBand] = useState<number>(6);
  const ex = set.examples.find((e) => e.band === band)!;
  const notes: [string, string][] = [
    ["Kekuatan", ex.strengths.id],
    ["Kelemahan", ex.weaknesses.id],
    ...set.criteria.map((c, i): [string, string] => [c, ex.analysis[i].id]),
    ["Agar naik", ex.advice.id],
  ];
  return (
    <section>
      <SectionTitle>Contoh {set.title}</SectionTitle>
      <Card class="p-4">
        <p class="mb-3 whitespace-pre-line text-[14.5px] leading-relaxed text-muted">{set.prompt}</p>
        <BandPicker bands={set.examples.map((e) => e.band).sort((a, b) => a - b)} value={band} onChange={setBand} />
        <div class="mt-4 text-[15.5px] leading-relaxed text-ink">
          <RichText text={ex.text} />
        </div>
        <dl class="mt-4 space-y-3 border-t border-line pt-4 text-[14.5px] leading-relaxed">
          {notes.map(([k, v]) => (
            <div key={k}>
              <dt class="font-semibold text-ink">{k}</dt>
              <dd class="text-muted">{v}</dd>
            </div>
          ))}
        </dl>
        <p class="mt-3 text-[13px] text-muted">Band contoh adalah perkiraan penyusun, bukan nilai dari examiner.</p>
      </Card>
    </section>
  );
}
