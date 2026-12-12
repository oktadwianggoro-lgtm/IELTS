import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  navy: "bg-brand-navy/10 text-brand-navy",
  teal: "bg-brand-teal/10 text-brand-teal",
  amber: "bg-brand-amber/15 text-[#8a5a00] dark:text-brand-amber",
  muted: "bg-muted text-muted-foreground",
} as const;

/** One KPI tile — used on the student dashboard, progress page and admin dashboard. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "navy",
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-card text-card-foreground ring-foreground/10 flex items-start gap-3 rounded-xl p-4 ring-1",
        className,
      )}
    >
      {Icon ? (
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            TONES[tone],
          )}
        >
          <Icon className="h-4.5 w-4.5" aria-hidden />
        </span>
      ) : null}
      <div className="min-w-0">
        <p className="text-muted-foreground text-xs font-medium">{label}</p>
        <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        {hint ? <p className="text-muted-foreground mt-0.5 text-xs">{hint}</p> : null}
      </div>
    </div>
  );
}
