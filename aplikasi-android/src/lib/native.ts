import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { LocalNotifications } from "@capacitor/local-notifications";
import { getState, type Settings } from "./store";

const native = Capacitor.isNativePlatform();

// ---------------- Haptic ----------------
export function haptic(kind: "tap" | "ok" | "bad") {
  if (!native || !getState().settings.haptics) return;
  if (kind === "tap") void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
  else void Haptics.notification({ type: kind === "ok" ? NotificationType.Success : NotificationType.Error }).catch(() => undefined);
}

// ---------------- Toast ----------------
type ToastListener = (msg: string | null) => void;
const toastListeners = new Set<ToastListener>();
let toastTimer: ReturnType<typeof setTimeout> | null = null;
export function toast(msg: string) {
  for (const l of toastListeners) l(msg);
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    for (const l of toastListeners) l(null);
  }, 2600);
}
export function onToast(l: ToastListener) {
  toastListeners.add(l);
  return () => {
    toastListeners.delete(l);
  };
}

// ---------------- Tema ----------------
const mq = window.matchMedia("(prefers-color-scheme: dark)");
export function applyTheme(theme: Settings["theme"] = getState().settings.theme) {
  const dark = theme === "dark" || (theme === "system" && mq.matches);
  document.documentElement.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b1220" : "#f4f6fa");
  if (native) {
    // Ikon status bar: gelap di tema terang, terang di tema gelap.
    void SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => undefined);
  }
}
mq.addEventListener("change", () => applyTheme());

// ---------------- Pengingat belajar harian ----------------
const REMINDER_ID = 1001;
const MESSAGES = [
  "Waktunya belajar IELTS! 10 soal saja sudah cukup hari ini. 🎓",
  "Streak-mu menunggu. Satu lesson hari ini, {name}! 🔥",
  "Oxford dimulai dari latihan kecil hari ini. 📚",
];

/** Menjadwalkan / membatalkan notifikasi harian. Mengembalikan false bila izin ditolak. */
export async function syncReminder(s: Settings = getState().settings): Promise<boolean> {
  if (!native) return true;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
    if (!s.reminder) return true;
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== "granted") perm = await LocalNotifications.requestPermissions();
    if (perm.display !== "granted") return false;
    const [hour, minute] = s.reminderTime.split(":").map(Number);
    await LocalNotifications.schedule({
      notifications: [
        {
          id: REMINDER_ID,
          title: "Okta Goes to Oxford",
          body: MESSAGES[new Date().getDay() % MESSAGES.length].replace("{name}", getState().profile.name || "Kamu"),
          schedule: { on: { hour, minute }, repeats: true, allowWhileIdle: true },
          smallIcon: "ic_stat_icon",
          iconColor: "#002147",
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}
