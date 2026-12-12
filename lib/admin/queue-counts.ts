import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/db";

/**
 * Items waiting for staff attention. Shown as badges in the admin menu AND
 * on the admin dashboard; `cache()` makes both share one set of queries per
 * request.
 */
export const getAdminQueueCounts = cache(async () => {
  const where = { reviewStatus: "IN_REVIEW" } as const;
  const [openReports, ...inReview] = await Promise.all([
    prisma.questionReport.count({ where: { status: "OPEN" } }),
    prisma.lesson.count({ where }),
    prisma.listeningPassage.count({ where }),
    prisma.readingPassage.count({ where }),
    prisma.writingTask.count({ where }),
    prisma.speakingPrompt.count({ where }),
    prisma.mockTest.count({ where }),
  ]);
  return { reviewQueue: inReview.reduce((a, b) => a + b, 0), questionReports: openReports };
});
