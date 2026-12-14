import { useEffect, useRef, useState } from "preact/hooks";
import { formatClock } from "../lib/logic";
import { IconPause, IconPlay, IconRewind } from "./icons";
import { cx } from "./ui";

const SPEEDS = [0.75, 1, 1.25];

/**
 * Pemutar audio. `once` = mode ujian: hanya bisa diputar sekali, tanpa
 * jeda/geser/ulang (seperti tes IELTS asli).
 */
export function AudioPlayer({ src, once, onEnded, onStart, title }: { src: string; once?: boolean; onEnded?: () => void; onStart?: () => void; title?: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [ended, setEnded] = useState(false);
  const [err, setErr] = useState(false);

  useEffect(() => {
    const a = ref.current;
    return () => a?.pause();
  }, []);
  // Hentikan audio saat aplikasi ke latar belakang (mode latihan saja).
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden" && !once) ref.current?.pause();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [once]);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) {
      if (once && ended) return;
      void a.play().catch(() => setErr(true));
    } else if (!once) a.pause();
  };
  const seek = (v: number) => {
    if (ref.current && !once) ref.current.currentTime = v;
  };
  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(next);
    if (ref.current) ref.current.playbackRate = next;
  };

  return (
    <div class="rounded-[1.25rem] bg-ox p-4 text-white shadow-[var(--shadow-lift)]">
      <audio
        ref={ref}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => setDur((e.target as HTMLAudioElement).duration || 0)}
        onTimeUpdate={(e) => setT((e.target as HTMLAudioElement).currentTime)}
        onPlay={() => {
          setPlaying(true);
          onStart?.();
        }}
        onPause={() => setPlaying(false)}
        onError={() => setErr(true)}
        onEnded={() => {
          setPlaying(false);
          setEnded(true);
          onEnded?.();
        }}
      />
      {title ? <p class="mb-3 truncate text-[13px] font-semibold text-white/70">{title}</p> : null}
      <div class="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          disabled={once && (ended || playing)}
          aria-label={playing ? "Jeda" : "Putar"}
          class={cx("press grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gold text-ox disabled:opacity-60", playing && once && "animate-pulse")}
        >
          {playing ? <IconPause size={24} /> : <IconPlay size={24} />}
        </button>
        <div class="min-w-0 flex-1">
          <input
            type="range"
            min={0}
            max={dur || 1}
            step={0.1}
            value={t}
            disabled={once}
            onInput={(e) => seek(Number((e.target as HTMLInputElement).value))}
            class="h-1.5 w-full cursor-pointer accent-[#c8a24a] disabled:cursor-default"
            aria-label="Posisi audio"
          />
          <div class="mt-1 flex justify-between text-xs tabular-nums text-white/60">
            <span>{formatClock(t)}</span>
            <span>{dur ? formatClock(dur) : "--:--"}</span>
          </div>
        </div>
      </div>
      {!once ? (
        <div class="mt-3 flex gap-2">
          <button type="button" onClick={() => seek(Math.max(0, t - 10))} class="press flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">
            <IconRewind size={14} /> 10 dtk
          </button>
          <button type="button" onClick={cycleSpeed} class="press rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold tabular-nums">
            {speed}×
          </button>
        </div>
      ) : (
        <p class="mt-3 text-xs text-white/60">{ended ? "Rekaman sudah selesai diputar." : playing ? "Sedang diputar — hanya sekali." : "Mode ujian: rekaman hanya diputar sekali."}</p>
      )}
      {err ? <p class="mt-2 text-xs font-semibold text-red-300">Audio gagal diputar. Coba lagi.</p> : null}
    </div>
  );
}
