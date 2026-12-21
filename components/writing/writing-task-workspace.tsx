"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  saveDraftAction,
  startWritingSubmissionAction,
  submitWritingAction,
  updateSelfAssessmentAction,
  type SubmissionDraft,
} from "@/app/(app)/writing-lab/[taskCode]/actions";
import { cn } from "@/lib/utils";
import { countWords as wordCount } from "@/lib/content/word-count";
import { useTr } from "@/lib/i18n/locale-provider";
import { SaveNote } from "@/components/tryout/self-rating";
import { useLatestSaver } from "@/components/tryout/use-latest-saver";

type VisualData = { type: "table"; headers: string[]; rows: string[][] } | null;

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function WritingTaskWorkspace({
  taskCode,
  prompt,
  visualData,
  minWords,
  suggestedMinutes,
  initialSubmission,
  revealedSampleAnswer,
  revealedChecklist,
}: {
  taskCode: string;
  prompt: string;
  visualData: VisualData;
  minWords: number;
  suggestedMinutes: number;
  initialSubmission: (SubmissionDraft & { selfAssessment: Record<string, boolean> | null }) | null;
  revealedSampleAnswer: string | null;
  revealedChecklist: string[] | null;
}) {
  const tr = useTr();
  const assessment = useLatestSaver((v: { id: string; items: Record<string, boolean> }) =>
    updateSelfAssessmentAction(v.id, v.items).then(() => true),
  );
  const [submission, setSubmission] = useState(initialSubmission);
  const [outline, setOutline] = useState(initialSubmission?.outline ?? "");
  const [body, setBody] = useState(initialSubmission?.body ?? "");
  const [sampleAnswer, setSampleAnswer] = useState(revealedSampleAnswer);
  const [checklist, setChecklist] = useState(revealedChecklist);
  const [selfAssessment, setSelfAssessment] = useState<Record<string, boolean>>(
    initialSubmission?.selfAssessment ?? {},
  );
  const [secondsLeft, setSecondsLeft] = useState(suggestedMinutes * 60);
  const [saving, setSaving] = useState(false);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const interval = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, []);

  function scheduleSave(submissionId: string, nextOutline: string, nextBody: string) {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      setSaving(true);
      saveDraftAction(submissionId, nextOutline, nextBody).finally(() => setSaving(false));
    }, 1500);
  }

  function handleStart() {
    setStarting(true);
    startWritingSubmissionAction(taskCode)
      .then((result) => {
        if ("error" in result) {
          setSubmitError(result.error);
          return;
        }
        setSubmission({ ...result, selfAssessment: null });
        setOutline(result.outline);
        setBody(result.body);
        setSampleAnswer(null);
        setChecklist(null);
        setSelfAssessment({});
        setSecondsLeft(suggestedMinutes * 60);
        setSubmitError(null);
      })
      .finally(() => setStarting(false));
  }

  function handleSubmit() {
    if (!submission) return;
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    setSubmitError(null);
    setSubmitting(true);
    submitWritingAction(submission.id, outline, body)
      .then((result) => {
        if ("error" in result) {
          setSubmitError(result.error);
          return;
        }
        setSubmission((prev) => (prev ? { ...prev, status: "SUBMITTED" } : prev));
        setSampleAnswer(result.sampleAnswer);
        setChecklist(result.checklistItems);
      })
      .finally(() => setSubmitting(false));
  }

  function handleAssessmentToggle(key: string, checked: boolean) {
    if (!submission) return;
    const next = { ...selfAssessment, [key]: checked };
    setSelfAssessment(next);
    void assessment.save({ id: submission.id, items: next });
  }

  const wc = wordCount(body);
  const underMinimum = wc < minWords;

  if (!submission) {
    return (
      <Card>
        <CardContent className="space-y-3 py-6 text-center">
          <p className="text-muted-foreground text-sm">
            {tr(
              "Belum ada draft untuk task ini. Mulai menulis kapan saja — draft tersimpan otomatis.",
              "No draft for this task yet. Start writing any time — drafts save automatically.",
            )}
          </p>
          {submitError ? (
            <p role="alert" className="text-destructive text-sm">
              {submitError}
            </p>
          ) : null}
          <Button type="button" onClick={handleStart} disabled={starting}>
            {starting ? tr("Memulai...", "Starting...") : tr("Mulai Menulis", "Start writing")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{tr("Soal", "Task")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm whitespace-pre-line">
          {prompt}
          {visualData ? (
            <table className="mt-2 w-full border-collapse text-sm">
              <thead>
                <tr>
                  {visualData.headers.map((h) => (
                    <th key={h} className="border-border border p-2 text-left">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visualData.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className="border-border border p-2">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </CardContent>
      </Card>

      {submission.status === "DRAFT" ? (
        <>
          <div className="border-border bg-card flex items-center justify-between rounded-md border p-2 text-sm">
            <span className="text-muted-foreground">
              {saving
                ? tr("Menyimpan draft...", "Saving draft...")
                : tr("Draft tersimpan", "Draft saved")}
            </span>
            <span
              role="timer"
              aria-label={tr("Sisa waktu yang disarankan", "Suggested time remaining")}
              className={cn("font-medium tabular-nums", secondsLeft < 300 && "text-destructive")}
            >
              {formatTime(secondsLeft)}
            </span>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">
                {tr("Brainstorm / Outline (opsional)", "Brainstorm / Outline (optional)")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={outline}
                onChange={(e) => {
                  setOutline(e.target.value);
                  scheduleSave(submission.id, e.target.value, body);
                }}
                aria-label={tr("Brainstorm / Outline", "Brainstorm / Outline")}
                placeholder={tr(
                  "Catat ide, poin utama, atau struktur paragraf di sini sebelum menulis...",
                  "Note your ideas, main points, or paragraph plan here before writing...",
                )}
                rows={4}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">{tr("Jawaban", "Your answer")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Textarea
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  scheduleSave(submission.id, outline, e.target.value);
                }}
                aria-label={tr("Jawaban", "Your answer")}
                placeholder={tr("Tulis jawaban Anda di sini...", "Write your answer here...")}
                rows={16}
                spellCheck
              />
              <p
                className={cn(
                  "text-xs",
                  underMinimum ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {wc} / {minWords} {tr("kata", "words")}
                {underMinimum
                  ? tr(" — di bawah jumlah kata minimum", " — below the minimum word count")
                  : ""}
              </p>
            </CardContent>
          </Card>

          {submitError ? (
            <p role="alert" className="text-destructive text-sm">
              {submitError}
            </p>
          ) : null}

          <Button type="button" onClick={handleSubmit} disabled={submitting || wc === 0}>
            {submitting ? tr("Mengirim...", "Submitting...") : "Submit"}
          </Button>
        </>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {tr("Jawaban Anda", "Your answer")} ({wc} {tr("kata", "words")})
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm whitespace-pre-line">{body}</CardContent>
          </Card>

          {checklist ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Self-Assessment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {checklist.map((item, i) => (
                  <label key={i} className="flex items-start gap-2 text-sm">
                    <Checkbox
                      checked={selfAssessment[`item-${i}`] ?? false}
                      onCheckedChange={(checked) =>
                        handleAssessmentToggle(`item-${i}`, checked === true)
                      }
                    />
                    <span>{item}</span>
                  </label>
                ))}
                <SaveNote status={assessment.status} />
                <p className="text-muted-foreground text-xs">
                  {tr(
                    "Ini refleksi mandiri, bukan penilaian otomatis atau skor resmi IELTS.",
                    "This is a self-reflection, not an automatic assessment or an official IELTS score.",
                  )}
                </p>
              </CardContent>
            </Card>
          ) : null}

          {sampleAnswer ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{tr("Contoh Jawaban", "Sample answer")}</CardTitle>
              </CardHeader>
              <CardContent className="text-muted-foreground text-sm whitespace-pre-line">
                {sampleAnswer}
              </CardContent>
            </Card>
          ) : null}

          <div className="flex gap-2">
            <Button type="button" onClick={handleStart} disabled={starting} variant="outline">
              {starting ? tr("Memulai...", "Starting...") : tr("Tulis Lagi", "Write again")}
            </Button>
            <Button render={<Link href="/writing-lab" />}>
              {tr("Kembali ke Writing Lab", "Back to Writing Lab")}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
