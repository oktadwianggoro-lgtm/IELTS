import { useMemo, useState } from "preact/hooks";
import { describeExpectedAnswer } from "../lib/grade";
import { orderingChips } from "../lib/ordering";
import { QTYPE_LABEL } from "../lib/labels";
import type { Question } from "../lib/types";
import { IconCheck, IconEye, IconX } from "./icons";
import { Inline, RichText } from "./RichText";
import { cx } from "./ui";

const TFNG = ["TRUE", "FALSE", "NOT GIVEN"];
const YNNG = ["YES", "NO", "NOT GIVEN"];

function OrderingInput({ q, value, onChange, disabled }: { q: Question; value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const spec = useMemo(() => orderingChips(q), [q]);
  // Urutan dipilih disimpan sebagai indeks agar kata yang sama tidak tertukar.
  const [picked, setPicked] = useState<number[]>([]);
  if (!spec) return <TextInput value={value} onChange={onChange} disabled={disabled} placeholder="Tulis urutannya, mis. B, D, A, C" />;
  const set = (next: number[]) => {
    setPicked(next);
    onChange(next.map((i) => spec.chips[i]).join(spec.joiner));
  };
  return (
    <div>
      <div class="mb-3 min-h-[56px] rounded-2xl border-2 border-dashed border-line bg-paper/60 p-2">
        {picked.length === 0 ? (
          <p class="px-2 py-2.5 text-sm text-muted">Ketuk potongan di bawah sesuai urutan…</p>
        ) : (
          <div class="flex flex-wrap gap-1.5">
            {picked.map((i, pos) => (
              <button
                key={`${i}-${pos}`}
                type="button"
                disabled={disabled}
                onClick={() => set(picked.filter((_, p) => p !== pos))}
                class="press pop rounded-xl bg-ox px-3 py-2 text-[15px] font-semibold text-white"
              >
                {spec.chips[i]}
              </button>
            ))}
          </div>
        )}
      </div>
      <div class="flex flex-wrap gap-1.5">
        {spec.chips.map((c, i) => {
          const used = picked.includes(i);
          return (
            <button
              key={i}
              type="button"
              disabled={disabled || used}
              onClick={() => set([...picked, i])}
              class={cx(
                "press rounded-xl border px-3 py-2 text-[15px] font-semibold",
                used ? "border-transparent bg-slate-100 text-slate-300" : "border-line bg-surface text-ink",
              )}
            >
              {c}
            </button>
          );
        })}
      </div>
      {picked.length > 0 && !disabled ? (
        <button type="button" onClick={() => set([])} class="mt-2 text-sm font-semibold text-ox-3">
          Ulangi urutan
        </button>
      ) : null}
    </div>
  );
}

function TextInput({ value, onChange, disabled, placeholder, onEnter }: { value: string; onChange: (v: string) => void; disabled?: boolean; placeholder?: string; onEnter?: () => void }) {
  return (
    <input
      value={value}
      disabled={disabled}
      onInput={(e) => onChange((e.target as HTMLInputElement).value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && onEnter) {
          (e.target as HTMLInputElement).blur();
          onEnter();
        }
      }}
      placeholder={placeholder ?? "Ketik jawaban…"}
      autocomplete="off"
      autocapitalize="off"
      spellcheck={false}
      enterkeyhint="done"
      class="h-14 w-full rounded-2xl border-2 border-line bg-surface px-4 text-ink outline-none transition-colors placeholder:text-slate-400 focus:border-ox disabled:bg-paper"
    />
  );
}

function Choice({ label, text, selected, state, onClick }: { label: string; text?: string; selected: boolean; state: "idle" | "right" | "wrong" | "dim"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      class={cx(
        "press flex w-full items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left",
        state === "right" && "border-ok bg-ok-soft",
        state === "wrong" && "border-bad bg-bad-soft",
        state === "dim" && "border-line bg-surface opacity-60",
        state === "idle" && (selected ? "border-ox bg-ox/[0.05]" : "border-line bg-surface"),
      )}
    >
      <span
        class={cx(
          "grid h-8 min-w-8 shrink-0 place-items-center rounded-xl px-1.5 text-sm font-bold",
          state === "right" ? "bg-ok text-white" : state === "wrong" ? "bg-bad text-white" : selected ? "bg-ox text-white" : "bg-slate-100 text-muted",
        )}
      >
        {state === "right" ? <IconCheck size={16} stroke={3} /> : state === "wrong" ? <IconX size={16} stroke={3} /> : label}
      </span>
      {text !== undefined ? <span class="text-[15px] leading-snug text-ink">{text}</span> : null}
    </button>
  );
}

/** Teks konteks (kutipan transkrip/bacaan) — bisa dilipat bila panjang. */
function Context({ text }: { text: string }) {
  const long = text.length > 420;
  const [open, setOpen] = useState(!long);
  return (
    <div class="mb-3 rounded-2xl bg-gold-soft/60 p-3.5 text-[14px] leading-relaxed text-ink">
      <div class={cx(!open && "line-clamp-4")}>
        <RichText text={text} />
      </div>
      {long ? (
        <button type="button" onClick={() => setOpen(!open)} class="mt-1 text-sm font-semibold text-gold-2">
          {open ? "Sembunyikan" : "Baca selengkapnya"}
        </button>
      ) : null}
    </div>
  );
}

export type QState = { checked: boolean; correct?: boolean };

/**
 * Satu soal: konteks, perintah, input sesuai tipe, lalu umpan balik
 * (benar/salah, jawaban yang diharapkan, penjelasan, bukti) setelah diperiksa.
 */
