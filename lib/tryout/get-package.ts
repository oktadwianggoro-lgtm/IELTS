import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import type { PackAttemptState } from "@/app/(app)/tryout/paket/[code]/actions";

/** Paket terbit + sesi Writing/Speaking terakhir milik pengguna. */
export async function getPackageWithAttempt(code: string, skill: "WRITING" | "SPEAKING") {
  const user = await requireUser();
  const pack = await prisma.testPackage.findUnique({ where: { code } });
  if (!pack || pack.reviewStatus !== "PUBLISHED") notFound();
  const a = await prisma.packageAttempt.findFirst({
    where: { userId: user.id, packageId: pack.id, skill },
    orderBy: { startedAt: "desc" },
  });
  const state: PackAttemptState | null = a && {
    id: a.id,
    status: a.status as PackAttemptState["status"],
    deadlineAt: a.deadlineAt?.toISOString() ?? null,
    data: a.data as PackAttemptState["data"],
    selfCriteria: a.selfCriteria as PackAttemptState["selfCriteria"],
    selfBand: a.selfBand,
  };
  return { pack, state };
}
