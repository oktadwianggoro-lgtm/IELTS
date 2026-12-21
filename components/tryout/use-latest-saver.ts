"use client";

import { useRef, useState } from "react";

export type SaveStatus = "idle" | "saving" | "saved" | "error";

/** Mengirim hanya nilai terbaru, satu permintaan sekaligus. Tanpa ini, delapan
 * pilihan cepat mengantre delapan server action dan sisanya hilang bila
 * halaman ditutup. */
export function useLatestSaver<T>(send: (value: T) => Promise<boolean>) {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const pending = useRef<{ value: T } | null>(null);
  const running = useRef(false);

  async function save(value: T) {
    pending.current = { value };
    setStatus("saving");
    if (running.current) return;
    running.current = true;
    let ok = true;
    while (pending.current) {
      const next: { value: T } = pending.current;
      pending.current = null;
      ok = await send(next.value).catch(() => false);
    }
    running.current = false;
    setStatus(ok ? "saved" : "error");
  }
  return { status, save };
}
