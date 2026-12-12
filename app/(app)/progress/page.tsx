import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getUserStreak, getUserXp } from "@/lib/gamification/data";
import { getUserAchievements } from "@/lib/gamification/achievements";
import { achievementText } from "@/lib/gamification/catalog";
import { getSkillProgress, getLeaderboard } from "@/lib/gamification/progress";
import { getWeeklyAccuracy } from "@/lib/gamification/dashboard-data";
import { SKILL_AREA_LABEL } from "@/lib/content/labels";
import { ProgressCharts } from "@/components/dashboard/progress-charts";
import { getTr } from "@/lib/i18n/get-tr";
import { intlLocale } from "@/lib/i18n/tr";

export default async function ProgressPage() {
  const sessionUser = await requireUser();
  const { tr, locale } = await getTr();
  const preference = await prisma.userPreference.findUnique({ where: { userId: sessionUser.id } });

  const [streak, xp, achievements, skillProgress, weeklyAccuracy, leaderboard] = await Promise.all([
    getUserStreak(sessionUser.id),
    getUserXp(sessionUser.id),
    getUserAchievements(sessionUser.id),
    getSkillProgress(sessionUser.id),
    getWeeklyAccuracy(sessionUser.id, 12),
    getLeaderboard(sessionUser.id),
  ]);

  const earnedCount = achievements.filter((a) => a.earned).length;

  return (
    <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {tr("Progress & Laporan", "Progress & Reports")}
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {tr(
            "Ringkasan belajar berdasarkan aktivitas Anda yang sesungguhnya — estimasi untuk motivasi, bukan skor resmi IELTS.",
            "A summary of your actual study activity — motivational estimates, not official IELTS scores.",
          )}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Level {xp.level}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{xp.xp} XP</p>
            <p className="text-muted-foreground text-xs">
              {xp.current} / {xp.needed} {tr("menuju level", "to level")} {xp.level + 1}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Streak</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {streak.currentStreakDays} {tr("hari", "days")}
            </p>
            <p className="text-muted-foreground text-xs">
              {tr("Rekor", "Best")}: {streak.longestStreakDays} {tr("hari", "days")}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              {tr("Pencapaian", "Achievements")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">
              {earnedCount} / {achievements.length}
            </p>
            <p className="text-muted-foreground text-xs">{tr("badge diraih", "badges earned")}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {tr("Progress per Skill", "Progress by Skill")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {skillProgress.map((s) => (
            <div key={s.skill} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span>{SKILL_AREA_LABEL[s.skill]}</span>
                <span className="text-muted-foreground">
                  {s.accuracyPct !== null
                    ? `${s.accuracyPct}% (${s.correct}/${s.total})`
                    : tr("Belum ada data", "No data yet")}
                </span>
              </div>
              <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                <div className="bg-brand-teal h-full" style={{ width: `${s.accuracyPct ?? 0}%` }} />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <ProgressCharts weeklyAccuracy={weeklyAccuracy} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{tr("Semua Pencapaian", "All Achievements")}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {achievements.map((a) => {
            const text = achievementText(a.code, locale, a);
            return (
              <div
                key={a.code}
                // Locked badges: dashed border instead of fading the whole tile,
                // which dropped text contrast below WCAG AA (same as dashboard).
                className={`rounded-md border p-3 text-center text-sm ${a.earned ? "border-brand-teal bg-brand-teal/10" : "border-border text-muted-foreground border-dashed"}`}
              >
                <p className="font-medium">{text.title}</p>
                <p className="text-muted-foreground mt-1 text-xs">{text.description}</p>
                {a.earned && a.earnedAt ? (
                  <p className="text-muted-foreground mt-1 text-xs">
                    {new Date(a.earnedAt).toLocaleDateString(intlLocale(locale))}
                  </p>
                ) : null}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {tr("Leaderboard (Opsional)", "Leaderboard (Optional)")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {!preference?.leaderboardOptIn ? (
            <p className="text-muted-foreground text-sm">
              {tr(
                "Anda belum ikut leaderboard. Aktifkan dengan nama samaran di",
                "You haven't joined the leaderboard. Turn it on with an alias in",
              )}{" "}
              <Link href="/profil" className="underline">
                {tr("Profil & Langganan", "Profile & Subscription")}
              </Link>
              .
            </p>
          ) : null}
          {leaderboard.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {tr("Belum ada peserta leaderboard.", "No leaderboard participants yet.")}
            </p>
          ) : (
            <ol className="space-y-1 text-sm">
              {leaderboard.map((entry, i) => (
                <li
                  key={`${entry.alias}-${i}`}
                  className={`flex justify-between rounded px-2 py-1 ${entry.isCurrentUser ? "bg-brand-navy/10 font-medium" : ""}`}
                >
                  <span>
                    {i + 1}. {entry.alias}
                    {entry.isCurrentUser ? (
                      <Badge className="ml-2" variant="outline">
                        {tr("Anda", "You")}
                      </Badge>
                    ) : null}
                  </span>
                  <span>{entry.xp} XP</span>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
