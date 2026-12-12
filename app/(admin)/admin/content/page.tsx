import Link from "next/link";
import { ChevronRight, LibraryBig, Search, SearchX } from "lucide-react";
import type { ContentStatus, Prisma } from "@prisma/client";
import { PageHeader, PageShell } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { requireRole } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import { contentStatusLabel, getLabels } from "@/lib/content/labels";
import { cn } from "@/lib/utils";

const STATUS_VARIANT: Record<string, "secondary" | "outline" | "default"> = {
  DRAFT: "outline",
  IN_REVIEW: "secondary",
  APPROVED: "secondary",
  PUBLISHED: "default",
  ARCHIVED: "outline",
};

const TYPES = ["lesson", "listening", "reading", "writing", "speaking", "mock"] as const;
type ContentType = (typeof TYPES)[number];

const TYPE_LABEL: Record<ContentType, string> = {
  lesson: "Lesson",
  listening: "Listening",
  reading: "Reading",
  writing: "Writing",
  speaking: "Speaking",
  mock: "Mock Test",
};

const STATUSES: ContentStatus[] = ["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"];

type Row = { id: string; code: string; title: string; meta: string; status: string };

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

/**
 * Content CMS list. One content type at a time (tabs, `?jenis=`), optionally
 * narrowed by review status (`?status=`) and a title/code search (`?q=`) —
 * all server-side, so the page only ships the rows being looked at instead
 * of every item of all six types at once.
 */
