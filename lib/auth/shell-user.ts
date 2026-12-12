import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/db";

/** The user fields the app frame (sidebar, header, account banners) needs. One query per request. */
export const getShellUser = cache(async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      image: true,
      emailVerified: true,
      role: true,
      profile: { select: { onboardingCompletedAt: true } },
    },
  });
});

export type ShellUser = NonNullable<Awaited<ReturnType<typeof getShellUser>>>;
