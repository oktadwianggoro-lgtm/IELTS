"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { countWords } from "@/lib/content/word-count";
import type { BandExampleSet } from "@/lib/scoring/band-examples";
import { useTr } from "@/lib/i18n/locale-provider";

/** Contoh jawaban satu tugas yang sama di Band 5–9, dibandingkan per tombol. */
export function BandExamples({ set }: { set: BandExampleSet }) {
  const tr = useTr();
  const [band, setBand] = useState(6);
  const ex = set.examples.find((e) => e.band === band)!;
  return (
    <Card>
      <CardContent className="space-y-4">
        <p className="bg-muted/50 rounded-lg p-3 text-sm">{set.prompt}</p>
        <div
          role="group"
          aria-label={tr("Pilih band contoh", "Choose a sample band")}
          className="flex flex-wrap gap-2"
        >
          {set.examples.map((e) => (
            <Button
              key={e.band}
              size="sm"
              variant={e.band === band ? "default" : "outline"}
              aria-pressed={e.band === band}
              onClick={() => setBand(e.band)}
            >
              Band {e.band}
            </Button>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]" aria-live="polite">
          <div>
            <p className="leading-7 whitespace-pre-line">{ex.text}</p>
            <p className="text-muted-foreground mt-2 text-xs">
              {countWords(ex.text)} {tr("kata", "words")}
            </p>
          </div>
          <div className="space-y-3 text-sm">
            <p>
              <strong className="text-success">{tr("Kekuatan", "Strengths")}:</strong>{" "}
              {tr(ex.strengths.id, ex.strengths.en)}
            </p>
            <p>
              <strong className="text-destructive">{tr("Kelemahan", "Weaknesses")}:</strong>{" "}
              {tr(ex.weaknesses.id, ex.weaknesses.en)}
            </p>
            <dl className="space-y-2">
              {set.criteria.map((c, i) => (
                <div key={c}>
                  <dt className="font-medium">{c}</dt>
                  <dd className="text-muted-foreground">
                    {tr(ex.analysis[i].id, ex.analysis[i].en)}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="border-brand-teal border-l-4 pl-3">
              <strong>{tr("Untuk naik", "To move up")}:</strong> {tr(ex.advice.id, ex.advice.en)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
