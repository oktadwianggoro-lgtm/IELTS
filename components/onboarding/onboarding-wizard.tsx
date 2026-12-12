"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { completeOnboardingAction } from "@/app/onboarding/actions";
import type { ActionState } from "@/app/(auth)/actions";
import {
  onboardingLabels,
  dailyStudyMinutesValues,
  interfaceLanguageValues,
  learningGoalValues,
  skillNameValues,
  testTypeValues,
} from "@/lib/validation/onboarding";
import { cn } from "@/lib/utils";
import { useLocale, useTr } from "@/lib/i18n/locale-provider";

/** Existing answers, so "Update study goals" edits instead of resetting them. */
export type OnboardingInitialValues = {
  goal?: string | null;
  testType?: string | null;
  targetOverallBand?: number | null;
  targetListeningBand?: number | null;
  targetReadingBand?: number | null;
  targetWritingBand?: number | null;
  targetSpeakingBand?: number | null;
  /** yyyy-mm-dd */
  testDate?: string | null;
  hardestSkill?: string | null;
  dailyStudyMinutes?: string | null;
  timezone?: string | null;
  interfaceLanguage?: string | null;
  reminderEnabled?: boolean | null;
  reminderTime?: string | null;
};

const TIMEZONES = [
  { value: "Asia/Jakarta", label: "WIB — Jakarta" },
  { value: "Asia/Makassar", label: "WITA — Makassar" },
  { value: "Asia/Jayapura", label: "WIT — Jayapura" },
];

function NextButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <Button type="button" onClick={onClick}>
      {label}
    </Button>
  );
}

function BackButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <Button type="button" variant="outline" onClick={onClick}>
      {label}
    </Button>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  const tr = useTr();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? tr("Menyimpan...", "Saving...") : tr("Selesai", "Finish")}
    </Button>
  );
}

