import { PackBreadcrumb } from "@/components/tryout/pack-breadcrumb";
import { SpeakingExam, type SpeakingPartPublic } from "@/components/tryout/speaking-exam";
import type { PackSpeaking } from "@/lib/content/pack-schema";
import { getTr } from "@/lib/i18n/get-tr";
import { getPackageWithAttempt } from "@/lib/tryout/get-package";

export const metadata = { title: "Speaking – Paket Tryout" };

export default async function PackSpeakingPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { tr } = await getTr();
  const { pack, state } = await getPackageWithAttempt(code, "SPEAKING");
  const s = pack.speaking as unknown as PackSpeaking;
  const done = state !== null && state.status !== "IN_PROGRESS";
  const parts: SpeakingPartPublic[] = [
    {
      key: "part1",
      title: "Part 1 – Introduction and interview",
      questions: s.part1.topics.flatMap((t) =>
        t.questions.map((text) => ({ topic: t.topic, text })),
      ),
      card: null,
      prepSeconds: 0,
      maxSeconds: 300,
    },
    {
      key: "part2",
      title: "Part 2 – Long turn",
      questions: [],
      card: { promptText: s.part2.promptText, points: s.part2.points },
      prepSeconds: 60,
      maxSeconds: 120,
    },
    {
      key: "part3",
      title: "Part 3 – Discussion",
      questions: s.part3.questions.map((text) => ({ topic: s.part3.topic, text })),
      card: null,
      prepSeconds: 0,
      maxSeconds: 300,
    },
  ];
  return (
    <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
      <PackBreadcrumb label={tr("Navigasi halaman", "Breadcrumb")} pack={pack} current="Speaking" />
      <h1 className="text-2xl font-semibold tracking-tight">Speaking</h1>
      <SpeakingExam
        packageCode={pack.code}
        parts={parts}
        initialState={state}
        initialModels={
          done
            ? {
                part1: s.part1.modelAnswer,
                part2: s.part2.modelAnswer,
                part3: s.part3.modelAnswer,
              }
            : null
        }
      />
    </div>
  );
}
