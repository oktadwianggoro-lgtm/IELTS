import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import { getUserStreak, getUserXp } from "@/lib/gamification/data";
import { evaluateAndAwardAchievements, getUserAchievements } from "@/lib/gamification/achievements";
import {
  getWeeklyAccuracy,
  getRecentActivity,
  getLastTestResult,
  getNextRecommendedLesson,
} from "@/lib/gamification/dashboard-data";
import { getDashboardNotifications, maybeSendDailyReminder } from "@/lib/gamification/reminders";
import { getLearningSummary } from "@/lib/gamification/summary";
import { getTr } from "@/lib/i18n/get-tr";
import { PEDAGOGICAL_LEVEL_LABEL } from "@/lib/content/labels";
import type { PedagogicalLevel } from "@prisma/client";

export default async function DashboardPage() {
  const sessionUser = await requireUser();
  const { tr } = await getTr();
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: sessionUser.id },
    select: {
      name: true,
      email: true,
      profile: { select: { onboardingCompletedAt: true, goal: true } },
    },
  });
  const onboardingCompleted = Boolean(user.profile?.onboardingCompletedAt);

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTomorrow = new Date(startOfToday);
  startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

  const [todayItems, streak, xp, diagnosticCount] = await Promise.all([
    prisma.studyPlanItem.findMany({
      where: {
        studyPlan: { userId: sessionUser.id, isActive: true },
        scheduledDate: { gte: startOfToday, lt: startOfTomorrow },
      },
      orderBy: { order: "asc" },
      include: { lesson: { include: { module: { include: { coursePath: true } } } } },
    }),
    getUserStreak(sessionUser.id),
    getUserXp(sessionUser.id),
    prisma.diagnosticResult.count({ where: { userId: sessionUser.id, status: "COMPLETED" } }),
  ]);

  // Safe to run on every visit — idempotent (upsert, never re-awards or
  // revokes) and needs `streak` already computed above.
  await evaluateAndAwardAchievements(sessionUser.id, {
    onboardingCompleted,
    longestStreakDays: streak.longestStreakDays,
  });

  const [achievements, weeklyAccuracy, recentActivity, lastTestResult, nextLesson, notifications, summary] =
    await Promise.all([
      getUserAchievements(sessionUser.id),
      getWeeklyAccuracy(sessionUser.id),
      getRecentActivity(sessionUser.id, 10, tr),
      getLastTestResult(sessionUser.id),
      getNextRecommendedLesson(sessionUser.id),
      getDashboardNotifications(sessionUser.id, tr),
      getLearningSummary(sessionUser.id),
    ]);

  // A reminder email must never take the dashboard down (SMTP outage,
  // bad credentials…): log and carry on.
  try {
    await maybeSendDailyReminder(sessionUser.id, user.email);
  } catch (err) {
    console.error("[dashboard] daily reminder failed", err);
  }

  return (
    <DashboardContent
      userName={user.name}
      onboardingCompleted={onboardingCompleted}
      todayPlanItems={todayItems.map((item) => ({
        id: item.id,
        title: item.lesson.title,
        status: item.status,
        href: `/materi/${item.lesson.module.coursePath.code}/${item.lesson.module.code}/${item.lesson.code}`,
      }))}
      streak={streak}
      xp={xp}
      achievements={achievements}
      weeklyAccuracy={weeklyAccuracy}
      recentActivity={recentActivity.map((a) => ({ ...a, at: a.at.toISOString() }))}
      lastTestResult={
        lastTestResult
          ? lastTestResult.kind === "diagnostic"
            ? {
                ...lastTestResult,
                level: lastTestResult.level
                  ? (PEDAGOGICAL_LEVEL_LABEL[lastTestResult.level as PedagogicalLevel] ??
                    lastTestResult.level)
                  : null,
                at: lastTestResult.at.toISOString(),
              }
            : { ...lastTestResult, at: lastTestResult.at.toISOString() }
          : null
      }
      diagnosticCompleted={diagnosticCount > 0}
      nextLesson={nextLesson}
      notifications={notifications}
      summary={summary}
    />
  );
}
