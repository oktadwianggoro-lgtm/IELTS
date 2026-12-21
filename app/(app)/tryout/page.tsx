import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/rbac";
import { MOCK_SOURCE, packTiers, type PackTier } from "@/lib/content/pack-schema";
import { prisma } from "@/lib/db";
import { getLabels } from "@/lib/content/labels";
import { getTr } from "@/lib/i18n/get-tr";
import { getPackageProgress, type PackSkill } from "@/lib/tryout/package-results";
import { TIER_INFO } from "@/lib/tryout/tiers";

export const metadata = { title: "Tryout IELTS" };
const SKILLS: [PackSkill, string][] = [
  ["LISTENING", "L"],
  ["READING", "R"],
  ["WRITING", "W"],
  ["SPEAKING", "S"],
];

export default async function TryoutPage() {
  const user = await requireUser();
  const { tr, locale } = await getTr();
  const labels = getLabels(locale);

  const [packs, mockTests] = await Promise.all([
    prisma.testPackage.findMany({
      where: { reviewStatus: "PUBLISHED" },
      orderBy: { order: "asc" },
      select: {
        id: true,
        code: true,
        order: true,
        title: true,
        tier: true,
        targetBand: true,
        listeningTestId: true,
        readingTestId: true,
      },
    }),
    prisma.mockTest.findMany({
      where: {
        reviewStatus: "PUBLISHED",
        sourceType: { not: MOCK_SOURCE },
      },
      include: { blueprint: true },
      orderBy: [{ blueprint: { skill: "asc" } }, { title: "asc" }],
    }),
  ]);
  const [progress, latestAttempts] = await Promise.all([
    getPackageProgress(user.id, packs),
    prisma.attempt.findMany({
      where: { userId: user.id, mockTestId: { in: mockTests.map((t) => t.id) } },
      orderBy: { startedAt: "desc" },
      distinct: ["mockTestId"],
    }),
  ]);
  const latestByTest = new Map(latestAttempts.map((a) => [a.mockTestId, a]));
  const doneCount = (id: string) =>
    SKILLS.filter(([k]) => progress.get(id)![k].state === "done").length;
  const next =
    packs.find((p) => SKILLS.some(([k]) => progress.get(p.id)![k].state === "in-progress")) ??
    packs.find((p) => doneCount(p.id) > 0 && doneCount(p.id) < 4) ??
    packs.find((p) => doneCount(p.id) === 0);

  return (
    <div className="page-container space-y-8 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Tryout IELTS</h1>
        <p className="text-muted-foreground mt-1 max-w-2xl text-sm">
          {tr(
            `${packs.length} paket Academic lengkap, disusun dari yang termudah. Keempat skill boleh dikerjakan di hari yang berbeda.`,
            `${packs.length} complete Academic packs, ordered from easiest to hardest. You can take the four skills on different days.`,
          )}
        </p>
      </div>

      {next ? (
        <Card className="bg-brand-navy text-brand-navy-foreground">
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm">
                {doneCount(next.id) > 0
                  ? tr("Lanjutkan paket Anda", "Continue your pack")
                  : tr("Paket berikutnya", "Next pack")}
              </p>
              <p className="text-xl font-semibold">{next.title}</p>
            </div>
            <Button
              variant="secondary"
              size="lg"
              render={<Link href={`/tryout/paket/${next.code}`} />}
            >
              {doneCount(next.id) > 0
                ? `${tr("Lanjutkan", "Continue")} (${doneCount(next.id)}/4)`
                : tr("Buka paket", "Open pack")}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {packTiers.map((tier: PackTier) => {
        const list = packs.filter((p) => p.tier === tier);
        if (list.length === 0) return null;
        return (
          <section key={tier} aria-labelledby={`tier-${tier}`}>
            <h2 id={`tier-${tier}`} className="mb-3 text-lg font-semibold">
              {TIER_INFO[tier].en}{" "}
              <span className="text-muted-foreground text-sm font-normal">
                Band {list[0].targetBand}
              </span>
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((p) => {
                const pr = progress.get(p.id)!;
                return (
                  <li key={p.id}>
                    <Link
                      href={`/tryout/paket/${p.code}`}
                      className="border-border bg-card hover:border-brand-navy flex h-full flex-col justify-between gap-3 rounded-xl border p-4"
                    >
                      <span className="font-medium">{p.title}</span>
                      <span className="flex items-center justify-between gap-2">
                        <span className="flex gap-1.5">
                          {SKILLS.map(([k, short]) => (
                            <span
                              key={k}
                              className={
                                pr[k].state === "done"
                                  ? "bg-success text-success-foreground flex h-7 min-w-7 items-center justify-center rounded-md px-1 text-xs font-semibold"
                                  : pr[k].state === "in-progress"
                                    ? "bg-brand-amber text-brand-amber-foreground flex h-7 min-w-7 items-center justify-center rounded-md px-1 text-xs font-semibold"
                                    : "bg-muted text-muted-foreground flex h-7 min-w-7 items-center justify-center rounded-md px-1 text-xs"
                              }
                            >
                              {short}
                              <span className="sr-only">
                                {pr[k].state === "done"
                                  ? tr(" selesai", " done")
                                  : pr[k].state === "in-progress"
                                    ? tr(" berjalan", " in progress")
                                    : tr(" belum", " not started")}
                              </span>
                            </span>
                          ))}
                        </span>
                        {pr.overall !== null ? (
                          <span className="font-semibold tabular-nums">
                            ≈ {pr.overall.toFixed(1)}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <section aria-labelledby="tes-pendek">
        <h2 id="tes-pendek" className="text-lg font-semibold">
          {tr("Tes pendek", "Short tests")}
        </h2>
        <p className="text-muted-foreground mb-3 text-sm">
          {tr(
            "Untuk pemanasan 10–20 menit. Memakai bacaan dan audio dari Lab, jadi tanpa estimasi band.",
            "A 10–20 minute warm-up. These reuse Lab texts and audio, so there is no band estimate.",
          )}
        </p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {mockTests.map((t) => {
            const latest = latestByTest.get(t.id);
            return (
              <li key={t.id}>
                <Link
                  href={`/tryout/${t.code}`}
                  className="border-border bg-card hover:border-brand-navy flex h-full items-center justify-between gap-2 rounded-xl border p-3 text-sm"
                >
                  <span>
                    <span className="block font-medium">{t.title}</span>
                    <span className="text-muted-foreground text-xs">
                      {labels.skill[t.blueprint.skill]} · {Math.round(t.blueprint.totalSeconds / 60)}{" "}
                      {tr("menit", "min")}
                    </span>
                  </span>
                  <Badge variant="outline">
                    {!latest
                      ? tr("Mulai", "Start")
                      : latest.status === "IN_PROGRESS"
                        ? tr("Lanjutkan", "Continue")
                        : tr("Lihat Hasil / Ulangi", "View result / Retake")}
                  </Badge>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
