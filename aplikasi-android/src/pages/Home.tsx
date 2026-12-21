import type { ComponentChildren } from "preact";
import okta from "../assets/okta.jpg";
import {
  IconBolt,
  IconChevron,
  IconCompass,
  IconFlame,
  IconHeadphones,
  IconOpenBook,
  IconRepeat,
  IconStar,
} from "../components/icons";
import { Badge, Card, cx, ProgressBar, Ring, SectionTitle, useAsync } from "../components/ui";
import { nextLesson } from "../lib/curriculum";
import { getIndex } from "../lib/data";
import { LEVEL_LABEL, LEVEL_TO_PATH, PATH_LEVEL_INFO, SKILL_COLOR, SKILL_LABEL } from "../lib/labels";
import { XP_PER_LEVEL } from "../lib/logic";
import { latestBands, type PackSkill } from "../lib/packs";
import { navigate } from "../lib/router";
import { stats, useAppState } from "../lib/store";

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

function daysUntil(date: string | null): number | null {
  if (!date) return null;
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(y, m - 1, d).getTime();
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((t - today) / 86_400_000);
}

const QUOTES = [
  "Sedikit tapi setiap hari mengalahkan banyak tapi jarang.",
  "Oxford dimulai dari satu lesson hari ini.",
  "Kesalahan hari ini adalah jawaban benar besok.",
  "Dengarkan, baca, tulis, bicara — sedikit demi sedikit.",
  "Konsistensi adalah strategi IELTS terbaik.",
  "Band 7 dibangun dari ratusan soal kecil.",
  "Satu kata baru sehari = 365 kata setahun.",
];

