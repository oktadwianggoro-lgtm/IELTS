import { NextResponse } from "next/server";
import { signOut } from "@/auth";
import { getSession } from "@/lib/auth/rbac";
import { invalidateSessions } from "@/lib/auth/invalidate-sessions";

/**
 * A Route Handler, not a Server Action — see lib/auth/sign-out.ts and
 * components/layout/sign-out-button.tsx for why. A Server Action posts to
 * the CURRENT page route (e.g. /dashboard), and Next.js auto-re-renders
 * that same route's Server Components as part of completing the action
 * (since this action never calls redirect()) — using the request's
 * original, still-authenticated cookies, in the SAME response as signOut()'s
 * own cookie-clearing. That produced two conflicting Set-Cookie instructions
 * in one response and resurrected the session (D-036, re-diagnosed in
 * Fase 15 — see D-042). A Route Handler has no such auto-rerender step.
 *
 * `invalidateSessions()` (Fase 17) closes the residual race that the above
 * fix only narrowed: it marks this user's JWTs revoked in the DB before
 * `signOut()` clears the cookie, so even an in-flight prefetch response that
 * lands after this one carries a cookie-clearing Set-Cookie instead of a
 * resurrecting one — see auth.ts's jwt callback.
 */
export async function POST() {
  const session = await getSession();
  if (session?.user?.id) {
    await invalidateSessions(session.user.id);
  }
  await signOut({ redirect: false });
  return NextResponse.json({ ok: true });
}
