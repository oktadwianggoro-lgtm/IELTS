"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/*
 * recharts is the single heaviest client dependency (~340 KB raw). These
 * wrappers split it into its own chunk that loads after the page is
 * interactive, so dashboard / progress / admin analytics paint without it.
 * Charts are client-only (they measure their container), so SSR is skipped
 * and a same-size skeleton holds the space to avoid layout shift.
 */

export const LazyWeeklyAccuracyBar = dynamic(
  () => import("./weekly-accuracy-bar").then((m) => m.WeeklyAccuracyBar),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[180px] w-full" />,
  },
);

export const LazyWeeklyAccuracyBarTall = dynamic(
  () => import("./weekly-accuracy-bar").then((m) => m.WeeklyAccuracyBar),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[240px] w-full" />,
  },
);

export const LazyAnalyticsChart = dynamic(
  () => import("@/components/admin/analytics-chart").then((m) => m.AnalyticsChart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[240px] w-full" />,
  },
);
