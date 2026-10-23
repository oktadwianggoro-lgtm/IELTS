import "server-only";
import { prisma } from "@/lib/db";

/**
 * Marks every existing JWT for this user as revoked (checked in auth.ts's
 * jwt callback against `token.iat`) — closes the D-036/D-042 sign-out race
 * rather than just narrowing it. Call this BEFORE `signOut()` so the window
 * between the DB write and the cookie actually clearing is as small as
 * possible.
 */
export async function invalidateSessions(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { sessionInvalidatedAt: new Date() },
  });
}