export default function Home() {
  const s = useAppState();
  const st = stats(s);
  const { data: idx } = useAsync(getIndex, "index");
  const next = idx ? nextLesson(idx, s) : null;
  const goal = s.profile.dailyGoal;
  const left = daysUntil(s.profile.testDate);
  const quote = QUOTES[new Date().getDate() % QUOTES.length];
  const xpInto = st.xp % XP_PER_LEVEL;

  return (
    <div class="pb-nav min-h-dvh">
      {/* Kepala */}
      <header class="pt-safe mx-auto max-w-xl px-5">
        <div class="flex items-center gap-3 pt-5">
          <button type="button" onClick={() => navigate("/profil")} class="press relative shrink-0" aria-label="Profil">
            <img src={okta} alt="" width={52} height={52} class="h-[52px] w-[52px] rounded-full object-cover ring-2 ring-gold ring-offset-2 ring-offset-paper" />
          </button>
          <div class="min-w-0 flex-1">
            <p class="text-[13px] font-medium text-muted">{greeting()},</p>
            <p class="truncate font-serif text-[22px] font-bold leading-tight text-ox">{s.profile.name} 👋</p>
          </div>
          <div class="flex items-center gap-1 rounded-full bg-surface px-3 py-1.5 shadow-[var(--shadow-card)]">
            <IconFlame size={18} class={st.streak.current > 0 ? "text-orange-500" : "text-slate-300"} />
            <span class="text-sm font-bold tabular-nums text-ink">{st.streak.current}</span>
          </div>
        </div>
      </header>

      <main class="fade-in mx-auto max-w-xl px-4 pt-5">
        {/* Kartu utama */}
        <div class="relative overflow-hidden rounded-[1.6rem] bg-gradient-to-br from-ox via-ox-2 to-ox-3 p-5 text-white shadow-[var(--shadow-lift)]">
          <svg class="pointer-events-none absolute -right-8 -top-10 opacity-[0.08]" width="200" height="200" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.2">
            <path d="M22 9 12 4 2 9l10 5 10-5Z" />
            <path d="M6 11v5c3 2.5 9 2.5 12 0v-5" />
          </svg>
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">Okta Goes to Oxford</p>
          <div class="mt-3 flex items-center gap-4">
            <Ring value={Math.min(st.today, goal)} max={goal} size={84} stroke={8}>
              <div class="text-center leading-none">
                <div class="text-xl font-bold tabular-nums">{st.today}</div>
                <div class="mt-0.5 text-[10px] text-white/60">/{goal}</div>
              </div>
            </Ring>
            <div class="min-w-0 flex-1">
              <p class="text-[17px] font-semibold leading-snug">
                {st.today >= goal ? "Target hari ini tercapai! 🎉" : `${goal - st.today} aktivitas lagi untuk target hari ini`}
              </p>
              <p class="mt-1 text-[13px] leading-snug text-white/70">{quote}</p>
            </div>
          </div>
          <div class="mt-5 flex items-center gap-3">
            <span class="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold">
              <IconStar size={14} class="text-gold" /> Level {st.level}
            </span>
            <div class="flex-1">
              <ProgressBar value={xpInto} max={XP_PER_LEVEL} color="var(--color-gold)" h={6} />
            </div>
            <span class="text-xs tabular-nums text-white/70">{st.xp} XP</span>
          </div>
          {left !== null || s.profile.targetBand ? (
            <div class="mt-4 grid grid-cols-2 gap-2 text-center">
              <div class="rounded-2xl bg-white/10 py-2">
                <div class="text-lg font-bold">{s.profile.targetBand.toFixed(1)}</div>
                <div class="text-[11px] text-white/60">Target band</div>
              </div>
              <div class="rounded-2xl bg-white/10 py-2">
                <div class="text-lg font-bold">{left === null ? "—" : left > 0 ? left : left === 0 ? "Hari ini" : "Lewat"}</div>
                <div class="text-[11px] text-white/60">{left === null ? "Atur tanggal tes" : "Hari menuju tes"}</div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Lanjutkan */}
        <SectionTitle>Lanjutkan belajar</SectionTitle>
        {next ? (
          <Card onClick={() => navigate(`/lesson/${next.code}`, { fresh: true })} class="flex items-center gap-4 p-4">
            <div class="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white" style={{ background: SKILL_COLOR[next.skill] }}>
              <IconOpenBook size={26} />
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <Badge tone="gold">{LEVEL_LABEL[next.level]}</Badge>
                <Badge tone="muted">{SKILL_LABEL[next.skill]}</Badge>
              </div>
              <p class="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug text-ink">{next.title}</p>
              <p class="text-xs text-muted">
                {next.minutes} menit · {next.q} soal
              </p>
            </div>
            <IconChevron class="shrink-0 text-slate-300" />
          </Card>
        ) : idx ? (
          <Card class="p-4 text-sm text-muted">Semua lesson sudah selesai. Hebat! 🏆</Card>
        ) : (
          <div class="skeleton h-[92px]" />
        )}

        {idx ? <BandSummary bands={latestBands(s, idx.packs)} target={s.profile.targetBand} /> : null}

        {/* Aksi cepat */}
        <SectionTitle>Latihan cepat</SectionTitle>
        <div class="grid grid-cols-2 gap-3">
          <Quick
            title="Latihan Harian"
            sub="10 soal adaptif"
            icon={<IconBolt size={22} />}
            color="bg-gold text-ox"
            onClick={() => navigate("/latihan-harian", { fresh: true })}
          />
          <Quick
            title="Buku Kesalahan"
            sub={st.due > 0 ? `${st.due} siap direview` : st.mistakes > 0 ? `${st.mistakes} soal tersimpan` : "Masih kosong"}
            icon={<IconRepeat size={22} />}
            color="bg-rose-600 text-white"
            badge={st.due}
            onClick={() => navigate("/buku-kesalahan")}
          />
          <Quick title="Listening" sub="Rekaman & transkrip" icon={<IconHeadphones size={22} />} color="bg-blue-600 text-white" onClick={() => navigate("/listening")} />
          <Quick title="Reading" sub="Bacaan IELTS" icon={<IconOpenBook size={22} />} color="bg-teal-600 text-white" onClick={() => navigate("/reading")} />
        </div>

        {/* Tes penempatan */}
        {!s.diagnostic ? (
          <Card onClick={() => navigate("/diagnostic", { fresh: true })} class="mt-4 flex items-center gap-4 border border-gold/40 bg-gold-soft/60 p-4">
            <div class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gold text-ox">
              <IconCompass size={24} />
            </div>
            <div class="flex-1">
              <p class="font-semibold text-ink">Tes penempatan (±8 menit)</p>
              <p class="text-[13px] leading-snug text-muted">Cari tahu level Anda agar materi dimulai dari tempat yang tepat.</p>
            </div>
            <IconChevron class="text-gold-2" />
          </Card>
        ) : (
          <Card onClick={() => navigate("/belajar")} class="mt-4 flex items-center gap-4 p-4">
            <div class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ox/[0.07] text-ox">
              <IconCompass size={24} />
            </div>
            <div class="flex-1">
              <p class="text-[13px] text-muted">Level hasil tes penempatan</p>
              <p class="font-semibold text-ink">
                {LEVEL_LABEL[s.diagnostic.level]} · perkiraan band {PATH_LEVEL_INFO[LEVEL_TO_PATH[s.diagnostic.level]]?.band}
              </p>
            </div>
            <IconChevron class="text-slate-300" />
          </Card>
        )}
      </main>
    </div>
  );
}

/** Band tryout terakhir per skill dan langkah berikutnya, dari data nyata saja. */
function BandSummary({ bands, target }: { bands: Record<PackSkill, number | null>; target: number }) {
  const list = Object.entries(bands) as [PackSkill, number | null][];
  const weakest = list.filter((x): x is [PackSkill, number] => x[1] !== null).sort((a, b) => a[1] - b[1])[0];
  return (
    <>
      <SectionTitle>Band dari tryout</SectionTitle>
      <Card onClick={() => navigate("/tryout")} class="p-4">
        <div class="grid grid-cols-4 gap-2 text-center">
          {list.map(([k, b]) => (
            <div key={k}>
              <p class={cx("text-xl font-bold tabular-nums", b !== null && b >= target ? "text-ok" : "text-ox")}>{b?.toFixed(1) ?? "–"}</p>
              <p class="text-[12px] text-muted">{SKILL_LABEL[k]}</p>
            </div>
          ))}
        </div>
        <p class="mt-3 text-[13px] leading-snug text-muted">
          {!weakest
            ? "Belum ada hasil. Mulai dari Paket 1 untuk melihat posisi Anda."
            : weakest[1] < target
              ? `${SKILL_LABEL[weakest[0]]} masih ${(target - weakest[1]).toFixed(1)} di bawah target ${target.toFixed(1)}. Dahulukan skill ini.`
              : `Hasil terakhir sudah mencapai target ${target.toFixed(1)}. Coba paket yang lebih sulit.`}
        </p>
      </Card>
    </>
  );
}

function Quick({ title, sub, icon, color, onClick, badge }: { title: string; sub: string; icon: ComponentChildren; color: string; onClick: () => void; badge?: number }) {
  return (
    <Card onClick={onClick} class="relative p-4">
      <div class={cx("mb-3 grid h-11 w-11 place-items-center rounded-2xl", color)}>{icon}</div>
      <p class="text-[15px] font-semibold text-ink">{title}</p>
      <p class="text-[12.5px] text-muted">{sub}</p>
      {badge ? <span class="absolute right-3 top-3 grid h-6 min-w-6 place-items-center rounded-full bg-rose-600 px-1.5 text-xs font-bold text-white">{badge}</span> : null}
    </Card>
  );
}