export function QuestionView({
  q,
  number,
  value,
  onChange,
  state,
  onEnter,
  hideFeedback,
  grouped,
}: {
  q: Question;
  number?: number;
  value: string;
  onChange: (v: string) => void;
  state: QState;
  onEnter?: () => void;
  /** Mode ujian: jawaban terkunci tetapi pembahasan ditampilkan nanti. */
  hideFeedback?: boolean;
  /** Instruksi dan daftar opsi sudah tampil di judul kelompok. */
  grouped?: boolean;
}) {
  const checked = state.checked && !hideFeedback;
  const locked = state.checked;
  const key = Array.isArray(q.answerKey) ? q.answerKey : [q.answerKey];

  let input;
  if (grouped && q.type === "MATCHING") {
    input = (
      <select
        value={value}
        disabled={locked}
        aria-label={number !== undefined ? `Jawaban soal ${number}` : "Jawaban"}
        onChange={(e) => onChange((e.target as HTMLSelectElement).value)}
        class="h-12 w-full rounded-2xl border-2 border-line bg-surface px-3 text-[15px] text-ink outline-none focus:border-ox disabled:opacity-70"
      >
        <option value="">Pilih jawaban…</option>
        {(q.options ?? []).map((o) => (
          <option key={o.id} value={o.id}>
            {o.id}. {o.text}
          </option>
        ))}
      </select>
    );
  } else if (q.type === "MULTIPLE_CHOICE" || q.type === "MATCHING") {
    input = (
      <div class="space-y-2">
        {(q.options ?? []).map((o) => {
          const isKey = key.includes(o.id);
          const sel = value === o.id;
          const st = !checked ? "idle" : isKey ? "right" : sel ? "wrong" : "dim";
          return <Choice key={o.id} label={o.id} text={o.text} selected={sel} state={st} onClick={() => !locked && onChange(o.id)} />;
        })}
      </div>
    );
  } else if (q.type === "TRUE_FALSE_NOT_GIVEN" || q.type === "YES_NO_NOT_GIVEN") {
    const opts = q.type === "TRUE_FALSE_NOT_GIVEN" ? TFNG : YNNG;
    input = (
      <div class="grid grid-cols-3 gap-2">
        {opts.map((o) => {
          const isKey = key.some((k) => k.toUpperCase() === o);
          const sel = value === o;
          const st = !checked ? "idle" : isKey ? "right" : sel ? "wrong" : "dim";
          return (
            <button
              key={o}
              type="button"
              onClick={() => !locked && onChange(o)}
              class={cx(
                "press rounded-2xl border-2 px-1 py-3 text-[13px] font-bold tracking-wide",
                st === "right" && "border-ok bg-ok-soft text-ok",
                st === "wrong" && "border-bad bg-bad-soft text-bad",
                st === "dim" && "border-line bg-surface text-muted opacity-60",
                st === "idle" && (sel ? "border-ox bg-ox text-white" : "border-line bg-surface text-ink"),
              )}
            >
              {o}
            </button>
          );
        })}
      </div>
    );
  } else if (q.type === "ORDERING") {
    input = <OrderingInput key={q.code} q={q} value={value} onChange={onChange} disabled={locked} />;
  } else {
    input = <TextInput value={value} onChange={onChange} disabled={locked} onEnter={onEnter} />;
  }

  return (
    <div>
      {q.prompt.context ? <Context text={q.prompt.context} /> : null}
      <div class="mb-1 flex items-center gap-2 text-xs font-semibold text-muted">
        {number !== undefined ? <span class="rounded-md bg-ox px-1.5 py-0.5 text-white">{number}</span> : null}
        <span>{QTYPE_LABEL[q.type] ?? q.type}</span>
        {q.wordLimit ? <span>· maks. {q.wordLimit} kata</span> : null}
      </div>
      {q.prompt.instructions && !grouped ? <p class="mb-1.5 text-[13px] italic leading-snug text-muted">{q.prompt.instructions}</p> : null}
      <div class="prose-lesson mb-4 text-[16.5px] font-medium text-ink">
        <RichText text={q.prompt.text} />
      </div>
      {input}
      {checked ? <Feedback q={q} correct={!!state.correct} /> : null}
    </div>
  );
}

export function Feedback({ q, correct }: { q: Question; correct: boolean }) {
  const [showEvidence, setShowEvidence] = useState(false);
  const showKey = !correct || q.prompt.group !== undefined || (q.type !== "MULTIPLE_CHOICE" && q.type !== "MATCHING" && !q.type.endsWith("NOT_GIVEN"));
  return (
    <div class={cx("pop mt-4 rounded-2xl p-4", correct ? "bg-ok-soft" : "bg-bad-soft")}>
      <p class={cx("flex items-center gap-2 font-bold", correct ? "text-ok" : "text-bad")}>
        {correct ? <IconCheck size={18} stroke={3} /> : <IconX size={18} stroke={3} />}
        {correct ? "Benar!" : "Belum tepat"}
      </p>
      {showKey ? (
        <p class="mt-2 text-[14px] text-ink">
          <span class="text-muted">Jawaban: </span>
          <span class="font-semibold">{describeExpectedAnswer(q)}</span>
        </p>
      ) : null}
      <div class="mt-2 text-[14px] leading-relaxed text-ink/90">
        <Inline text={q.explanation} />
      </div>
      {q.evidence ? (
        showEvidence ? (
          <p class="mt-2 rounded-xl bg-surface/70 p-2.5 text-[13px] italic text-ink/80">{q.evidence}</p>
        ) : (
          <button type="button" onClick={() => setShowEvidence(true)} class="mt-2 flex items-center gap-1 text-sm font-semibold text-ox-3">
            <IconEye size={16} /> Lihat bukti di teks
          </button>
        )
      ) : null}
    </div>
  );
}
