import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import { IconFlame, IconSettings, IconStar, IconTrophy } from "../components/icons";
import { Card, cx, Empty, ProgressBar, SectionTitle, TabPage, useAsync } from "../components/ui";
import { getIndex } from "../lib/data";
import { LEVEL_LABEL, relativeDay, SKILL_LABEL } from "../lib/labels";
import { dayKey, formatClock, XP_PER_LEVEL } from "../lib/logic";
import { navigate } from "../lib/router";
import { achievements, skillAccuracy, stats, useAppState } from "../lib/store";
import type { Skill } from "../lib/types";

const DAYS = 14;
const WD = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export default function Progress() {
  const s = useAppState();
  const st = stats(s);
  const acc = skillAccuracy(s);
  const ach = achievements(s);
  const { data: idx } = useAsync(getIndex, "index");
  const accuracy = s.totals.answered ? Math.round((s.totals.correct / s.totals.answered) * 100) : null;
  const skills = (Object.keys(acc) as Skill[]).sort((a, b) => acc[b]!.n - acc[a]!.n);

  return (
    <TabPage
      title="Progres"
      right={
        <button type="button" onClick={() => navigate("/profil")} aria-label="Profil & pengaturan" class="press grid h-11 w-11 place-items-center rounded-full bg-surface text-ox shadow-[var(--shadow-card)]">
          <IconSettings size={22} />
        </button>
      }
    >
      {/* Ringkasan */}
      <div class="grid grid-cols-3 gap-2.5">
        <Stat icon={<IconFlame size={18} />} tone="text-orange-500" value={st.streak.current} label="hari beruntun" />
        <Stat icon={<IconStar size={18} />} tone="text-gold-2" value={st.level} label="level" />
        <Stat icon={<IconTrophy size={18} />} tone="text-ox" value={accuracy === null ? "–" : `${accuracy}%`} label="akurasi" />
      </div>
      <Card class="mt-3 p-4">
        <div class="mb-1.5 flex justify-between text-[13px]">
          <span class="font-semibold text-ink">Level {st.level}</span>
          <span class="tabular-nums text-muted">
            {st.xp % XP_PER_LEVEL}/{XP_PER_LEVEL} XP
          </span>
        </div>
        <ProgressBar value={st.xp % XP_PER_LEVEL} max={XP_PER_LEVEL} color="var(--color-gold)" />
        <p class="mt-2 text-xs text-muted">
          Total {st.xp} XP · rekor beruntun {st.streak.longest} hari
        </p>
      </Card>

      <SectionTitle>Aktivitas {DAYS} hari</SectionTitle>
      <ActivityChart days={s.days} goal={s.profile.dailyGoal} />

      <SectionTitle>Akurasi per keterampilan</SectionTitle>
      {skills.length ? (
        <Card class="space-y-3.5 p-4">
          {skills.map((k) => {
            const a = acc[k]!;
            return (
              <div key={k}>
                <div class="mb-1 flex justify-between text-[13px]">
                  <span class="font-semibold text-ink">{SKILL_LABEL[k]}</span>
                  <span class="tabular-nums text-muted">
                    {a.pct}% · {a.n} soal
                  </span>
                </div>
                <ProgressBar value={a.pct} />
              </div>
            );
          })}
          <p class="text-xs text-muted">Dihitung dari 400 jawaban terakhir.</p>
        </Card>
      ) : (
        <Empty title="Belum ada data" body="Kerjakan kuis lesson atau Latihan Harian untuk melihat akurasi Anda." />
      )}

      <SectionTitle>Ringkasan belajar</SectionTitle>
      <div class="grid grid-cols-2 gap-2.5">
        <Mini value={st.lessonsDone} label="lesson selesai" />
        <Mini value={s.totals.answered} label="soal dijawab" />
        <Mini value={st.labs} label="latihan skill" />
        <Mini value={st.mistakes} label="di Buku Kesalahan" />
      </div>
      {s.diagnostic ? (
        <p class="mt-3 px-1 text-[13px] text-muted">
          Tes penempatan terakhir: <b class="text-ink">{LEVEL_LABEL[s.diagnostic.level]}</b> ({relativeDay(s.diagnostic.at)})
        </p>
      ) : null}

      {s.tryouts.length ? (
        <>
          <SectionTitle action={<button type="button" class="text-[13px] font-semibold text-ox" onClick={() => navigate("/tryout")}>Semua</button>}>
            Tryout terakhir
          </SectionTitle>
          <div class="card divide-y divide-line/70">
            {[...s.tryouts]
              .reverse()
              .slice(0, 5)
              .map((r) => (
                <div key={r.id} class="flex items-center justify-between px-4 py-3">
                  <div class="min-w-0">
                    <p class="truncate text-[14px] font-semibold text-ink">{idx?.tryouts.find((t) => t.code === r.code)?.title ?? r.code}</p>
                    <p class="text-xs text-muted">
                      {relativeDay(r.at)} · {formatClock(r.seconds)}
                      {r.mode === "PRACTICE" ? " · latihan" : ""}
                    </p>
                  </div>
                  <p class="text-right font-bold tabular-nums text-ox">
                    {r.band !== null ? `Band ${r.band.toFixed(1)}` : `${r.raw}/${r.total}`}
                  </p>
                </div>
              ))}
          </div>
        </>
      ) : null}

      {s.packs.some((p) => p.at !== null) ? (
        <>
          <SectionTitle>Writing dan Speaking paket</SectionTitle>
          <div class="card divide-y divide-line/70">
            {[...s.packs]
              .reverse()
              .filter((p) => p.at !== null)
              .slice(0, 5)
              .map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigate(`/tryout/${p.pack}`)}
                  class="press flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                >
                  <span class="min-w-0">
                    <span class="block truncate text-[14px] font-semibold text-ink">
                      {SKILL_LABEL[p.skill]} · {idx?.packs.find((x) => x.code === p.pack)?.title ?? p.pack}
                    </span>
                    <span class="text-xs text-muted">{relativeDay(p.at!)}</span>
                  </span>
                  <span class="shrink-0 text-right font-bold tabular-nums text-ox">{p.band !== null ? `${p.band.toFixed(1)} (diri)` : "Belum dinilai"}</span>
                </button>
              ))}
          </div>
        </>
      ) : null}

      <SectionTitle>
        Pencapaian · {ach.filter((a) => a.ok).length}/{ach.length}
      </SectionTitle>
      <div class="grid grid-cols-3 gap-2.5">
        {ach.map((a) => (
          <div key={a.code} class={cx("card flex flex-col items-center px-2 py-3.5 text-center", !a.ok && "!bg-transparent !shadow-none ring-1 ring-line")}>
            <div class={cx("mb-2 grid h-11 w-11 place-items-center rounded-full", a.ok ? "bg-gold-soft text-gold-2" : "bg-paper text-muted")}>
              <IconTrophy size={20} />
            </div>
            <p class="text-[12px] font-bold leading-tight text-ink">{a.title}{a.ok ? "" : <span class="sr-only"> (belum tercapai)</span>}</p>
            <p class="mt-0.5 text-[10.5px] leading-tight text-muted">{a.desc}</p>
          </div>
        ))}
      </div>
      <div class="h-4" />
    </TabPage>
  );
}

