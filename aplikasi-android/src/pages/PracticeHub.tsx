import { IconBolt, IconChevron, IconCompass, IconHeadphones, IconMic, IconOpenBook, IconPen, IconRepeat, IconTrophy } from "../components/icons";
import { Card, List, Row, SectionTitle, TabPage, useAsync } from "../components/ui";
import { getIndex } from "../lib/data";
import { navigate } from "../lib/router";
import { stats, useAppState } from "../lib/store";

export default function PracticeHub() {
  const s = useAppState();
  const st = stats(s);
  const { data: idx } = useAsync(getIndex, "index");
  const n = (k: "listening" | "reading" | "writing" | "speaking" | "tryouts") => (idx ? idx[k].length : 0);

  return (
    <TabPage title="Latihan">
      <Card onClick={() => navigate("/latihan-harian", { fresh: true })} class="relative overflow-hidden bg-gradient-to-br from-gold to-[#e0bf6d] p-5">
        <div class="relative z-10 flex items-center gap-4">
          <div class="grid h-14 w-14 place-items-center rounded-2xl bg-ox text-gold">
            <IconBolt size={28} />
          </div>
          <div class="flex-1">
            <p class="font-serif text-xl font-bold text-ox">Latihan Harian</p>
            <p class="text-[13px] leading-snug text-ox/75">10 soal adaptif: 50% kelemahan, 30% materi terbaru, 20% review.</p>
          </div>
          <IconChevron class="text-ox" />
        </div>
      </Card>

      <Card onClick={() => navigate("/buku-kesalahan")} class="mt-3 flex items-center gap-4 p-4">
        <div class="grid h-12 w-12 place-items-center rounded-2xl bg-rose-500 text-white">
          <IconRepeat size={24} />
        </div>
        <div class="flex-1">
          <p class="font-semibold text-ink">Buku Kesalahan</p>
          <p class="text-[13px] text-muted">
            {st.mistakes === 0 ? "Soal yang salah akan masuk ke sini" : `${st.mistakes} soal · ${st.due} siap direview`}
          </p>
        </div>
        {st.due > 0 ? <span class="grid h-7 min-w-7 place-items-center rounded-full bg-rose-500 px-2 text-sm font-bold text-white">{st.due}</span> : <IconChevron class="text-slate-300" />}
      </Card>

      <SectionTitle>Lab keterampilan</SectionTitle>
      <List>
        <Row href="/listening" icon={<IconHeadphones size={22} />} iconBg="bg-blue-50" iconColor="text-blue-600" title="Listening Lab" subtitle={`${n("listening")} rekaman · Part 1–4`} />
        <Row href="/reading" icon={<IconOpenBook size={22} />} iconBg="bg-teal-50" iconColor="text-teal-600" title="Reading Lab" subtitle={`${n("reading")} bacaan · Academic & General`} />
        <Row href="/writing" icon={<IconPen size={22} />} iconBg="bg-purple-50" iconColor="text-purple-600" title="Writing Lab" subtitle={`${n("writing")} tugas · contoh jawaban & checklist`} />
        <Row href="/speaking" icon={<IconMic size={22} />} iconBg="bg-rose-50" iconColor="text-rose-600" title="Speaking Lab" subtitle={`${n("speaking")} topik · rekam suaramu`} />
      </List>

      <SectionTitle>Ujian</SectionTitle>
      <List>
        <Row href="/tryout" icon={<IconTrophy size={22} />} iconBg="bg-gold-soft" iconColor="text-gold-2" title="Tryout" subtitle={`${n("tryouts")} simulasi dengan timer & estimasi band`} />
        <Row href="/diagnostic" icon={<IconCompass size={22} />} title="Tes penempatan" subtitle={s.diagnostic ? "Ulangi untuk memperbarui level" : "Temukan level awal Anda"} />
      </List>
    </TabPage>
  );
}
