import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NotificationSettingsForm } from "@/components/profil/notification-settings-form";
import { DeleteAccountButton } from "@/components/profil/delete-account-button";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/rbac";
import { isGuestEmail } from "@/lib/auth/guest";
import { prisma } from "@/lib/db";
import { getUserPlan } from "@/lib/subscription/get-plan";
import { PAYMENTS_ENABLED } from "@/lib/config/features";
import { onboardingLabels } from "@/lib/validation/onboarding";
import { getTr } from "@/lib/i18n/get-tr";
import Link from "next/link";

export async function generateMetadata() {
  const { tr } = await getTr();
  return { title: tr("Profil & Langganan", "Profile & Subscription") };
}

export default async function ProfilePage() {
  const sessionUser = await requireUser();
  const { tr, locale } = await getTr();
  const labels = onboardingLabels(locale);
  const ROLE_LABEL: Record<string, string> = {
    STUDENT: tr("Siswa", "Student"),
    TEACHER: tr("Guru", "Teacher"),
    ADMIN: "Admin",
  };
  // Not findUniqueOrThrow — a still-valid session whose user row is already
  // gone is a real, reachable state (e.g. a stale tab open to /profil after
  // the account was deleted from elsewhere), not an error to crash on.
  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    include: { profile: true, preference: true },
  });
  if (!user) {
    redirect("/");
  }

  const guest = isGuestEmail(user.email);
  const onboardingDone = Boolean(user.profile?.onboardingCompletedAt);
  const plan = await getUserPlan(user.id);

  return (
    <div className="page-container-narrow space-y-6 p-4 sm:p-6 lg:p-8">
      <Card>
        <CardHeader>
          <CardTitle>{tr("Akun", "Account")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">{tr("Nama", "Name")}</span>
            <span className="font-medium">{guest ? tr("Tamu", "Guest") : (user.name ?? "—")}</span>
          </div>
          {guest ? (
            <p className="text-muted-foreground pt-1">
              {tr(
                "Anda memakai aplikasi tanpa login. Progres belajar tersimpan di browser/perangkat ini; jika cookie browser dihapus atau Anda berganti perangkat, progres tidak ikut terbawa.",
                "You are using the app without signing in. Your progress is saved in this browser/device; clearing browser cookies or switching devices will not carry it over.",
              )}
            </p>
          ) : (
            <>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Email</span>
                <span className="font-medium">{user.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{tr("Status email", "Email status")}</span>
                <Badge variant={user.emailVerified ? "secondary" : "outline"}>
                  {user.emailVerified
                    ? tr("Terverifikasi", "Verified")
                    : tr("Belum diverifikasi", "Not verified")}
                </Badge>
              </div>
            </>
          )}
          <div className="flex justify-between">
            <span className="text-muted-foreground">{tr("Peran", "Role")}</span>
            <Badge variant="secondary">{ROLE_LABEL[user.role]}</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{tr("Tujuan belajar", "Study goals")}</CardTitle>
          <CardDescription>
            {onboardingDone
              ? tr("Hasil onboarding Anda. Ubah kapan saja.", "Your onboarding answers. Change them any time.")
              : tr("Anda belum melengkapi onboarding.", "You haven't completed onboarding yet.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {onboardingDone && user.profile ? (
            <>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{tr("Tujuan", "Goal")}</span>
                <span className="font-medium">
                  {user.profile.goal ? labels.learningGoal[user.profile.goal] : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{tr("Tipe tes", "Test type")}</span>
                <span className="font-medium">
                  {user.profile.testType ? labels.testType[user.profile.testType] : "—"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Target overall band</span>
                <span className="font-medium">{user.profile.targetOverallBand ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{tr("Skill tersulit", "Hardest skill")}</span>
                <span className="font-medium">
                  {user.profile.hardestSkill ? labels.skill[user.profile.hardestSkill] : "—"}
                </span>
              </div>
            </>
          ) : null}
          <Button
            render={
              <Link href="/onboarding">
                {onboardingDone
                  ? tr("Perbarui tujuan belajar", "Update study goals")
                  : tr("Lengkapi onboarding", "Complete onboarding")}
              </Link>
            }
            variant="outline"
            size="sm"
            className="mt-2"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{tr("Preferensi belajar", "Study preferences")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">
              {tr("Durasi belajar harian", "Daily study time")}
            </span>
            <span className="font-medium">
              {user.preference ? labels.dailyStudyMinutes[user.preference.dailyStudyMinutes] : "—"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">{tr("Zona waktu", "Time zone")}</span>
            <span className="font-medium">{user.preference?.timezone ?? "—"}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{tr("Notifikasi & Privasi", "Notifications & Privacy")}</CardTitle>
          <CardDescription>
            {tr(
              "Atur pengingat belajar dan apakah nama samaran Anda tampil di leaderboard XP.",
              "Manage study reminders and whether your alias appears on the XP leaderboard.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NotificationSettingsForm
            initial={{
              reminderEnabled: user.preference?.reminderEnabled ?? false,
              reminderTime: user.preference?.reminderTime ?? null,
              reviewDueReminderEnabled: user.preference?.reviewDueReminderEnabled ?? true,
              streakRiskReminderEnabled: user.preference?.streakRiskReminderEnabled ?? true,
              leaderboardOptIn: user.preference?.leaderboardOptIn ?? false,
              leaderboardAlias: user.preference?.leaderboardAlias ?? null,
              analyticsOptOut: user.preference?.analyticsOptOut ?? false,
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{tr("Data Saya", "My Data")}</CardTitle>
          <CardDescription>
            {tr("Lihat", "See the")}{" "}
            <Link href="/privasi" className="text-brand-navy underline underline-offset-2">
              {tr("Kebijakan Privasi", "Privacy Policy")}
            </Link>{" "}
            {tr(
              "untuk detail lengkap data apa yang disimpan. Menghapus akun bersifat permanen dan tidak bisa dibatalkan.",
              "for full details of what data is stored. Deleting your account is permanent and cannot be undone.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccountButton email={user.email} guest={guest} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{tr("Langganan", "Subscription")}</CardTitle>
          <CardDescription>
            {tr("Paket Anda saat ini:", "Your current plan:")}{" "}
            <Badge variant="secondary">{plan === "PREMIUM" ? "Premium" : tr("Gratis", "Free")}</Badge>
          </CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          {PAYMENTS_ENABLED ? (
            <p>
              {tr(
                "Semua fitur belajar saat ini gratis. Pembelian paket belum tersedia di platform ini.",
                "All learning features are currently free. Plan purchases are not available on this platform yet.",
              )}
            </p>
          ) : (
            <p>
              {tr(
                "Semua fitur belajar saat ini gratis untuk semua pengguna. Paket Premium (opsional) belum diaktifkan di platform ini.",
                "All learning features are currently free for everyone. The optional Premium plan has not been enabled on this platform yet.",
              )}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
