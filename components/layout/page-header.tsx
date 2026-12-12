import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Page scaffolding shared by EVERY signed-in page (student + admin), so all
 * pages line up on the same width, padding, vertical rhythm and heading
 * scale. Server-component safe (no hooks) — pages pass already-translated
 * strings.
 */

/** Outer page wrapper: width (see `page-container*` in globals.css) + padding + rhythm. */
export function PageShell({
  children,
  width = "default",
  className,
}: {
  children: React.ReactNode;
  /** `narrow` for single-task flows (a quiz, a form, one writing task). */
  width?: "default" | "narrow";
  className?: string;
}) {
  return (
    <div
      className={cn(
        width === "narrow" ? "page-container-narrow" : "page-container",
        "space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8",
        className,
      )}
    >
      {children}
    </div>
  );
}

export type Crumb = { label: React.ReactNode; href?: string };

/**
 * Trail of PARENT pages. A trailing crumb without `href` (the current page)
 * is dropped: the page's own h1 already names it, and repeating the title
 * right above itself is noise (and doubles every `getByText(title)`).
 */
export function Breadcrumbs({ items: all, className }: { items: Crumb[]; className?: string }) {
  const items = all.length > 1 && !all[all.length - 1].href ? all.slice(0, -1) : all;
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="text-muted-foreground flex flex-wrap items-center gap-1 text-sm">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className="flex min-w-0 items-center gap-1">
              {item.href ? (
                <Link
                  href={item.href}
                  className="hover:text-foreground max-w-[16rem] truncate rounded-sm transition-colors"
                >
                  {item.label}
                </Link>
              ) : (
                <span className="max-w-[20rem] truncate">{item.label}</span>
              )}
              {last ? null : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** The one heading block every page starts with. */
export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  breadcrumbs,
  children,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Small label above the title (e.g. a level or section). */
  eyebrow?: React.ReactNode;
  /** Primary page actions, right-aligned on wide screens. */
  actions?: React.ReactNode;
  breadcrumbs?: Crumb[];
  /** Extra content under the heading (badges, meta row, progress). */
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("space-y-3", className)}>
      {breadcrumbs && breadcrumbs.length > 0 ? <Breadcrumbs items={breadcrumbs} /> : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          {eyebrow ? (
            <p className="text-brand-teal text-xs font-semibold tracking-wider uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            {title}
          </h1>
          {description ? (
            <p className="text-muted-foreground max-w-3xl text-sm text-pretty sm:text-base">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
      {children}
    </header>
  );
}

/** Section heading inside a page (h2), with optional right-side action. */
export function SectionHeader({
  title,
  description,
  action,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-2", className)}>
      <div className="space-y-0.5">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
