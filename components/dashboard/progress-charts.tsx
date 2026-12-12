"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LazyWeeklyAccuracyBarTall } from "@/components/charts/lazy";
import { useTr } from "@/lib/i18n/locale-provider";

export function ProgressCharts({
  weeklyAccuracy,
}: {
  weeklyAccuracy: { week: string; accuracyPct: number; total: number }[];
}) {
  const tr = useTr();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {tr("Tren Akurasi Mingguan", "Weekly Accuracy Trend")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {weeklyAccuracy.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {tr(
              "Belum ada data — mulai berlatih untuk melihat tren akurasi Anda.",
              "No data yet — start practising to see your accuracy trend.",
            )}
          </p>
        ) : (
          <LazyWeeklyAccuracyBarTall data={weeklyAccuracy} className="h-[240px] w-full" />
        )}
        <p className="text-muted-foreground mt-2 text-xs">
          {tr(
            "Estimasi akurasi mingguan dari soal latihan — bukan skor resmi IELTS.",
            "Weekly accuracy estimate from practice questions — not an official IELTS score.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
