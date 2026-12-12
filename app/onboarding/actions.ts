"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { makeOnboardingSchema } from "@/lib/validation/onboarding";
import { getTr } from "@/lib/i18n/get-tr";
import { LOCALE_COOKIE } from "@/lib/i18n/dictionary";
import type { ActionState } from "../(auth)/actions";

function numberOrUndefined(value: FormDataEntryValue | null): number | undefined {
  if (!value || value === "") return undefined;
  const n = Number(value);
  return Number.isNaN(n) ? undefined : n;
}

export async function completeOnboardingAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const { tr } = await getTr();

  const parsed = makeOnboardingSchema(tr).safeParse({
    goal: formData.get("goal"),
    testType: formData.get("testType"),
    targetOverallBand: numberOrUndefined(formData.get("targetOverallBand")),
    targetListeningBand: numberOrUndefined(formData.get("targetListeningBand")),
    targetReadingBand: numberOrUndefined(formData.get("targetReadingBand")),
    targetWritingBand: numberOrUndefined(formData.get("targetWritingBand")),
    targetSpeakingBand: numberOrUndefined(formData.get("targetSpeakingBand")),
    testDate: formData.get("testDate") || undefined,
    hardestSkill: formData.get("hardestSkill") || undefined,
    dailyStudyMinutes: formData.get("dailyStudyMinutes"),
    timezone: formData.get("timezone"),
    interfaceLanguage: formData.get("interfaceLanguage"),
    reminderEnabled: formData.get("reminderEnabled") === "on",
    reminderTime: formData.get("reminderTime") || undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const data = parsed.data;

  const profileData = {
    goal: data.goal,
    testType: data.testType,
    targetOverallBand: data.targetOverallBand ?? null,
    targetListeningBand: data.targetListeningBand ?? null,
    targetReadingBand: data.targetReadingBand ?? null,
    targetWritingBand: data.targetWritingBand ?? null,
    targetSpeakingBand: data.targetSpeakingBand ?? null,
    testDate: data.testDate ? new Date(data.testDate) : null,
    hardestSkill: data.hardestSkill ?? null,
    onboardingCompletedAt: new Date(),
  };
  const preferenceData = {
    dailyStudyMinutes: data.dailyStudyMinutes,
    timezone: data.timezone,
    interfaceLanguage: data.interfaceLanguage,
    reminderEnabled: data.reminderEnabled,
    reminderTime: data.reminderEnabled ? (data.reminderTime ?? null) : null,
  };

  // Upsert, not update: seeded admins and OAuth sign-ups have no Profile /
  // UserPreference row yet, and update() would throw P2025 for them.
  await prisma.$transaction([
    prisma.profile.upsert({
      where: { userId: user.id },
      update: profileData,
      create: { userId: user.id, ...profileData },
    }),
    prisma.userPreference.upsert({
      where: { userId: user.id },
      update: preferenceData,
      create: { userId: user.id, ...preferenceData },
    }),
  ]);

  const cookieStore = await cookies();
  // The cookie holds the app locale ("id"/"en"), not the DB enum ("ID"/"EN").
  cookieStore.set(LOCALE_COOKIE, data.interfaceLanguage === "EN" ? "en" : "id", {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  redirect("/dashboard");
}
