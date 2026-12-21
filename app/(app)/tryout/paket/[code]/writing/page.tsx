import { PackBreadcrumb } from "@/components/tryout/pack-breadcrumb";
import { WritingExam } from "@/components/tryout/writing-exam";
import type { PackWriting } from "@/lib/content/pack-schema";
import { getTr } from "@/lib/i18n/get-tr";
import { getPackageWithAttempt } from "@/lib/tryout/get-package";
import { renderTaskVisual } from "@/lib/tryout/task-visual";

export const metadata = { title: "Writing – Paket Tryout" };

export default async function PackWritingPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const { tr } = await getTr();
  const { pack, state } = await getPackageWithAttempt(code, "WRITING");
  const w = pack.writing as unknown as PackWriting;
  const done = state !== null && state.status !== "IN_PROGRESS";
  return (
    <div className="page-container space-y-6 p-4 sm:p-6 lg:p-8">
      <PackBreadcrumb label={tr("Navigasi halaman", "Breadcrumb")} pack={pack} current="Writing" />
      <h1 className="text-2xl font-semibold tracking-tight">Academic Writing</h1>
      <WritingExam
        packageCode={pack.code}
        tasks={{
          task1: {
            title: w.task1.title,
            prompt: w.task1.prompt,
            visualHtml: renderTaskVisual(w.task1.visual),
          },
          task2: { title: w.task2.title, prompt: w.task2.prompt, visualHtml: null },
        }}
        initialState={state}
        initialModels={
          // Contoh jawaban baru dikirim ke browser setelah tes selesai.
          done
            ? {
                task1: { sampleAnswer: w.task1.sampleAnswer, sampleNotes: w.task1.sampleNotes },
                task2: { sampleAnswer: w.task2.sampleAnswer, sampleNotes: w.task2.sampleNotes },
              }
            : null
        }
      />
    </div>
  );
}
