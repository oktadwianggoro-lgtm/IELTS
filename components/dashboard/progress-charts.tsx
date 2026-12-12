"use client";

import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useTr } from "@/lib/i18n/locale-provider";

export function ProgressCharts({
  weeklyAccuracy,
}: {
  weeklyAccuracy: { week: string; accuracyPct: number; total: number }[];
}) {
  const tr = useTr();
  const chartConfig = {
    accuracyPct: { label: tr("Akurasi (%)", "Accuracy (%)"), color: "var(--chart-1)" },
  } satisfies ChartConfig;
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
          <ChartContainer config={chartConfig} className="h-[240px] w-full">
            <BarChart data={weeklyAccuracy}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="week"
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: string) => v.slice(5)}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey="accuracyPct"
                fill="var(--color-accuracyPct)"
                radius={4}
                minPointSize={3}
              />
            </BarChart>
          </ChartContainer>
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
