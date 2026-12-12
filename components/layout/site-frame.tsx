import { AppShell } from "@/components/layout/app-shell";
import { PublicFooter, PublicHeader } from "@/components/layout/public-header";
import { getSession } from "@/lib/auth/rbac";
import { getShellUser } from "@/lib/auth/shell-user";

/**
 * Frame for pages that are BOTH public and part of the app menu (Info IELTS,
 * Privacy). Signed-in users keep the full app frame — sidebar, header,
 * bottom nav — so clicking "Info IELTS" in the menu doesn't suddenly drop
 * them out of the app; visitors get the public header/footer.
 *
 * Children are the page body WITHOUT a <main> (each branch provides one).
 */
export async function SiteFrame({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  const user = session?.user ? await getShellUser(session.user.id) : null;

  if (user) {
    return (
      <AppShell
        user={{ name: user.name, email: user.email, image: user.image }}
        emailVerified={Boolean(user.emailVerified)}
        onboardingCompleted={Boolean(user.profile?.onboardingCompletedAt)}
        role={user.role}
      >
        {children}
      </AppShell>
    );
  }

  return (
    <div className="flex min-h-svh flex-col">
      <PublicHeader />
      <main className="flex flex-1 flex-col">{children}</main>
      <PublicFooter />
    </div>
  );
}
