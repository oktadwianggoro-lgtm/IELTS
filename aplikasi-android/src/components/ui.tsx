import type { ButtonHTMLAttributes, ComponentChildren } from "preact";
import { createPortal } from "preact/compat";
import { useEffect, useState } from "preact/hooks";
import { goBack, navigate } from "../lib/router";
import { IconBack, IconChevron } from "./icons";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/** Kerangka halaman detail: header lengket dengan tombol kembali. */
export function Page({
  title,
  subtitle,
  right,
  children,
  noNav,
}: {
  title: string;
  subtitle?: string;
  right?: ComponentChildren;
  children: ComponentChildren;
  noNav?: boolean;
}) {
  return (
    <div class={cx("min-h-dvh", noNav ? "pb-safe" : "pb-nav")}>
      <header class="pt-safe sticky top-0 z-30 border-b border-line/70 bg-paper/90 backdrop-blur-md">
        <div class="mx-auto flex h-14 max-w-xl items-center gap-1 px-2">
          <button
            type="button"
            onClick={goBack}
            aria-label="Kembali"
            class="press grid h-11 w-11 shrink-0 place-items-center rounded-full text-ox active:bg-black/5"
          >
            <IconBack size={24} />
          </button>
          <div class="min-w-0 flex-1">
            <h1 class="truncate text-[17px] font-semibold leading-tight text-ink">{title}</h1>
            {subtitle ? <p class="truncate text-xs text-muted">{subtitle}</p> : null}
          </div>
          {right}
        </div>
      </header>
      <main class="fade-in mx-auto max-w-xl px-4 pt-4">{children}</main>
    </div>
  );
}

/** Halaman tab utama (tanpa tombol kembali). */
export function TabPage({ title, children, right }: { title: string; children: ComponentChildren; right?: ComponentChildren }) {
  return (
    <div class="pb-nav min-h-dvh">
      <header class="pt-safe mx-auto flex max-w-xl items-end justify-between px-5 pb-2 pt-4">
        <h1 class="mt-4 font-serif text-[28px] font-bold leading-none text-ox">{title}</h1>
        {right}
      </header>
      <main class="fade-in mx-auto max-w-xl px-4 pt-3">{children}</main>
    </div>
  );
}

type BtnProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "size" | "type"> & {
  variant?: "primary" | "gold" | "outline" | "ghost" | "soft";
  size?: "md" | "lg" | "sm";
  block?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
};
export function Button({ variant = "primary", size = "md", block, class: cls, children, type = "button", ...rest }: BtnProps) {
  const v = {
    primary: "bg-ox text-white shadow-[0_6px_16px_rgb(0_33_71/0.25)] active:bg-ox-2",
    gold: "bg-gold text-ox shadow-[0_6px_16px_rgb(168_132_46/0.3)] active:bg-gold-2",
    outline: "border border-line bg-surface text-ox active:bg-paper",
    ghost: "text-ox active:bg-black/5",
    soft: "bg-ox/[0.07] text-ox active:bg-ox/[0.12]",
  }[variant];
  const s = { sm: "h-9 px-3.5 text-sm", md: "h-12 px-5 text-[15px]", lg: "h-14 px-6 text-base" }[size];
  return (
    <button
      type={type}
      class={cx(
        "press inline-flex items-center justify-center gap-2 rounded-2xl font-semibold disabled:pointer-events-none disabled:opacity-40",
        v,
        s,
        block && "w-full",
        cls as string,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ children, class: cls, onClick }: { children: ComponentChildren; class?: string; onClick?: () => void }) {
  if (onClick)
    return (
      <button type="button" onClick={onClick} class={cx("card press block w-full text-left", cls)}>
        {children}
      </button>
    );
  return <div class={cx("card", cls)}>{children}</div>;
}

export function Badge({ children, tone = "ox" }: { children: ComponentChildren; tone?: "ox" | "gold" | "ok" | "bad" | "muted" }) {
  const t = {
    ox: "bg-ox/[0.07] text-ox",
    gold: "bg-gold-soft text-gold-2",
    ok: "bg-ok-soft text-ok",
    bad: "bg-bad-soft text-bad",
    muted: "bg-slate-100 text-muted",
  }[tone];
  return <span class={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold", t)}>{children}</span>;
}

export function ProgressBar({ value, max = 100, color = "var(--color-bar)", h = 8 }: { value: number; max?: number; color?: string; h?: number }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div class="w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-white/10" style={{ height: `${h}px` }}>
      <div class="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Ring({
  value,
  max,
  size = 64,
  stroke = 7,
  color = "var(--color-gold)",
  track = "rgb(255 255 255 / 0.15)",
  children,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ComponentChildren;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div class="relative grid place-items-center" style={{ width: `${size}px`, height: `${size}px` }}>
      <svg width={size} height={size} class="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} stroke-width={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          stroke-width={stroke}
          fill="none"
          stroke-linecap="round"
          stroke-dasharray={c}
          stroke-dashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 600ms ease" }}
        />
      </svg>
      <div class="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

/** Baris daftar yang bisa diketuk. */
export function Row({
  icon,
  iconBg = "bg-ox/[0.07]",
  iconColor = "text-ox",
  title,
  subtitle,
  right,
  href,
  onClick,
  done,
}: {
  icon?: ComponentChildren;
  iconBg?: string;
  iconColor?: string;
  title: ComponentChildren;
  subtitle?: ComponentChildren;
  right?: ComponentChildren;
  href?: string;
  onClick?: () => void;
  done?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick ?? (href ? () => navigate(href, { fresh: true }) : undefined)}
      class="press flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-paper"
    >
      {icon ? <div class={cx("grid h-11 w-11 shrink-0 place-items-center rounded-2xl", iconBg, iconColor)}>{icon}</div> : null}
      <div class="min-w-0 flex-1">
        <div class={cx("text-[15px] font-semibold leading-snug", done ? "text-muted" : "text-ink")}>{title}</div>
        {subtitle ? <div class="mt-0.5 text-[13px] leading-snug text-muted">{subtitle}</div> : null}
      </div>
      {right ?? <IconChevron size={18} class="shrink-0 text-slate-300" />}
    </button>
  );
}

export function List({ children, class: cls }: { children: ComponentChildren; class?: string }) {
  return <div class={cx("card divide-y divide-line/70 overflow-hidden", cls)}>{children}</div>;
}

export function SectionTitle({ children, action }: { children: ComponentChildren; action?: ComponentChildren }) {
  return (
    <div class="mb-2 mt-6 flex items-center justify-between px-1">
      <h2 class="text-[13px] font-bold uppercase tracking-wider text-muted">{children}</h2>
      {action}
    </div>
  );
}

export function Empty({ icon, title, body, action }: { icon?: ComponentChildren; title: string; body?: string; action?: ComponentChildren }) {
  return (
    <div class="card flex flex-col items-center px-6 py-10 text-center">
      {icon ? <div class="mb-3 grid h-14 w-14 place-items-center rounded-full bg-gold-soft text-gold-2">{icon}</div> : null}
      <p class="font-semibold text-ink">{title}</p>
      {body ? <p class="mt-1 text-sm text-muted">{body}</p> : null}
      {action ? <div class="mt-4">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ lines = 4 }: { lines?: number }) {
  return (
    <div class="space-y-3">
      <div class="skeleton h-28" />
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} class="skeleton h-14" />
      ))}
    </div>
  );
}

/** Memuat data async sekali per `key`. */
export function useAsync<T>(fn: () => Promise<T>, key: string): { data: T | null; error: string | null } {
  const [res, setRes] = useState<{ key: string; data: T | null; error: string | null }>({ key: "", data: null, error: null });
  useEffect(() => {
    let alive = true;
    fn().then(
      (data) => alive && setRes({ key, data, error: null }),
      (e: unknown) => alive && setRes({ key, data: null, error: e instanceof Error ? e.message : String(e) }),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return res.key === key ? res : { data: null, error: null };
}

export function ErrorBox({ message }: { message: string }) {
  return <Empty title="Gagal memuat" body={message} action={<Button onClick={() => location.reload()}>Coba lagi</Button>} />;
}

/** Dialog konfirmasi sederhana (lembar bawah). Dirender lewat portal ke <body>
 * agar tidak terjebak stacking context animasi halaman (mis. .fade-in). */
export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ComponentChildren }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div class="fade-in fixed inset-0 z-50 flex items-end justify-center bg-ox/40" role="dialog" aria-modal="true" onClick={onClose}>
      <div class="pb-safe pop w-full max-w-xl rounded-t-3xl bg-surface p-5" onClick={(e) => e.stopPropagation()}>
        <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200" />
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Tab segmen (mis. Teks / Soal). */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: ComponentChildren }[]; onChange: (v: T) => void }) {
  return (
    <div class="flex rounded-2xl bg-slate-200/60 p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          class={cx(
            "press flex-1 rounded-xl py-2 text-sm font-semibold",
            value === o.id ? "bg-surface text-ox shadow-sm" : "text-muted",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
