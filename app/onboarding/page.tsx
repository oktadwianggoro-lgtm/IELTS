import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { getTr } from "@/lib/i18n/get-tr";
import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard";

export async function generateMetadata() {
  const { tr } = await getTr();
  return { title: tr("Tujuan belajar", "Study goals") };
}

export default async function OnboardingPage() {
  const sessionUser = await requireUser();

  // Prefill from saved answers so revisiting (Profil → "Perbarui tujuan
  // belajar") edits the goals instead of silently resetting them to defaults.
  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { profile: true, preference: true },
  });
  const p = user?.profile;
  const pref = user?.preference;

  return (
    <OnboardingWizard
      initial={{
        goal: p?.goal,
        testType: p?.testType,
        targetOverallBand: p?.targetOverallBand,
        targetListeningBand: p?.targetListeningBand,
        targetReadingBand: p?.targetReadingBand,
        targetWritingBand: p?.targetWritingBand,
        targetSpeakingBand: p?.targetSpeakingBand,
        testDate: p?.testDate ? p.testDate.toISOString().slice(0, 10) : null,
        hardestSkill: p?.hardestSkill,
        dailyStudyMinutes: pref?.dailyStudyMinutes,
        timezone: pref?.timezone,
        interfaceLanguage: pref ? pref.interfaceLanguage : null,
        reminderEnabled: pref?.reminderEnabled,
        reminderTime: pref?.reminderTime,
      }}
    />
  );
}