export default async function AdminContentListPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireRole(["ADMIN", "TEACHER"]);
  const { tr, locale } = await getTr();
  const L = getLabels(locale);
  const soal = tr("soal", "questions");

  const sp = await searchParams;
  const jenisParam = first(sp.jenis);
  const jenis: ContentType = TYPES.includes(jenisParam as ContentType)
    ? (jenisParam as ContentType)
    : "lesson";
  const statusParam = first(sp.status);
  const status = STATUSES.includes(statusParam as ContentStatus)
    ? (statusParam as ContentStatus)
    : undefined;
  const q = (first(sp.q) ?? "").trim().slice(0, 100);

  // Same filter shape works for every content model (all have code, title, reviewStatus).
  const where = {
    ...(status ? { reviewStatus: status } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { code: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  } satisfies Prisma.LessonWhereInput;

  const countsPromise = Promise.all([
    prisma.lesson.count({ where }),
    prisma.listeningPassage.count({ where }),
    prisma.readingPassage.count({ where }),
    prisma.writingTask.count({ where }),
    prisma.speakingPrompt.count({ where }),
    prisma.mockTest.count({ where }),
  ]);

  async function loadRows(): Promise<Row[]> {
    switch (jenis) {
      case "lesson": {
        const items = await prisma.lesson.findMany({
          where,
          orderBy: [{ level: "asc" }, { order: "asc" }],
          include: {
            module: { include: { coursePath: true } },
            _count: { select: { questions: true } },
          },
        });
        return items.map((x) => ({
          id: x.id,
          code: x.code,
          title: x.title,
          status: x.reviewStatus,
          meta: `${x.code} · ${x.module.coursePath.title} / ${x.module.title} · ${x._count.questions} ${soal} · v${x.contentVersion}`,
        }));
      }
      case "listening": {
        const items = await prisma.listeningPassage.findMany({
          where,
          orderBy: [{ section: "asc" }, { title: "asc" }],
          include: { _count: { select: { questions: true } } },
        });
        return items.map((x) => ({
          id: x.id,
          code: x.code,
          title: x.title,
          status: x.reviewStatus,
          meta: `${x.code} · ${L.listeningSection[x.section]} · ${x._count.questions} ${soal} · v${x.contentVersion}`,
        }));
      }
      case "reading": {
        const items = await prisma.readingPassage.findMany({
          where,
          orderBy: [{ examType: "asc" }, { title: "asc" }],
          include: { _count: { select: { questions: true } } },
        });
        return items.map((x) => ({
          id: x.id,
          code: x.code,
          title: x.title,
          status: x.reviewStatus,
          meta: `${x.code} · ${x.examType} · ${x._count.questions} ${soal} · v${x.contentVersion}`,
        }));
      }
      case "writing": {
        const items = await prisma.writingTask.findMany({
          where,
          orderBy: [{ taskType: "asc" }, { title: "asc" }],
        });
        return items.map((x) => ({
          id: x.id,
          code: x.code,
          title: x.title,
          status: x.reviewStatus,
          meta: `${x.code} · ${x.taskType} · v${x.contentVersion}`,
        }));
      }
      case "speaking": {
        const items = await prisma.speakingPrompt.findMany({
          where,
          orderBy: [{ part: "asc" }, { title: "asc" }],
        });
        return items.map((x) => ({
          id: x.id,
          code: x.code,
          title: x.title,
          status: x.reviewStatus,
          meta: `${x.code} · ${L.speakingPart[x.part]} · v${x.contentVersion}`,
        }));
      }
      case "mock": {
        const items = await prisma.mockTest.findMany({
          where,
          orderBy: [{ title: "asc" }],
          include: { blueprint: true, _count: { select: { sections: true } } },
        });
        return items.map((x) => ({
          id: x.id,
          code: x.code,
          title: x.title,
          status: x.reviewStatus,
          meta: `${x.code} · ${x.blueprint.examType} · ${x.blueprint.skill} · ${x._count.sections} section · v${x.contentVersion}`,
        }));
      }
    }
  }

  const [counts, rows] = await Promise.all([countsPromise, loadRows()]);
  const countByType = Object.fromEntries(TYPES.map((t, i) => [t, counts[i]])) as Record<
    ContentType,
    number
  >;

  /** Builds a list URL, keeping the other filters and dropping defaults. */
  function hrefWith(next: { jenis?: ContentType; status?: ContentStatus | null; q?: string }) {
    const params = new URLSearchParams();
    const j = next.jenis ?? jenis;
    const s = next.status === undefined ? status : next.status;
    const query = next.q ?? q;
    if (j !== "lesson") params.set("jenis", j);
    if (s) params.set("status", s);
    if (query) params.set("q", query);
    const str = params.toString();
    return str ? `/admin/content?${str}` : "/admin/content";
  }

  const filtered = Boolean(status || q);

  return (
    <PageShell>
      <PageHeader
        title={tr("Konten", "Content")}
        description={tr(
          "Semua lesson, passage, task, prompt, dan mock test beserta status review-nya.",
          "Every lesson, passage, task, prompt and mock test with its review status.",
        )}
      />

      <div className="space-y-4">
        {/* Content type tabs */}
        <nav
          aria-label={tr("Jenis konten", "Content type")}
          className="border-border -mx-4 overflow-x-auto border-b px-4 sm:mx-0 sm:px-0"
        >
          <ul className="flex min-w-max gap-1">
            {TYPES.map((t) => {
              const active = t === jenis;
              return (
                <li key={t}>
                  <Link
                    href={hrefWith({ jenis: t })}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "border-primary text-foreground"
                        : "text-muted-foreground hover:text-foreground border-transparent",
                    )}
                  >
                    {TYPE_LABEL[t]}
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-xs tabular-nums",
                        active ? "bg-primary text-primary-foreground" : "bg-muted",
                      )}
                    >
                      {countByType[t]}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Search + status filter */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form
            action="/admin/content"
            method="get"
            role="search"
            className="flex w-full gap-2 lg:max-w-md"
          >
            {jenis !== "lesson" ? <input type="hidden" name="jenis" value={jenis} /> : null}
            {status ? <input type="hidden" name="status" value={status} /> : null}
            <div className="relative flex-1">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2"
                aria-hidden
              />
              <Input
                type="search"
                name="q"
                defaultValue={q}
                placeholder={tr("Cari judul atau kode…", "Search title or code…")}
                aria-label={tr("Cari judul atau kode", "Search title or code")}
                className="pl-8"
              />
            </div>
            <Button type="submit" variant="outline">
              {tr("Cari", "Search")}
            </Button>
          </form>

          <div
            role="group"
            aria-label={tr("Filter status", "Status filter")}
            className="flex flex-wrap gap-1.5"
          >
            {[null, ...STATUSES].map((s) => {
              const active = (s ?? undefined) === status;
              return (
                <Link
                  key={s ?? "all"}
                  href={hrefWith({ status: s })}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:text-foreground hover:bg-muted",
                  )}
                >
                  {s ? contentStatusLabel(s, locale) : tr("Semua", "All")}
                </Link>
              );
            })}
          </div>
        </div>

        {rows.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={SearchX}
              title={tr("Tidak ada konten yang cocok", "No matching content")}
              description={tr(
                "Coba kata kunci lain atau hapus filter status.",
                "Try another keyword or clear the status filter.",
              )}
              action={
                <Button
                  render={
                    <Link href={hrefWith({ status: null, q: "" })}>
                      {tr("Hapus filter", "Clear filters")}
                    </Link>
                  }
                  variant="outline"
                  size="sm"
                />
              }
            />
          ) : (
            <EmptyState
              icon={LibraryBig}
              title={tr(`Belum ada ${TYPE_LABEL[jenis]}`, `No ${TYPE_LABEL[jenis]} yet`)}
              description={
                <>
                  {tr("Jalankan", "Run")} <code>npm run content:import</code>{" "}
                  {tr("untuk mengimpor dari", "to import from")} <code>content/</code>.
                </>
              }
            />
          )
        ) : (
          <Card className="gap-0 py-0">
            <ul className="divide-border divide-y">
              {rows.map((row) => (
                <li key={row.id}>
                  <Link
                    href={`/admin/content/${row.code}`}
                    className="hover:bg-muted/50 focus-visible:bg-muted/50 flex items-center gap-3 px-4 py-3 text-sm transition-colors outline-none"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 font-medium sm:truncate">{row.title}</p>
                      <p className="text-muted-foreground truncate text-xs">{row.meta}</p>
                    </div>
                    <Badge variant={STATUS_VARIANT[row.status] ?? "outline"}>
                      {contentStatusLabel(row.status, locale)}
                    </Badge>
                    <ChevronRight className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground border-border border-t px-4 py-2.5 text-xs">
              {tr(`${rows.length} item ditampilkan`, `${rows.length} item(s) shown`)}
            </p>
          </Card>
        )}
      </div>
    </PageShell>
  );
}