export function OnboardingWizard({ initial = {} }: { initial?: OnboardingInitialValues }) {
  const tr = useTr();
  const { locale } = useLocale();
  const labels = onboardingLabels(locale);
  const STEPS = [
    tr("Tujuan", "Goal"),
    tr("Target", "Target"),
    tr("Kebiasaan belajar", "Study habits"),
  ];
  const [state, formAction] = useActionState<ActionState, FormData>(completeOnboardingAction, null);
  const [step, setStep] = useState(0);
  const [reminderEnabled, setReminderEnabled] = useState(Boolean(initial.reminderEnabled));
  const bandDefault = (v: number | null | undefined) => (v == null ? undefined : v);

  const hasErrors = Boolean(state?.fieldErrors && Object.keys(state.fieldErrors).length > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tr("Ceritakan tujuan belajar Anda", "Tell us about your study goals")}</CardTitle>
        <CardDescription>
          {tr(
            `Langkah ${step + 1} dari ${STEPS.length}: ${STEPS[step]}. Anda bisa melewati ini dan mengisinya nanti dari halaman Beranda.`,
            `Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}. You can skip this and fill it in later from the Home page.`,
          )}
        </CardDescription>
        <Progress value={((step + 1) / STEPS.length) * 100} className="mt-2" />
      </CardHeader>
      <CardContent>
        {hasErrors ? (
          <p className="text-destructive mb-4 text-sm">
            {tr(
              "Ada isian yang belum valid. Periksa kembali langkah sebelumnya.",
              "Some answers are not valid yet. Please check the previous steps.",
            )}
          </p>
        ) : null}
        <form action={formAction} className="space-y-6">
          {/* Step 0: Goal + test type */}
          <section className={cn("space-y-5", step !== 0 && "hidden")}>
            <div className="space-y-2">
              <Label>{tr("Apa tujuan utama belajar IELTS Anda?", "What is your main reason for taking IELTS?")}</Label>
              <RadioGroup
                name="goal"
                defaultValue={initial.goal ?? "STUDY_SCHOLARSHIP"}
                className="grid-cols-1"
              >
                {learningGoalValues.map((value) => (
                  <label
                    key={value}
                    className="border-border has-[[data-checked]]:border-brand-navy flex items-center gap-2 rounded-md border p-2.5 text-sm"
                  >
                    <RadioGroupItem value={value} />
                    {labels.learningGoal[value]}
                  </label>
                ))}
              </RadioGroup>
            </div>
            <div className="space-y-2">
              <Label>{tr("Tipe tes IELTS", "IELTS test type")}</Label>
              <RadioGroup
                name="testType"
                defaultValue={initial.testType ?? "UNDECIDED"}
                className="grid-cols-1"
              >
                {testTypeValues.map((value) => (
                  <label
                    key={value}
                    className="border-border has-[[data-checked]]:border-brand-navy flex items-center gap-2 rounded-md border p-2.5 text-sm"
                  >
                    <RadioGroupItem value={value} />
                    {labels.testType[value]}
                  </label>
                ))}
              </RadioGroup>
            </div>
            <div className="flex justify-between">
              <Button
                render={<Link href="/dashboard">{tr("Lewati, isi nanti", "Skip for now")}</Link>}
                variant="ghost"
              />
              <NextButton onClick={() => setStep(1)} label={`${tr("Lanjut", "Next")}: ${STEPS[1]}`} />
            </div>
          </section>

          {/* Step 1: Targets */}
          <section className={cn("space-y-5", step !== 1 && "hidden")}>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="targetOverallBand">
                  {tr("Target overall band (opsional)", "Target overall band (optional)")}
                </Label>
                <Input
                  id="targetOverallBand"
                  name="targetOverallBand"
                  type="number"
                  step={0.5}
                  min={1}
                  max={9}
                  defaultValue={bandDefault(initial.targetOverallBand)}
                  placeholder={tr("mis. 6.5", "e.g. 6.5")}
                />
              </div>
              {skillNameValues.map((skill) => (
                <div key={skill} className="space-y-1.5">
                  <Label htmlFor={`target${skill}Band`}>{labels.skill[skill]}</Label>
                  <Input
                    id={`target${skill}Band`}
                    name={`target${skill[0]}${skill.slice(1).toLowerCase()}Band`}
                    type="number"
                    step={0.5}
                    min={1}
                    max={9}
                    defaultValue={bandDefault(
                      {
                        LISTENING: initial.targetListeningBand,
                        READING: initial.targetReadingBand,
                        WRITING: initial.targetWritingBand,
                        SPEAKING: initial.targetSpeakingBand,
                      }[skill],
                    )}
                    placeholder={tr("opsional", "optional")}
                  />
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="testDate">{tr("Tanggal tes (opsional)", "Test date (optional)")}</Label>
              <Input
                id="testDate"
                name="testDate"
                type="date"
                defaultValue={initial.testDate ?? undefined}
              />
            </div>
            <div className="space-y-2">
              <Label>
                {tr("Skill yang paling Anda rasa sulit (opsional)", "The skill you find hardest (optional)")}
              </Label>
              <Select name="hardestSkill" defaultValue={initial.hardestSkill ?? undefined}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={tr("Pilih skill", "Choose a skill")} />
                </SelectTrigger>
                <SelectContent>
                  {skillNameValues.map((skill) => (
                    <SelectItem key={skill} value={skill}>
                      {labels.skill[skill]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-between">
              <BackButton onClick={() => setStep(0)} label={`${tr("Kembali", "Back")}: ${STEPS[0]}`} />
              <NextButton onClick={() => setStep(2)} label={`${tr("Lanjut", "Next")}: ${STEPS[2]}`} />
            </div>
          </section>

          {/* Step 2: Study habits */}
          <section className={cn("space-y-5", step !== 2 && "hidden")}>
            <div className="space-y-2">
              <Label>{tr("Berapa lama Anda bisa belajar per hari?", "How long can you study each day?")}</Label>
              <RadioGroup
                name="dailyStudyMinutes"
                defaultValue={initial.dailyStudyMinutes ?? "TWENTY"}
                className="grid-cols-2 sm:grid-cols-3"
              >
                {dailyStudyMinutesValues.map((value) => (
                  <label
                    key={value}
                    className="border-border has-[[data-checked]]:border-brand-navy flex items-center gap-2 rounded-md border p-2.5 text-sm"
                  >
                    <RadioGroupItem value={value} />
                    {labels.dailyStudyMinutes[value]}
                  </label>
                ))}
              </RadioGroup>
            </div>
            <div className="space-y-2">
              <Label>{tr("Zona waktu", "Time zone")}</Label>
              <Select name="timezone" defaultValue={initial.timezone ?? "Asia/Jakarta"}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{tr("Bahasa antarmuka", "Interface language")}</Label>
              <RadioGroup
                name="interfaceLanguage"
                defaultValue={initial.interfaceLanguage ?? (locale === "en" ? "EN" : "ID")}
                className="grid-cols-2"
              >
                {interfaceLanguageValues.map((value) => (
                  <label
                    key={value}
                    className="border-border has-[[data-checked]]:border-brand-navy flex items-center gap-2 rounded-md border p-2.5 text-sm"
                  >
                    <RadioGroupItem value={value} />
                    {value === "ID" ? "Bahasa Indonesia" : "English"}
                  </label>
                ))}
              </RadioGroup>
            </div>
            <div className="border-border flex items-center justify-between rounded-md border p-3">
              <div>
                <p className="text-sm font-medium">{tr("Pengingat belajar harian", "Daily study reminder")}</p>
                <p className="text-muted-foreground text-xs">
                  {tr("Bisa dimatikan kapan saja.", "You can turn it off at any time.")}
                </p>
              </div>
              <Switch
                name="reminderEnabled"
                checked={reminderEnabled}
                onCheckedChange={setReminderEnabled}
              />
            </div>
            {reminderEnabled ? (
              <div className="space-y-1.5">
                <Label htmlFor="reminderTime">{tr("Jam pengingat", "Reminder time")}</Label>
                <Input
                  id="reminderTime"
                  name="reminderTime"
                  type="time"
                  defaultValue={initial.reminderTime ?? "19:00"}
                />
              </div>
            ) : null}
            {state?.error ? <p className="text-destructive text-sm">{state.error}</p> : null}
            <div className="flex justify-between">
              <BackButton onClick={() => setStep(1)} label={`${tr("Kembali", "Back")}: ${STEPS[1]}`} />
              <SubmitButton />
            </div>
          </section>
        </form>
      </CardContent>
    </Card>
  );
}
