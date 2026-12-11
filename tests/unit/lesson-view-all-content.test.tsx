import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LessonView } from "@/components/content/lesson-view";
import { loadContent } from "@/lib/content/loader";

const result = loadContent(join(process.cwd(), "content"));

describe("LessonView renders every lesson in content/", () => {
  it("loads valid content", () => {
    expect(result.ok).toBe(true);
  });

  const lessons = result.ok ? result.lessons : [];
  it.each(lessons.map((l) => [l.code, l] as const))("%s", (_code, l) => {
    const html = renderToStaticMarkup(
      <LessonView
        lesson={{
          title: l.title,
          level: l.level,
          skill: l.skill,
          targetBandRange: l.targetBandRange ?? null,
          estimatedMinutes: l.estimatedMinutes,
          objectives: l.objectives,
          content: l.content,
        }}
      />,
    );
    expect(html).toContain("Penjelasan");
    expect(html.length).toBeGreaterThan(2000);
  });
});
