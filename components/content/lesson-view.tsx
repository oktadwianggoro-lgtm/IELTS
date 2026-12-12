import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  ExternalLink,
  Globe2,
  GraduationCap,
  Lightbulb,
  ListChecks,
  PenLine,
  Sparkles,
  Table2,
  Target,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { RichText, renderInline } from "@/components/content/rich-text";
import type { LessonContent } from "@/lib/content/schema";
import { PEDAGOGICAL_LEVEL_LABEL, SKILL_AREA_LABEL } from "@/lib/content/labels";
import { cn } from "@/lib/utils";
import { makeTr, type Tr } from "@/lib/i18n/tr";

const DEFAULT_TR = makeTr("id");
import type { PedagogicalLevel, SkillArea } from "@prisma/client";

export type LessonViewData = {
  title: string;
  level: PedagogicalLevel;
  skill: SkillArea;
  targetBandRange: string | null;
  estimatedMinutes: number;
  objectives: string[];
  content: LessonContent;
};

type Tone = "navy" | "teal" | "amber" | "rose" | "green";

const TONE_ICON: Record<Tone, string> = {
  navy: "bg-brand-navy/10 text-brand-navy",
  teal: "bg-brand-teal/10 text-brand-teal",
  amber: "bg-brand-amber/15 text-link-accent",
  rose: "bg-destructive/10 text-destructive",
  green: "bg-success/10 text-success",
};

function Section({
  id,
  icon: Icon,
  title,
  tone = "navy",
  children,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  tone?: Tone;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-20 space-y-3">
      <h2 id={`${id}-h`} className="flex items-center gap-2.5 text-base font-semibold">
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
            TONE_ICON[tone],
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        {title}
      </h2>
      <div className="text-foreground/90 space-y-3 text-base leading-relaxed">{children}</div>
    </section>
  );
}

function Callout({
  icon: Icon,
  label,
  tone,
  children,
}: {
  icon: LucideIcon;
  label: string;
  tone: Tone;
  children: React.ReactNode;
}) {
  const border: Record<Tone, string> = {
    navy: "border-l-brand-navy bg-brand-navy/5",
    teal: "border-l-brand-teal bg-brand-teal/5",
    amber: "border-l-brand-amber bg-brand-amber/10",
    rose: "border-l-destructive bg-destructive/5",
    green: "border-l-success bg-success/5",
  };
  return (
    <div className={cn("rounded-r-lg border-l-4 p-4", border[tone])}>
      <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase">
        <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
      </p>
      {children}
    </div>
  );
}

function Lettered({ items, className }: { items: React.ReactNode[]; className?: string }) {
  return (
    <ol className={cn("space-y-2.5", className)}>
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span
            aria-hidden
            className="bg-muted text-muted-foreground mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
          >
            {String.fromCharCode(97 + i)}
          </span>
          <div className="min-w-0 flex-1">{item}</div>
        </li>
      ))}
    </ol>
  );
}

function difficultyLabel(d: "easy" | "medium" | "hard", tr: Tr) {
  return d === "easy"
    ? tr("Mudah", "Easy")
    : d === "medium"
      ? tr("Sedang", "Medium")
      : tr("Sulit", "Hard");
}
const DIFFICULTY_CLASS = {
  easy: "border-success/40 text-success",
  medium: "border-brand-amber/60 text-link-accent",
  hard: "border-destructive/40 text-destructive",
} as const;

