"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { generateStudyPlanAction } from "@/app/(app)/mulai-dari-sini/diagnostic/[resultId]/actions";

/** "Buat Ulang Rencana": rebuild the plan from the latest completed
 * diagnostic (fresh lesson progress, current preferences/test date). */
export async function regenerateStudyPlanAction(): Promise<void> {
  const user = await requireUser();
  const latest = await prisma.diagnosticResult.findFirst({
    where: { userId: user.id, status: "COMPLETED" },
    orderBy: { completedAt: "desc" },
    select: { id: true },
  });
  if (!latest) redirect("/mulai-dari-sini");
  await generateStudyPlanAction(latest.id);
}

export async function markStudyPlanItemDoneAction(itemId: string): Promise<void> {
  const user = await requireUser();

  const item = await prisma.studyPlanItem.findUnique({
    where: { id: itemId },
    include: { studyPlan: true },
  });
  if (!item || item.studyPlan.userId !== user.id) return;

  await prisma.$transaction([
    prisma.studyPlanItem.update({ where: { id: itemId }, data: { status: "DONE" } }),
    prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId: user.id, lessonId: item.lessonId } },
      update: { status: "COMPLETED", completedAt: new Date() },
      create: {
        userId: user.id,
        lessonId: item.lessonId,
        status: "COMPLETED",
        completedAt: new Date(),
      },
    }),
  ]);

  revalidatePath("/rencana-belajar");
  revalidatePath("/dashboard");
}
