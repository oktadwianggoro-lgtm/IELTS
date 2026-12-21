"use client";

import { BookOpenCheck, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTr } from "@/lib/i18n/locale-provider";

/** Pilihan Mode Ujian / Mode Latihan untuk Writing dan Speaking di paket. */
export function ModeChooser({
  busy,
  onStart,
  examLabel,
  examNote,
  practiceNote,
}: {
  busy: boolean;
  onStart: (mode: "EXAM" | "PRACTICE") => void;
  examLabel: string;
  examNote: string;
  practiceNote: string;
}) {
  const tr = useTr();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="ring-brand-navy/40">
        <CardHeader>
          <Timer className="text-brand-navy h-6 w-6" aria-hidden />
          <CardTitle className="text-lg">{tr("Mode Ujian", "Exam mode")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col gap-4 text-sm">
          <p className="text-muted-foreground">{examNote}</p>
          <Button className="mt-auto" size="lg" disabled={busy} onClick={() => onStart("EXAM")}>
            {examLabel}
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <BookOpenCheck className="text-brand-teal h-6 w-6" aria-hidden />
          <CardTitle className="text-lg">{tr("Mode Latihan", "Practice mode")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col gap-4 text-sm">
          <p className="text-muted-foreground">{practiceNote}</p>
          <Button
            className="mt-auto"
            size="lg"
            variant="outline"
            disabled={busy}
            onClick={() => onStart("PRACTICE")}
          >
            {tr("Mulai Latihan", "Start practice")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
