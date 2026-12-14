import { useEffect, useState } from "preact/hooks";

// Router hash kecil (#/lesson/KODE). Riwayat memakai history browser biasa,
// jadi tombol Kembali Android cukup memanggil history.back().

export type Route = { path: string; parts: string[]; query: URLSearchParams };

function parse(): Route {
  const raw = location.hash.replace(/^#/, "") || "/";
  const [path, qs] = raw.split("?");
  return {
    path,
    parts: path.split("/").filter(Boolean).map(decodeURIComponent),
    query: new URLSearchParams(qs ?? ""),
  };
}

const scrollPos = new Map<string, number>();
let current = parse();
const listeners = new Set<() => void>();

window.addEventListener("hashchange", () => {
  scrollPos.set(current.path, window.scrollY);
  current = parse();
  for (const l of listeners) l();
  // Kembali ke posisi gulir sebelumnya bila halaman pernah dibuka, selain itu ke atas.
  const y = scrollPos.get(current.path) ?? 0;
  requestAnimationFrame(() => window.scrollTo(0, y));
});

export function useRoute(): Route {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return current;
}

export function navigate(to: string, opts: { replace?: boolean; fresh?: boolean } = {}) {
  if (opts.fresh) scrollPos.delete(to.split("?")[0]);
  if (opts.replace) location.replace(`#${to}`);
  else location.hash = to;
}

/** Halaman yang sedang berjalan (mis. tryout) bisa menolak keluar. */
let leaveGuard: (() => boolean) | null = null;
export function setLeaveGuard(fn: (() => boolean) | null) {
  leaveGuard = fn;
}
export function canLeave(): boolean {
  return leaveGuard ? leaveGuard() : true;
}

export const TAB_ROOTS = ["/", "/belajar", "/latihan", "/progres"];

export function goBack() {
  if (!canLeave()) return;
  if (history.length > 1 && !TAB_ROOTS.includes(current.path)) history.back();
  else navigate("/");
}
