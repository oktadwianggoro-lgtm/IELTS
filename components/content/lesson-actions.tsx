"use client";

import { useState, useTransition } from "react";
import { Bookmark, BookmarkCheck, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  markLessonCompleteAction,
  saveNoteAction,
  toggleBookmarkAction,
} from "@/app/(app)/materi/actions";
import { useTr } from "@/lib/i18n/locale-provider";

export function LessonActions({
  lessonCode,
  initialBookmarked,
  initialNote,
  initialCompleted,
}: {
  lessonCode: string;
  initialBookmarked: boolean;
  initialNote: string;
  initialCompleted: boolean;
}) {
  const tr = useTr();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [note, setNote] = useState(initialNote);
  const [noteSaved, setNoteSaved] = useState(true);
  const [completed, setCompleted] = useState(initialCompleted);
  const [pending, startTransition] = useTransition();

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-medium">
          {tr("Progress Anda", "Your Progress")}
        </CardTitle>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await toggleBookmarkAction(lessonCode);
                setBookmarked(result.bookmarked);
              })
            }
          >
            {bookmarked ? (
              <>
                <BookmarkCheck className="h-4 w-4" /> {tr("Tersimpan", "Saved")}
              </>
            ) : (
              <>
                <Bookmark className="h-4 w-4" /> {tr("Simpan", "Save")}
              </>
            )}
          </Button>
          <Button
            type="button"
            variant={completed ? "secondary" : "default"}
            size="sm"
            disabled={pending || completed}
            onClick={() =>
              startTransition(async () => {
                await markLessonCompleteAction(lessonCode);
                setCompleted(true);
              })
            }
          >
            <CheckCircle2 className="h-4 w-4" />
            {completed ? tr("Selesai", "Completed") : tr("Tandai Selesai", "Mark as Complete")}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <label htmlFor="lesson-note" className="text-muted-foreground text-xs">
          {tr(
            "Catatan pribadi (hanya Anda yang bisa melihat)",
            "Private notes (only you can see them)",
          )}
        </label>
        <textarea
          id="lesson-note"
          className="border-border bg-background mt-1 w-full rounded-md border p-2 text-sm"
          rows={3}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setNoteSaved(false);
          }}
          onBlur={() =>
            startTransition(async () => {
              await saveNoteAction(lessonCode, note);
              setNoteSaved(true);
            })
          }
        />
        <p className="text-muted-foreground mt-1 text-xs">
          {noteSaved ? tr("Tersimpan", "Saved") : tr("Menyimpan...", "Saving...")}
        </p>
      </CardContent>
    </Card>
  );
}