function domainOf(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export type LessonTocItem = { id: string; label: string };

/** Section anchors of a lesson, shared by the inline chip list (small
 * screens) and the sticky sidebar (xl+) so both always match. */
export function lessonTocItems(c: LessonContent, tr: Tr = DEFAULT_TR): LessonTocItem[] {
  return [
    { id: "penjelasan", label: tr("Penjelasan", "Explanation") },
    { id: "konsep", label: tr("Konsep inti", "Core concept") },
    { id: "contoh", label: tr("Contoh", "Examples") },
    ...(c.tables?.length ? [{ id: "tabel", label: tr("Tabel", "Tables") }] : []),
    { id: "kesalahan", label: tr("Kesalahan umum", "Common mistakes") },
    { id: "strategi", label: tr("Strategi", "Strategy") },
    { id: "latihan", label: tr("Latihan", "Practice") },
    { id: "ringkasan", label: tr("Ringkasan", "Summary") },
    ...(c.references?.length ? [{ id: "referensi", label: tr("Referensi", "References") }] : []),
  ];
}

/** Sticky vertical table of contents for wide screens. */
export function LessonTocAside({ items, tr = DEFAULT_TR }: { items: LessonTocItem[]; tr?: Tr }) {
  return (
    <nav
      aria-label={tr("Daftar isi lesson (samping)", "Lesson contents (sidebar)")}
      className="sticky top-20 space-y-1"
    >
      <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wide uppercase">
        {tr("Daftar isi", "Contents")}
      </p>
      <ol className="border-border space-y-0.5 border-l">
        {items.map((t, i) => (
          <li key={t.id}>
            <a
              href={`#${t.id}`}
              className="text-muted-foreground hover:text-foreground hover:border-brand-navy -ml-px block border-l-2 border-transparent py-1.5 pl-3 text-sm transition-colors"
            >
              <span className="mr-1.5 tabular-nums">{i + 1}.</span>
              {t.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function LessonView({ lesson, tr = DEFAULT_TR }: { lesson: LessonViewData; tr?: Tr }) {
  const c = lesson.content;
  const toc = lessonTocItems(c, tr);

  return (
    <article className="space-y-8">
      {/* Hero */}
      <header className="relative overflow-hidden rounded-2xl bg-linear-to-br from-[#1e3a6b] to-[#0b756c] p-6 text-white shadow-sm sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10"
        />
        <div className="relative space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-white/15 px-2.5 py-1 font-medium">
              {PEDAGOGICAL_LEVEL_LABEL[lesson.level]}
            </span>
            <span className="rounded-full bg-white/15 px-2.5 py-1 font-medium">
              {SKILL_AREA_LABEL[lesson.skill]}
            </span>
            {lesson.targetBandRange ? (
              <span className="rounded-full bg-white/15 px-2.5 py-1 font-medium">
                {lesson.targetBandRange}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 font-medium">
              <Clock className="h-3 w-3" aria-hidden /> {lesson.estimatedMinutes}{" "}
              {tr("menit", "min")}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl xl:text-4xl">
            {lesson.title}
          </h1>
        </div>
      </header>

      {/* Objectives */}
      <div className="bg-card rounded-xl border p-5">
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <Target className="text-brand-teal h-4 w-4" aria-hidden />{" "}
          {tr("Setelah lesson ini, Anda bisa:", "After this lesson, you can:")}
        </p>
        <ul className="grid gap-x-6 gap-y-2 md:grid-cols-2">
          {lesson.objectives.map((o) => (
            <li key={o} className="flex items-start gap-2">
              <CheckCircle2 className="text-success mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>{o}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Table of contents */}
      <nav
        aria-label={tr("Daftar isi lesson", "Lesson contents")}
        className="flex flex-wrap gap-2 xl:hidden"
      >
        {toc.map((t, i) => (
          <a
            key={t.id}
            href={`#${t.id}`}
            className="bg-muted hover:bg-accent text-muted-foreground hover:text-accent-foreground rounded-full px-3 py-1 text-xs font-medium transition-colors"
          >
            {i + 1}. {t.label}
          </a>
        ))}
      </nav>

      {/* On very wide screens the explanation and the core-concept card sit
          side by side, so the page uses the width while each column keeps a
          readable line length. */}
      <div className="grid gap-8 2xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] 2xl:items-start">
        <Section id="penjelasan" icon={BookOpen} title={tr("Penjelasan", "Explanation")}>
          <RichText text={c.explanationId} />
        </Section>

        <div className="2xl:sticky 2xl:top-20">
          <Section
            id="konsep"
            icon={Lightbulb}
            title={tr("Konsep inti", "Core concept")}
            tone="amber"
          >
            <Callout icon={Sparkles} label="Core concept" tone="amber">
              <RichText text={c.coreConcept} />
            </Callout>
          </Section>
        </div>
      </div>

      <Section id="contoh" icon={PenLine} title={tr("Contoh", "Examples")} tone="teal">
        <div className="grid gap-3 lg:grid-cols-2">
          {c.examples.map((ex, i) => (
            <div key={i} className="overflow-hidden rounded-xl border">
              <div className="bg-success/5 flex gap-2 px-4 py-2.5">
                <CheckCircle2
                  className="text-success mt-0.5 h-4 w-4 shrink-0"
                  aria-label={tr("Benar", "Correct")}
                />
                <p className="font-medium">{renderInline(ex.correct, `ex${i}c`)}</p>
              </div>
              {ex.incorrect ? (
                <div className="bg-destructive/5 flex gap-2 border-t px-4 py-2.5">
                  <XCircle
                    className="text-destructive mt-0.5 h-4 w-4 shrink-0"
                    aria-label={tr("Salah", "Incorrect")}
                  />
                  <p className="line-through decoration-1 opacity-80">
                    {renderInline(ex.incorrect, `ex${i}i`)}
                  </p>
                </div>
              ) : null}
              <p className="text-muted-foreground border-t px-4 py-2.5 text-sm">
                {renderInline(ex.reason, `ex${i}r`)}
              </p>
            </div>
          ))}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {c.realWorldExample ? (
            <Callout icon={Globe2} label={tr("Dalam kehidupan nyata", "In real life")} tone="teal">
              <RichText text={c.realWorldExample} />
            </Callout>
          ) : null}
          {c.ieltsExample ? (
            <Callout
              icon={GraduationCap}
              label={tr("Di ujian IELTS", "In the IELTS test")}
              tone="navy"
            >
              <RichText text={c.ieltsExample} />
            </Callout>
          ) : null}
        </div>
      </Section>

      {c.tables?.length ? (
        <Section id="tabel" icon={Table2} title={tr("Tabel", "Tables")} tone="navy">
          {c.tables.map((t, i) => (
            <figure key={i} className="space-y-2">
              <figcaption className="text-sm font-semibold">{t.title}</figcaption>
              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-brand-navy text-brand-navy-foreground">
                      {t.headers.map((h) => (
                        <th key={h} scope="col" className="px-3 py-2 text-left font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {t.rows.map((row, ri) => (
                      <tr key={ri} className="even:bg-muted/50 border-t">
                        {row.map((cell, ci) => (
                          <td
                            key={ci}
                            className={cn("px-3 py-2 align-top", ci === 0 && "font-medium")}
                          >
                            {renderInline(cell, `t${i}-${ri}-${ci}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </figure>
          ))}
        </Section>
      ) : null}

      <Section
        id="kesalahan"
        icon={AlertTriangle}
        title={tr("Kesalahan umum penutur Indonesia", "Common mistakes by Indonesian speakers")}
        tone="rose"
      >
        <Lettered
          className="grid gap-4 space-y-0 lg:grid-cols-2"
          items={c.commonMistakes.map((m, i) => (
            <div key={i} className="space-y-1">
              <p className="text-destructive">
                <span className="font-semibold">✗</span> {renderInline(m.mistake, `m${i}a`)}
              </p>
              <p className="text-success">
                <span className="font-semibold">✓</span> {renderInline(m.correction, `m${i}b`)}
              </p>
              {m.note ? (
                <p className="text-muted-foreground text-sm">{renderInline(m.note, `m${i}c`)}</p>
              ) : null}
            </div>
          ))}
        />
      </Section>

      <Section id="strategi" icon={Compass} title={tr("Strategi", "Strategy")} tone="teal">
        <Callout icon={Compass} label={tr("Langkah praktis", "Practical steps")} tone="teal">
          <RichText text={c.strategy} />
        </Callout>
      </Section>

      <Section id="latihan" icon={ListChecks} title={tr("Latihan", "Practice")} tone="navy">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-xl border p-4">
            <p className="text-sm font-semibold">
              {tr("Guided practice (dengan petunjuk)", "Guided practice (with hints)")}
            </p>
            <Lettered
              items={c.guidedPractice.map((p, i) => (
                <div key={i}>
                  <p>{renderInline(p.prompt, `g${i}`)}</p>
                  {p.hint ? (
                    <details className="mt-1 text-sm">
                      <summary className="text-link-accent cursor-pointer font-medium">
                        {tr("Lihat petunjuk", "Show hint")}
                      </summary>
                      <p className="text-muted-foreground mt-1">{renderInline(p.hint, `gh${i}`)}</p>
                    </details>
                  ) : null}
                </div>
              ))}
            />
          </div>
          <div className="space-y-3 rounded-xl border p-4">
            <p className="text-sm font-semibold">
              {tr("Independent practice (mandiri)", "Independent practice (on your own)")}
            </p>
            <Lettered
              items={c.independentPractice.map((p, i) => (
                <div key={i} className="space-y-1">
                  <p>{renderInline(p.prompt, `ip${i}`)}</p>
                  {p.difficulty ? (
                    <Badge variant="outline" className={DIFFICULTY_CLASS[p.difficulty]}>
                      {difficultyLabel(p.difficulty, tr)}
                    </Badge>
                  ) : null}
                </div>
              ))}
            />
          </div>
        </div>
      </Section>

      <Section id="ringkasan" icon={ClipboardCheck} title={tr("Ringkasan", "Summary")} tone="green">
        <div className="bg-success/5 border-success/20 space-y-4 rounded-xl border p-5">
          <RichText text={c.summary} />
          <div>
            <p className="mb-2 text-sm font-semibold">
              {tr("Checklist — Saya sudah bisa…", "Checklist — I can now…")}
            </p>
            <ul className="space-y-1.5 text-sm">
              {c.checklist.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span
                    aria-hidden
                    className="border-success/50 mt-0.5 h-4 w-4 shrink-0 rounded border"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {c.applicationTask ? (
          <Callout icon={PenLine} label={tr("Tugas penerapan", "Application task")} tone="amber">
            <RichText text={c.applicationTask} />
          </Callout>
        ) : null}
      </Section>

      {c.references?.length ? (
        <Section
          id="referensi"
          icon={ExternalLink}
          title={tr("Referensi resmi", "Official references")}
          tone="amber"
        >
          <ol className="marker:text-muted-foreground list-[lower-alpha] space-y-1.5 pl-6">
            {c.references.map((r) => (
              <li key={r.url} className="pl-1">
                {r.label} (
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-link-accent font-medium underline-offset-2 hover:underline"
                >
                  {domainOf(r.url)}
                </a>
                )
                <span className="text-muted-foreground text-xs">
                  {" "}
                  · {tr("dicek", "checked")} {r.verifiedAt}
                </span>
              </li>
            ))}
          </ol>
        </Section>
      ) : null}
    </article>
  );
}
