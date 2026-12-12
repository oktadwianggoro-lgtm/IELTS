"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { ContentActionState } from "@/app/(admin)/admin/content/[code]/actions";
import type { ContentStatus } from "@prisma/client";
import { useTr } from "@/lib/i18n/locale-provider";
import type { Tr } from "@/lib/i18n/tr";

function actionsFor(
  tr: Tr,
): Record<ContentStatus, { to: ContentStatus; label: string; variant?: "outline" | "default" }[]> {
  const toDraft = tr("Kembalikan ke Draft", "Back to Draft");
  return {
    DRAFT: [{ to: "IN_REVIEW", label: tr("Kirim untuk Review", "Submit for Review") }],
    IN_REVIEW: [
      { to: "DRAFT", label: toDraft, variant: "outline" },
      { to: "APPROVED", label: tr("Setujui", "Approve") },
    ],
    APPROVED: [
      { to: "DRAFT", label: toDraft, variant: "outline" },
      { to: "PUBLISHED", label: tr("Terbitkan", "Publish") },
    ],
    PUBLISHED: [{ to: "ARCHIVED", label: tr("Arsipkan", "Archive"), variant: "outline" }],
    ARCHIVED: [{ to: "DRAFT", label: toDraft, variant: "outline" }],
  };
}

export function StatusTransitionButtons({
  code,
  currentStatus,
  onTransition,
}: {
  code: string;
  currentStatus: ContentStatus;
  onTransition: (code: string, targetStatus: ContentStatus) => Promise<ContentActionState>;
}) {
  const tr = useTr();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const actions = actionsFor(tr)[currentStatus] ?? [];
  if (actions.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action.to}
            type="button"
            variant={action.variant ?? "default"}
            disabled={pending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const result = await onTransition(code, action.to);
                if (result?.error) setError(result.error);
              });
            }}
          >
            {pending ? tr("Memproses...", "Processing...") : action.label}
          </Button>
        ))}
      </div>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
    </div>
  );
}
