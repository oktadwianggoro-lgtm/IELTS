"use client";

import { useActionState, useSyncExternalStore } from "react";
import Link from "next/link";
import { MailWarning, Compass, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { resendVerificationAction } from "@/app/(auth)/actions";
import type { ActionState } from "@/app/(auth)/actions";
import { useTr } from "@/lib/i18n/locale-provider";

/** The onboarding banner can be hidden for the rest of the browser session. */
const ONBOARDING_DISMISS_KEY = "onboarding-banner-dismissed";
const DISMISS_EVENT = "onboarding-banner-dismissed";

function subscribeDismissed(onChange: () => void) {
  window.addEventListener(DISMISS_EVENT, onChange);
  return () => window.removeEventListener(DISMISS_EVENT, onChange);
}

function readDismissed() {
  try {
    return window.sessionStorage.getItem(ONBOARDING_DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function dismissOnboardingBanner() {
  try {
    window.sessionStorage.setItem(ONBOARDING_DISMISS_KEY, "1");
  } catch {
    // Storage unavailable (private mode): the banner simply stays.
  }
  window.dispatchEvent(new Event(DISMISS_EVENT));
}

export function AccountBanners({
  emailVerified,
  onboardingCompleted,
}: {
  emailVerified: boolean;
  onboardingCompleted: boolean;
}) {
  const tr = useTr();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    async () => resendVerificationAction(),
    null,
  );
  // Server snapshot is "not dismissed" so SSR and hydration agree.
  const onboardingDismissed = useSyncExternalStore(subscribeDismissed, readDismissed, () => false);

  const showOnboarding = !onboardingCompleted && !onboardingDismissed;
  if (emailVerified && !showOnboarding) return null;

  return (
    <div className="border-border bg-muted/40 space-y-2 border-b px-4 py-2 sm:px-6">
      {!emailVerified ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground flex items-center gap-2">
            <MailWarning className="h-4 w-4 shrink-0" aria-hidden />
            {tr("Email Anda belum diverifikasi.", "Your email has not been verified.")}
            {state?.success
              ? tr(" Email verifikasi baru telah dikirim.", " A new verification email has been sent.")
              : null}
            {state?.error ? <span className="text-destructive"> {state.error}</span> : null}
          </span>
          <form action={formAction}>
            <Button type="submit" size="sm" variant="outline" disabled={pending}>
              {pending
                ? tr("Mengirim...", "Sending...")
                : tr("Kirim ulang email verifikasi", "Resend verification email")}
            </Button>
          </form>
        </div>
      ) : null}
      {showOnboarding ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-muted-foreground flex items-center gap-2">
            <Compass className="h-4 w-4 shrink-0" aria-hidden />
            {tr(
              "Lengkapi tujuan belajar Anda agar rekomendasi lebih akurat.",
              "Complete your study goals for more accurate recommendations.",
            )}
          </span>
          <div className="flex items-center gap-1">
            <Button
              render={<Link href="/onboarding">{tr("Lengkapi sekarang", "Complete now")}</Link>}
              size="sm"
              variant="outline"
            />
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              onClick={dismissOnboardingBanner}
              aria-label={tr("Sembunyikan pengingat ini", "Hide this reminder")}
              title={tr("Sembunyikan pengingat ini", "Hide this reminder")}
            >
              <X aria-hidden />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
