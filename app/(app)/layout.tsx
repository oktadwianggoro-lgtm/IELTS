import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth/rbac";
import { isGuestEmail } from "@/lib/auth/guest";
import { prisma } from "@/lib/db";

export default async function AppGroupLayout({ children }: { children: React.ReactNode }) {
  const sessionUser = await requireUser();

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      name: true,
      email: true,
      image: true,
      emailVerified: true,
      role: true,
      profile: { select: { onboardingCompletedAt: true } },
    },
  });

  // The session is valid but the user row is gone (e.g. deleted account);
  // middleware already guarantees auth, so this should be unreachable.
  if (!user) {
    return null;
  }

  // Akun tamu (tanpa login): tidak ada email untuk diverifikasi, dan tombol
  // keluar disembunyikan karena keluar = kehilangan progres di perangkat ini.
  const guest = isGuestEmail(user.email);

  return (
    <AppShell
      user={{ name: user.name, email: user.email, image: user.image, guest }}
      emailVerified={guest || Boolean(user.emailVerified)}
      onboardingCompleted={Boolean(user.profile?.onboardingCompletedAt)}
      role={user.role}
    >
      {children}
    </AppShell>
  );
}
