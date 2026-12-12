"use client";

import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { useTr } from "@/lib/i18n/locale-provider";

export type WeeklyAccuracyPoint = { week: string; accuracyPct: number };

/**
 * Weekly accuracy bar chart. Imports recharts (~340 KB raw), so never import
 * this file directly from a page — use the lazy wrapper in ./lazy.tsx.
 */
export function WeeklyAccuracyBar({
  data,
  className,
}: {
  data: WeeklyAccuracyPoint[];
  className: string;
}) {
  const tr = useTr();
  const chartConfig = {
    accuracyPct: { label: tr("Akurasi (%)", "Accuracy (%)"), color: "var(--chart-1)" },
  } satisfies ChartConfig;
  return (
    <ChartContainer config={chartConfig} className={className}>
      <BarChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="week"
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: string) => v.slice(5)}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="accuracyPct" fill="var(--color-accuracyPct)" radius={4} minPointSize={3} />
      </BarChart>
    </ChartContainer>
  );
}
