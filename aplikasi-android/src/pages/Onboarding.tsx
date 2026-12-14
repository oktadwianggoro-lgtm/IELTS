import { useState } from "preact/hooks";
import okta from "../assets/okta.jpg";
import { IconCompass } from "../components/icons";
import { Button, cx } from "../components/ui";
import { pathForTargetBand, PATH_LEVEL_INFO } from "../lib/labels";
import { haptic } from "../lib/native";
import { navigate } from "../lib/router";
import { getState, update } from "../lib/store";
import { Chips } from "./Profile";

const BANDS = [5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];
const GOALS = [
  { n: 5, label: "Santai", hint: "±5 menit" },
  { n: 10, label: "Teratur", hint: "±10 menit" },
  { n: 15, label: "Serius", hint: "±15 menit" },
  { n: 30, label: "Intensif", hint: "±30 menit" },
];

export default function Onboarding() {
  const init = getState().profile;
  const [step, setStep] = useState(0);
  const [name, setName] = useState(init.name);
  const [band, setBand] = useState(init.targetBand);
  const [goal, setGoal] = useState(init.dailyGoal);
  const [date, setDate] = useState(init.testDate ?? "");

  const finish = (to: string) => {
    update((s) => ({
      ...s,
      onboarded: true,
      profile: { ...s.profile, name: name.trim() || "Okta", targetBand: band, dailyGoal: goal, testDate: date || null },
    }));
    haptic("ok");
    navigate(to, { replace: true });
  };
  const next = () => {
    haptic("tap");
    setStep(step + 1);
    window.scrollTo(0, 0);
  };
  const target = PATH_LEVEL_INFO[pathForTargetBand(band)];

  return (
    <div class="pt-safe pb-safe flex min-h-dvh flex-col bg-gradient-to-b from-ox via-ox-2 to-ox-3 text-white">
      <div class="mx-auto flex w-full max-w-xl flex-1 flex-col px-6 pt-10">
        <div class="mb-8 flex justify-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} class={cx("h-1.5 rounded-full transition-all", i === step ? "w-8 bg-gold" : "w-1.5 bg-white/30")} />
          ))}
        </div>

        <div class="fade-in flex-1" key={step}>
          {step === 0 ? (
            <div class="flex flex-col items-center text-center">
              <img src={okta} alt="" width={120} height={120} class="h-[120px] w-[120px] rounded-full object-cover ring-4 ring-gold/80 ring-offset-4 ring-offset-ox" />
              <p class="mt-8 text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Okta Goes to Oxford</p>
              <h1 class="mt-2 font-serif text-[30px] font-bold leading-tight">Belajar IELTS setiap hari, dari HP.</h1>
              <p class="mt-3 max-w-xs text-[15px] leading-relaxed text-white/75">
                106 lesson, 750+ soal, Listening, Reading, Writing, Speaking, dan tryout — semuanya offline.
              </p>
              <div class="mt-8 w-full text-left">
                <label for="nm" class="text-[13px] font-semibold text-white/70">
                  Nama panggilan
                </label>
                <input
                  id="nm"
                  value={name}
                  maxLength={24}
                  onInput={(e) => setName((e.target as HTMLInputElement).value)}
                  class="mt-1 w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-lg font-semibold text-white outline-none placeholder:text-white/40 focus:border-gold"
                  placeholder="Okta"
                />
              </div>
            </div>
          ) : step === 1 ? (
            <div>
              <h1 class="font-serif text-[28px] font-bold leading-tight">Apa target Anda?</h1>
              <p class="mt-2 text-[15px] text-white/70">Bisa diubah kapan saja di Profil.</p>
              <p class="mb-2 mt-7 text-[13px] font-semibold text-white/70">Target band IELTS</p>
              <div class="rounded-2xl bg-surface p-3">
                <Chips options={BANDS} value={band} format={(b) => b.toFixed(1)} onChange={setBand} />
              </div>
              {target ? <p class="mt-2 text-[13px] text-white/60">Setara CEFR {target.cefr}.</p> : null}
              <p class="mb-2 mt-7 text-[13px] font-semibold text-white/70">Tanggal ujian (opsional)</p>
              <input
                type="date"
                value={date}
                onInput={(e) => setDate((e.target as HTMLInputElement).value)}
                class="w-full rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-white outline-none [color-scheme:dark] focus:border-gold"
              />
            </div>
          ) : (
            <div>
              <h1 class="font-serif text-[28px] font-bold leading-tight">Berapa banyak per hari?</h1>
              <p class="mt-2 text-[15px] text-white/70">Konsisten lebih penting daripada banyak.</p>
              <div class="mt-7 grid grid-cols-2 gap-2.5">
                {GOALS.map((g) => (
                  <button
                    key={g.n}
                    type="button"
                    onClick={() => {
                      setGoal(g.n);
                      haptic("tap");
                    }}
                    class={cx("press rounded-2xl border p-4 text-left", goal === g.n ? "border-gold bg-gold text-ox" : "border-white/20 bg-white/10 text-white")}
                  >
                    <p class="text-2xl font-bold tabular-nums">{g.n}</p>
                    <p class="text-sm font-semibold">{g.label}</p>
                    <p class={cx("text-xs", goal === g.n ? "text-ox/70" : "text-white/60")}>soal · {g.hint}</p>
                  </button>
                ))}
              </div>
              <div class="mt-7 flex gap-3 rounded-2xl bg-white/10 p-4">
                <IconCompass size={22} class="shrink-0 text-gold" />
                <p class="text-[13.5px] leading-relaxed text-white/80">Ikuti tes penempatan singkat (±10 menit) agar aplikasi menyarankan jalur belajar yang pas untuk level Anda.</p>
              </div>
            </div>
          )}
        </div>

        <div class="space-y-2 pb-6 pt-6">
          {step < 2 ? (
            <Button block size="lg" variant="gold" onClick={next}>
              Lanjut
            </Button>
          ) : (
            <>
              <Button block size="lg" variant="gold" onClick={() => finish("/diagnostic")}>
                Ikuti tes penempatan
              </Button>
              <button type="button" onClick={() => finish("/")} class="press w-full py-3 text-sm font-semibold text-white/75">
                Lewati, mulai dari dasar
              </button>
            </>
          )}
          {step > 0 ? (
            <button type="button" onClick={() => setStep(step - 1)} class="press w-full py-2 text-sm font-semibold text-white/60">
              Kembali
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
