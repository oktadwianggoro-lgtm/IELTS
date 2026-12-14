import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import okta from "../assets/okta.jpg";
import { Button, Card, cx, Page, SectionTitle, Segmented, Sheet } from "../components/ui";
import { applyTheme, haptic, syncReminder, toast } from "../lib/native";
import { clearRecordings } from "../lib/recordings";
import { exportState, importState, resetAll, update, useAppState, type Settings } from "../lib/store";

const BANDS = [5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];
const GOALS = [5, 10, 15, 20, 30];

export default function Profile() {
  const s = useAppState();
  const [sheet, setSheet] = useState<null | "backup" | "restore" | "reset">(null);
  const [restoreText, setRestoreText] = useState("");
  const [restoreErr, setRestoreErr] = useState<string | null>(null);
  const [resetWord, setResetWord] = useState("");

  const setProfile = (p: Partial<typeof s.profile>) => update((st) => ({ ...st, profile: { ...st.profile, ...p } }));
  const setSettings = (p: Partial<Settings>) => update((st) => ({ ...st, settings: { ...st.settings, ...p } }));

  const changeReminder = async (p: Partial<Settings>) => {
    const next = { ...s.settings, ...p };
    setSettings(p);
    const ok = await syncReminder(next);
    if (!ok && next.reminder) {
      setSettings({ reminder: false });
      toast("Izin notifikasi ditolak. Aktifkan di Pengaturan Android.");
    } else if (next.reminder) toast(`Pengingat aktif setiap hari pukul ${next.reminderTime}.`);
  };

  const copyBackup = async () => {
    try {
      await navigator.clipboard.writeText(exportState());
      toast("Cadangan disalin. Simpan di catatan atau kirim ke diri sendiri.");
      haptic("ok");
    } catch {
      setSheet("backup");
    }
  };

  return (
    <Page title="Profil & Pengaturan" noNav>
      <Card class="flex items-center gap-4 p-4">
        <img src={okta} alt="" width={64} height={64} class="h-16 w-16 rounded-full object-cover ring-2 ring-gold ring-offset-2 ring-offset-[var(--color-surface)]" />
        <div class="min-w-0 flex-1">
          <label class="text-xs font-semibold text-muted" for="nama">
            Nama panggilan
          </label>
          <input
            id="nama"
            value={s.profile.name}
            maxLength={24}
            onInput={(e) => setProfile({ name: (e.target as HTMLInputElement).value })}
            onBlur={(e) => !(e.target as HTMLInputElement).value.trim() && setProfile({ name: "Okta" })}
            class="w-full border-b border-line bg-transparent py-1 font-serif text-xl font-bold text-ox outline-none focus:border-gold"
          />
        </div>
      </Card>

      <SectionTitle>Target belajar</SectionTitle>
      <Card class="space-y-5 p-4">
        <Field label="Target band IELTS">
          <Chips options={BANDS} value={s.profile.targetBand} format={(b) => b.toFixed(1)} onChange={(b) => setProfile({ targetBand: b })} />
        </Field>
        <Field label="Target harian (soal/aktivitas)">
          <Chips options={GOALS} value={s.profile.dailyGoal} onChange={(g) => setProfile({ dailyGoal: g })} />
        </Field>
        <Field label="Tanggal ujian (opsional)">
          <div class="flex gap-2">
            <input
              type="date"
              value={s.profile.testDate ?? ""}
              onInput={(e) => setProfile({ testDate: (e.target as HTMLInputElement).value || null })}
              class="min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 py-2.5 text-ink outline-none focus:border-gold"
            />
            {s.profile.testDate ? (
              <Button variant="ghost" size="sm" onClick={() => setProfile({ testDate: null })}>
                Hapus
              </Button>
            ) : null}
          </div>
        </Field>
      </Card>

      <SectionTitle>Tampilan & suara</SectionTitle>
      <Card class="space-y-5 p-4">
        <Field label="Tema">
          <Segmented
            value={s.settings.theme}
            options={[
              { id: "system", label: "Ikuti sistem" },
              { id: "light", label: "Terang" },
              { id: "dark", label: "Gelap" },
            ]}
            onChange={(theme) => {
              setSettings({ theme });
              applyTheme(theme);
            }}
          />
        </Field>
        <Toggle label="Getar saat menjawab" hint="Umpan balik getar benar/salah." on={s.settings.haptics} onChange={(haptics) => setSettings({ haptics })} />
      </Card>

      <SectionTitle>Pengingat belajar</SectionTitle>
      <Card class="space-y-4 p-4">
        <Toggle label="Pengingat harian" hint="Notifikasi lokal di HP — tanpa internet." on={s.settings.reminder} onChange={(reminder) => void changeReminder({ reminder })} />
        {s.settings.reminder ? (
          <Field label="Jam pengingat">
            <input
              type="time"
              value={s.settings.reminderTime}
              onChange={(e) => {
                const v = (e.target as HTMLInputElement).value;
                if (v) void changeReminder({ reminderTime: v });
              }}
              class="rounded-xl border border-line bg-paper px-3 py-2.5 text-ink outline-none focus:border-gold"
            />
          </Field>
        ) : null}
      </Card>

      <SectionTitle>Data</SectionTitle>
      <Card class="space-y-2 p-4">
        <p class="text-[13px] leading-relaxed text-muted">
          Semua progres tersimpan hanya di HP ini (tanpa akun, tanpa server). Buat cadangan sebelum ganti HP atau menghapus aplikasi. Rekaman Speaking tidak ikut dicadangkan.
        </p>
        <div class="grid grid-cols-2 gap-2 pt-1">
          <Button variant="soft" onClick={() => void copyBackup()}>
            Salin cadangan
          </Button>
          <Button
            variant="soft"
            onClick={() => {
              setRestoreText("");
              setRestoreErr(null);
              setSheet("restore");
            }}
          >
            Pulihkan
          </Button>
        </div>
        <Button
          block
          variant="ghost"
          class="!text-bad"
          onClick={() => {
            setResetWord("");
            setSheet("reset");
          }}
        >
          Hapus semua progres
        </Button>
      </Card>

      <SectionTitle>Tentang</SectionTitle>
      <Card class="p-4 text-[13px] leading-relaxed text-muted">
        <p class="font-serif text-base font-bold text-ox">Okta Goes to Oxford</p>
        <p>Versi {__APP_VERSION__} · aplikasi belajar IELTS offline.</p>
        <p class="mt-2">Materi, soal, dan audio tersimpan di dalam aplikasi. Perkiraan band memakai tabel konversi skor mentah dan bukan skor resmi IELTS.</p>
      </Card>
      <div class="h-8" />

      <Sheet open={sheet === "backup"} onClose={() => setSheet(null)}>
        <p class="font-semibold text-ink">Salin cadangan secara manual</p>
        <p class="mb-2 text-xs text-muted">Tekan lama teks di bawah → Pilih semua → Salin.</p>
        <textarea readOnly value={sheet === "backup" ? exportState() : ""} class="h-40 w-full rounded-xl border border-line bg-paper p-2 font-mono text-[11px] text-ink" onFocus={(e) => (e.target as HTMLTextAreaElement).select()} />
        <Button block class="mt-3" onClick={() => setSheet(null)}>
          Selesai
        </Button>
      </Sheet>

      <Sheet open={sheet === "restore"} onClose={() => setSheet(null)}>
        <p class="font-semibold text-ink">Pulihkan dari cadangan</p>
        <p class="mb-2 text-xs text-muted">Tempel teks cadangan. Progres di HP ini akan diganti.</p>
        <textarea
          value={restoreText}
          onInput={(e) => {
            setRestoreText((e.target as HTMLTextAreaElement).value);
            setRestoreErr(null);
          }}
          placeholder='{"v":1,...}'
          class="h-36 w-full rounded-xl border border-line bg-paper p-2 font-mono text-[11px] text-ink outline-none focus:border-gold"
        />
        {restoreErr ? <p class="mt-1 text-xs font-semibold text-bad">{restoreErr}</p> : null}
        <div class="mt-3 grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            onClick={async () => {
              try {
                setRestoreText(await navigator.clipboard.readText());
              } catch {
                toast("Tidak bisa membaca clipboard — tempel manual (tekan lama).");
              }
            }}
          >
            Tempel
          </Button>
          <Button
            disabled={!restoreText.trim()}
            onClick={() => {
              try {
                importState(restoreText);
                applyTheme();
                void syncReminder();
                setSheet(null);
                haptic("ok");
                toast("Progres berhasil dipulihkan.");
              } catch (e) {
                setRestoreErr(e instanceof Error ? e.message : String(e));
                haptic("bad");
              }
            }}
          >
            Pulihkan
          </Button>
        </div>
      </Sheet>

      <Sheet open={sheet === "reset"} onClose={() => setSheet(null)}>
        <p class="font-serif text-xl font-bold text-bad">Hapus semua progres?</p>
        <p class="mt-1 text-sm text-muted">Lesson, skor, Buku Kesalahan, tulisan, rekaman, dan pengaturan akan dihapus permanen dari HP ini. Ketik HAPUS untuk konfirmasi.</p>
        <input
          value={resetWord}
          onInput={(e) => setResetWord((e.target as HTMLInputElement).value)}
          autoCapitalize="characters"
          class="mt-3 w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-ink outline-none focus:border-bad"
          placeholder="HAPUS"
        />
        <div class="mt-4 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => setSheet(null)}>
            Batal
          </Button>
          <Button
            class="!bg-bad"
            disabled={resetWord.trim().toUpperCase() !== "HAPUS"}
            onClick={async () => {
              await clearRecordings().catch(() => undefined);
              resetAll();
              applyTheme();
              await syncReminder();
              setSheet(null);
              location.replace("#/mulai");
            }}
          >
            Hapus
          </Button>
        </div>
      </Sheet>
    </Page>
  );
}

function Field({ label, children }: { label: string; children: ComponentChildren }) {
  return (
    <div>
      <p class="mb-2 text-[13px] font-semibold text-ink">{label}</p>
      {children}
    </div>
  );
}

export function Chips<T extends number>({ options, value, onChange, format }: { options: T[]; value: T; onChange: (v: T) => void; format?: (v: T) => string }) {
  return (
    <div class="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => {
            onChange(o);
            haptic("tap");
          }}
          class={cx("press min-w-12 rounded-full px-3 py-2 text-sm font-semibold tabular-nums", o === value ? "bg-ox text-white" : "bg-paper text-ink")}
        >
          {format ? format(o) : o}
        </button>
      ))}
    </div>
  );
}

function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} class="flex w-full items-center gap-3 text-left">
      <div class="min-w-0 flex-1">
        <p class="text-[14.5px] font-semibold text-ink">{label}</p>
        {hint ? <p class="text-xs text-muted">{hint}</p> : null}
      </div>
      <span class={cx("relative h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-ok" : "bg-slate-300 dark:bg-slate-600")}>
        <span class={cx("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform", on ? "translate-x-[22px]" : "translate-x-0.5")} />
      </span>
    </button>
  );
}