function Stat({ icon, tone, value, label }: { icon: ComponentChildren; tone: string; value: string | number; label: string }) {
  return (
    <div class="card px-3 py-3.5">
      <div class={tone}>{icon}</div>
      <p class="mt-1.5 text-2xl font-bold tabular-nums leading-none text-ink">{value}</p>
      <p class="mt-1 text-[11px] text-muted">{label}</p>
    </div>
  );
}

function Mini({ value, label }: { value: number; label: string }) {
  return (
    <div class="card px-4 py-3">
      <p class="text-xl font-bold tabular-nums text-ox">{value}</p>
      <p class="text-[12px] text-muted">{label}</p>
    </div>
  );
}

/** Batang aktivitas harian (satu seri). Ketuk batang untuk melihat angkanya. */
function ActivityChart({ days, goal }: { days: Record<string, number>; goal: number }) {
  const today = new Date();
  const data = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (DAYS - 1 - i));
    return { key: dayKey(d), d, n: days[dayKey(d)] ?? 0 };
  });
  const [sel, setSel] = useState<number | null>(null);
  const total = data.reduce((a, x) => a + x.n, 0);
  const active = data.filter((x) => x.n > 0).length;
  const max = Math.max(goal, ...data.map((x) => x.n), 1);
  const W = 320;
  const H = 120;
  const slot = W / DAYS;
  const bw = Math.min(14, slot - 6);
  const y = (n: number) => H - (n / max) * H;
  const shown = sel ?? DAYS - 1;

  return (
    <Card class="p-4">
      <div class="mb-3 flex items-baseline justify-between">
        <div>
          <p class="text-[13px] text-muted">{shown === DAYS - 1 ? "Hari ini" : `${WD[data[shown].d.getDay()]}, ${data[shown].d.getDate()}/${data[shown].d.getMonth() + 1}`}</p>
          <p class="text-xl font-bold tabular-nums text-ink">
            {data[shown].n} <span class="text-sm font-medium text-muted">aktivitas</span>
          </p>
        </div>
        <p class="text-right text-xs text-muted">
          {active}/{DAYS} hari aktif
          <br />
          {total} total
        </p>
      </div>
      {total === 0 ? (
        <p class="py-6 text-center text-sm text-muted">Belum ada aktivitas. Satu kuis hari ini akan muncul di sini.</p>
      ) : (
        <svg viewBox={`0 0 ${W} ${H + 18}`} class="w-full" role="img" aria-label={`Aktivitas ${DAYS} hari terakhir, total ${total}`}>
          {/* Garis target harian */}
          <line x1={0} x2={W} y1={y(goal)} y2={y(goal)} class="stroke-gold" stroke-width={1} stroke-dasharray="3 3" opacity={0.8} />
          <text x={0} y={y(goal) - 3} text-anchor="start" class="fill-gold-2" style={{ fontSize: "9px" }}>
            target {goal}
          </text>
          <line x1={0} x2={W} y1={H} y2={H} class="stroke-line" stroke-width={1} />
          {data.map((x, i) => {
            const cx0 = slot * i + slot / 2;
            const h = x.n ? Math.max(4, H - y(x.n)) : 0;
            const on = i === shown;
            return (
              <g key={x.key} onClick={() => setSel(i === sel ? null : i)} style={{ cursor: "pointer" }}>
                <rect x={slot * i} y={0} width={slot} height={H + 18} fill="transparent" />
                {h ? (
                  <path
                    d={`M${cx0 - bw / 2},${H} v${-(h - 4)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 v${h - 4} z`}
                    class={on ? "fill-ox dark:fill-gold" : "fill-ox/45 dark:fill-gold/50"}
                  />
                ) : (
                  <circle cx={cx0} cy={H - 2} r={1.5} class="fill-line" />
                )}
                {i % 2 === (DAYS - 1) % 2 ? (
                  <text x={cx0} y={H + 13} text-anchor="middle" class={on ? "fill-ink" : "fill-muted"} style={{ fontSize: "9px", fontWeight: on ? 700 : 400 }}>
                    {x.d.getDate()}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
      )}
      <p class="mt-1 text-[11px] text-muted">Aktivitas = soal dijawab + latihan diselesaikan. Ketuk batang untuk detail.</p>
    </Card>
  );
}
