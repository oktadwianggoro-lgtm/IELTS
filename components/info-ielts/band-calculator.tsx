"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { interpretBands, type BandInterpretation, type SkillKey } from "@/lib/scoring/interpret-bands";
import { BAND_SCALE } from "@/lib/scoring/band-examples";
import { useTr } from "@/lib/i18n/locale-provider";

const BAND_OPTIONS = Array.from({ length: 19 }, (_, i) => (i * 0.5).toFixed(1));

const SKILLS = [
  { key: "listening", label: "Listening" },
  { key: "reading", label: "Reading" },
  { key: "writing", label: "Writing" },
  { key: "speaking", label: "Speaking" },
] as const;

/**
 * Pure client-side calculation — `calculateOverallBand()` has no "server
 * only" import, so this doesn't need a round trip. Combines four
 * already-known/estimated per-skill bands using the official ielts.org
 * rounding rule (verified and unit-tested, see docs/SCORING.md) — it does
 * NOT estimate a skill's band from raw answers; the user supplies all
 * four themselves (e.g. from a real test, or their own self-assessment).
 */
export function BandCalculator() {
  const tr = useTr();
  const [bands, setBands] = useState<Record<SkillKey, string>>({
    listening: "6.0",
    reading: "6.0",
    writing: "6.0",
    speaking: "6.0",
  });
  const [result, setResult] = useState<BandInterpretation | null>(null);

  function update(key: SkillKey, value: string | null) {
    if (!value) return;
    setBands((prev) => ({ ...prev, [key]: value }));
    setResult(null);
  }

  function handleCalculate() {
    setResult(
      interpretBands({
        listening: Number(bands.listening),
        reading: Number(bands.reading),
        writing: Number(bands.writing),
        speaking: Number(bands.speaking),
      }),
    );
  }

  const level = result ? BAND_SCALE.find((b) => b.band === Math.floor(result.overall)) : null;
  const names = (keys: SkillKey[]) =>
    keys.map((k) => SKILLS.find((x) => x.key === k)!.label).join(", ");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SKILLS.map((s) => (
          <div key={s.key} className="space-y-1">
            <Label htmlFor={`band-${s.key}`}>{s.label}</Label>
            <Select value={bands[s.key]} onValueChange={(v) => update(s.key, v)}>
              <SelectTrigger id={`band-${s.key}`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BAND_OPTIONS.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
      <Button type="button" onClick={handleCalculate}>
        {tr("Hitung Overall Band", "Calculate Overall Band")}
      </Button>
      {result !== null ? (
        <div className="border-border space-y-2 rounded-lg border p-4 text-sm" aria-live="polite">
          <p>
            {tr("Estimasi overall band:", "Estimated overall band:")}{" "}
            <span className="text-2xl font-bold" data-testid="band-calculator-result">
              {result.overall}
            </span>{" "}
            <span className="text-muted-foreground">
              ({tr("rata-rata", "average")} {result.average.toFixed(3)})
            </span>
          </p>
          {level ? (
            <p>
              <strong>{level.name}.</strong> {tr(level.ability.id, level.ability.en)}
            </p>
          ) : null}
          {result.strongest.length > 0 ? (
            <p>
              {tr("Terkuat", "Strongest")}: {names(result.strongest)}. {tr("Terlemah", "Weakest")}:{" "}
              {names(result.weakest)}.
            </p>
          ) : null}
          <ul className="list-disc space-y-1 pl-5">
            {result.advice.map((a) => (
              <li key={a.en}>{tr(a.id, a.en)}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <p className="text-muted-foreground text-xs">
        {tr(
          "Kalkulator ini hanya menerapkan rumus pembulatan resmi IELTS terhadap empat angka band yang Anda masukkan sendiri — bukan menilai jawaban Anda. Masukkan band asli dari tes resmi, atau estimasi Anda sendiri per skill, untuk melihat kemungkinan overall band.",
          "This calculator only applies the official IELTS rounding rule to the four band scores you enter yourself — it does not assess your answers. Enter your real bands from an official test, or your own estimate for each skill, to see the likely overall band.",
        )}
      </p>
    </div>
  );
}
