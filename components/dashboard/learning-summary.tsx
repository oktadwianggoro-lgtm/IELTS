"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getLabels } from "@/lib/content/labels";
import type { LearningSummaryData } from "@/lib/gamification/summary";
import { useLocale, useTr } from "@/lib/i18n/locale-provider";

const EXAM = [
  ["LISTENING", "Listening"],
  ["READING", "Reading"],
  ["WRITING", "Writing"],
  ["SPEAKING", "Speaking"],
] as const;

/** Tempat berlatih untuk memperbaiki skill terlemah. */
const PRACTISE: Record<string, string> = {
  LISTENING: "/listening-lab",
  READING: "/reading-lab",
  WRITING: "/writing-lab",
  SPEAKING: "/speaking-lab",
  GRAMMAR: "/latihan-harian?fokus=grammar",
  VOCABULARY: "/latihan-harian?fokus=vocabulary",
  PRONUNCIATION: "/latihan-harian?fokus=pronunciation",
  TEST_STRATEGY: "/latihan-harian?fokus=strategi",
};

export function LearningSummary({ summary }: { summary: LearningSummaryData }) {
  const tr = useTr();
  const { locale } = useLocale();
  const labels = getLabels(locale);
  const { bands, overall, target, accuracy, weakest, totals, openTest } = summary;

  const next = openTest
    ? {
        text: tr(`Tes “${openTest.title}” belum selesai.`, `“${openTest.title}” is unfinished.`),
        action: tr("Lanjutkan tes", "Continue the test"),
        href: openTest.href,
      }
    : weakest
      ? {
          text: tr(
            `${labels.skill[weakest]} paling sering salah akhir-akhir ini.`,
            `${labels.skill[weakest]} is where you slip most lately.`,
          ),
          action: tr(`Latih ${labels.skill[weakest]}`, `Practise ${labels.skill[weakest]}`),
          href: PRACTISE[weakest],
        }
      : totals.tests === 0
        ? {
            text: tr(
              "Belum ada tryout. Satu paket memberi gambaran band Anda.",
              "No mock test yet. One pack gives you a picture of your band.",
            ),
            action: tr("Lihat paket tryout", "See the mock tests"),
            href: "/tryout",
          }
        : {
            text: tr("Jaga ritme dengan satu set latihan.", "Keep the rhythm with one practice set."),
            action: tr("Mulai latihan", "Start practising"),
            href: "/latihan-harian",
          };

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle className="text-base">{tr("Perkiraan band", "Estimated bands")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
            <p>
              <span className="text-brand-navy block text-5xl font-bold tabular-nums">
                {overall?.toFixed(1) ?? "–"}
              </span>
              <span className="text-muted-foreground text-sm">
                {tr("keseluruhan", "overall")}
              </span>
            </p>
            <p>
              <span className="block text-2xl font-semibold tabular-nums">
                {target?.toFixed(1) ?? "–"}
              </span>
              <Link href="/onboarding" className="text-sm underline underline-offset-2">
                {target ? tr("target, ubah", "target, change") : tr("pasang target", "set a target")}
              </Link>
            </p>
          </div>
          <dl className="space-y-2">
            {EXAM.map(([key, name]) => {
              const b = bands[key];
              return (
                <div key={key} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-3">
                  <dt className="text-sm">{name}</dt>
                  <dd className="bg-muted relative h-2.5 rounded-full" aria-hidden>
                    <span
                      className="bg-brand-navy absolute inset-y-0 left-0 rounded-full"
                      style={{ width: `${((b ?? 0) / 9) * 100}%` }}
                    />
                    {target ? (
                      <span
                        className="bg-brand-amber absolute -inset-y-1 w-0.5"
                        style={{ left: `${(target / 9) * 100}%` }}
                      />
                    ) : null}
                  </dd>
                  <dd className="text-right text-sm font-semibold tabular-nums">
                    {b?.toFixed(1) ?? "–"}
                  </dd>
                </div>
              );
            })}
          </dl>
          <p className="text-muted-foreground text-xs">
            {tr(
              "Listening dan Reading dari tryout 40 soal terakhir; Writing dan Speaking dari penilaian diri. Bukan skor resmi IELTS.",
              "Listening and Reading come from your last 40-question tests; Writing and Speaking from self-assessment. Not official IELTS scores.",
            )}{" "}
            <Link href="/skor-ielts" className="underline">
              {tr("Arti tiap band", "What each band means")}
            </Link>
          </p>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4 lg:col-span-2">
        <Card className="bg-brand-navy text-brand-navy-foreground">
          <CardContent className="space-y-3">
            <p className="font-medium">{next.text}</p>
            <Button variant="secondary" render={<Link href={next.href} />}>
              {next.action} <ArrowRight aria-hidden />
            </Button>
          </CardContent>
        </Card>
        <Card className="flex-1">
          <CardHeader>
            <CardTitle className="text-base">
              {tr("Ketepatan 60 hari terakhir", "Accuracy, last 60 days")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {accuracy.length === 0 ? (
              <p className="text-muted-foreground">
                {tr(
                  "Muncul setelah minimal 8 jawaban di satu skill.",
                  "Appears after at least 8 answers in one skill.",
                )}
              </p>
            ) : (
              accuracy.map((a) => (
                <p key={a.skill} className="flex justify-between gap-2">
                  <span>{labels.skill[a.skill]}</span>
                  <span className="tabular-nums">
                    {Math.round((a.correct / a.total) * 100)}%{" "}
                    <span className="text-muted-foreground">
                      ({a.correct}/{a.total})
                    </span>
                  </span>
                </p>
              ))
            )}
            <p className="text-muted-foreground border-border border-t pt-2 text-xs">
              {tr(
                `Total: ${totals.answers} soal dijawab, ${totals.lessons} pelajaran selesai, ${totals.tests} sesi tryout.`,
                `Total: ${totals.answers} questions answered, ${totals.lessons} lessons finished, ${totals.tests} test sessions.`,
              )}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
