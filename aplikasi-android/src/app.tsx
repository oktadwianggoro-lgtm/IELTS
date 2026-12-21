import type { ComponentType } from "preact";
import { useEffect, useState } from "preact/hooks";
import { IconBook, IconChart, IconHome, IconTarget } from "./components/icons";
import { cx, Skeleton } from "./components/ui";
import { navigate, TAB_ROOTS, useRoute, type Route } from "./lib/router";
import { onToast } from "./lib/native";
import { useAppState } from "./lib/store";
import Home from "./pages/Home";

// Halaman selain Beranda dimuat saat pertama dibuka (code splitting) agar
// aplikasi terbuka secepat mungkin.
type PageProps = { route: Route };
type Loader = () => Promise<{ default: ComponentType<PageProps> }>;
const loaded = new Map<Loader, ComponentType<PageProps>>();

function Lazy({ loader, route }: { loader: Loader; route: Route }) {
  const [Comp, setComp] = useState<ComponentType<PageProps> | null>(() => loaded.get(loader) ?? null);
  useEffect(() => {
    if (loaded.has(loader)) {
      setComp(() => loaded.get(loader)!);
      return;
    }
    let alive = true;
    loader().then((m) => {
      loaded.set(loader, m.default);
      if (alive) setComp(() => m.default);
    });
    return () => {
      alive = false;
    };
  }, [loader]);
  if (!Comp)
    return (
      <div class="pt-safe mx-auto max-w-xl px-4 pt-20">
        <Skeleton />
      </div>
    );
  return <Comp route={route} />;
}

const P = {
  materi: () => import("./pages/Materi"),
  jalur: () => import("./pages/PathDetail"),
  lesson: () => import("./pages/Lesson"),
  latihan: () => import("./pages/PracticeHub"),
  harian: () => import("./pages/DailyPractice"),
  mistakes: () => import("./pages/Mistakes"),
  listening: () => import("./pages/Listening"),
  reading: () => import("./pages/Reading"),
  writing: () => import("./pages/Writing"),
  speaking: () => import("./pages/Speaking"),
  tryout: () => import("./pages/Tryout"),
  skor: () => import("./pages/Score"),
  diagnostic: () => import("./pages/Diagnostic"),
  progres: () => import("./pages/Progress"),
  profil: () => import("./pages/Profile"),
  onboarding: () => import("./pages/Onboarding"),
} satisfies Record<string, Loader>;

function pick(route: Route): Loader | "home" {
  const [a] = route.parts;
  switch (a) {
    case undefined:
      return "home";
    case "belajar":
      return P.materi;
    case "jalur":
      return P.jalur;
    case "lesson":
      return P.lesson;
    case "latihan":
      return P.latihan;
    case "latihan-harian":
      return P.harian;
    case "buku-kesalahan":
      return P.mistakes;
    case "listening":
      return P.listening;
    case "reading":
      return P.reading;
    case "writing":
      return P.writing;
    case "speaking":
      return P.speaking;
    case "tryout":
      return P.tryout;
    case "skor":
      return P.skor;
    case "diagnostic":
      return P.diagnostic;
    case "progres":
      return P.progres;
    case "profil":
      return P.profil;
    case "mulai":
      return P.onboarding;
    default:
      return "home";
  }
}

function ToastHost({ lifted }: { lifted: boolean }) {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => onToast(setMsg), []);
  if (!msg) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      class="pop pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-6"
      style={{ bottom: `calc(${lifted ? "5.5rem" : "6rem"} + var(--sab))` }}
    >
      <div class="max-w-sm rounded-2xl bg-ink px-4 py-2.5 text-center text-[13.5px] font-medium text-white shadow-[var(--shadow-lift)] dark:bg-slate-100 dark:text-ox">{msg}</div>
    </div>
  );
}

const TABS = [
  { path: "/", label: "Beranda", Icon: IconHome },
  { path: "/belajar", label: "Belajar", Icon: IconBook },
  { path: "/latihan", label: "Latihan", Icon: IconTarget },
  { path: "/progres", label: "Progres", Icon: IconChart },
];

function BottomNav({ active }: { active: string }) {
  return (
    <nav class="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-surface/95 backdrop-blur-md">
      <div class="mx-auto flex h-16 max-w-xl items-stretch">
        {TABS.map(({ path, label, Icon }) => {
          const on = active === path;
          return (
            <button
              key={path}
              type="button"
              onClick={() => (on ? window.scrollTo({ top: 0, behavior: "smooth" }) : navigate(path, { replace: active !== "/" && TAB_ROOTS.includes(active) }))}
              class="press flex flex-1 flex-col items-center justify-center gap-0.5"
              aria-current={on ? "page" : undefined}
            >
              <span class={cx("grid h-8 w-14 place-items-center rounded-full transition-colors", on ? "bg-ox text-white" : "text-muted")}>
                <Icon size={21} stroke={on ? 2.2 : 2} />
              </span>
              <span class={cx("text-[11px] font-semibold", on ? "text-ox" : "text-muted")}>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

/** Halaman yang memakai layar penuh (kuis, ujian) menyembunyikan navigasi bawah. */
function hidesNav(route: Route): boolean {
  const [a, b] = route.parts;
  if (a === "mulai" || a === "diagnostic" || a === "latihan-harian" || a === "profil") return true;
  // Halaman detail (lesson, lab, review, tryout) punya tombol aksi sendiri di bawah.
  if (b && a !== "jalur") return true;
  return false;
}

export function App() {
  const route = useRoute();
  const s = useAppState();

  // Pertama kali dibuka: perkenalan singkat.
  useEffect(() => {
    if (!s.onboarded && route.parts[0] !== "mulai" && route.parts[0] !== "diagnostic") navigate("/mulai", { replace: true });
  }, [s.onboarded, route.path]);

  const target = pick(route);
  const tabActive = TAB_ROOTS.includes(route.path) ? route.path : TAB_ROOTS.find((t) => t !== "/" && route.path.startsWith(t)) ?? "";
  return (
    <>
      {target === "home" ? <Home /> : <Lazy loader={target} route={route} key={route.parts[0]} />}
      {!hidesNav(route) ? <BottomNav active={tabActive} /> : null}
      <ToastHost lifted={!hidesNav(route)} />
    </>
  );
}
