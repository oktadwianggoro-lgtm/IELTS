import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { registerAndLandOnDashboard } from "./helpers";

/**
 * Automated WCAG scan via axe-core — catches a real, well-defined subset of
 * accessibility issues (contrast, missing labels/alt text, invalid ARIA,
 * landmark structure), not a full manual audit. Scoped to "critical" and
 * "serious" impact violations on a handful of representative pages (public
 * shell + one authenticated page), not every page in the app — see D-042
 * for why a full page-by-page WCAG AA audit is out of scope for this phase.
 */
test.describe("Accessibility (axe-core)", () => {
  async function scan(page: import("@playwright/test").Page) {
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    return serious;
  }

  test("landing page (/) has no critical/serious violations", async ({ page }) => {
    await page.goto("/");
    const violations = await scan(page);
    expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
  });

  test("Info IELTS page has no critical/serious violations", async ({ page }) => {
    await page.goto("/info-ielts");
    expect(await scan(page)).toEqual([]);
  });

  for (const theme of ["light", "dark"] as const)
    test(`band score page has no critical/serious violations (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto("/skor-ielts");
      expect(await scan(page)).toEqual([]);
    });

  test("mock test catalogue and pack page have no critical/serious violations", async ({
    page,
  }) => {
    await registerAndLandOnDashboard(page, "a11y-pack");
    await page.goto("/tryout");
    expect(await scan(page)).toEqual([]);
    await page.goto("/tryout/paket/PAKET-01");
    expect(await scan(page)).toEqual([]);
  });

  test("exam screens have no critical/serious violations", async ({ page }) => {
    await registerAndLandOnDashboard(page, "a11y-exam");
    await page.goto("/tryout/P01-READING");
    await page.getByRole("button", { name: "Mulai Tryout" }).click();
    await expect(page.getByText("0 / 40 terjawab")).toBeVisible();
    expect(await scan(page)).toEqual([]);
    await page.goto("/tryout/paket/PAKET-01/writing");
    await page.getByRole("button", { name: "Mulai Writing" }).click();
    await expect(page.getByLabel("Jawaban Task 1")).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });

  test("Privacy page has no critical/serious violations", async ({ page }) => {
    await page.goto("/privasi");
    expect(await scan(page)).toEqual([]);
  });

  test("login page has no critical/serious violations", async ({ page }) => {
    await page.goto("/login");
    expect(await scan(page)).toEqual([]);
  });

  test("dashboard (authenticated) has no critical/serious violations", async ({ page }) => {
    await registerAndLandOnDashboard(page, "a11y-dashboard");
    expect(await scan(page)).toEqual([]);
  });

  test("lesson page (redesigned in Fase 18) has no critical/serious violations", async ({
    page,
  }) => {
    // STRAT-001 exercises every new piece at once: gradient hero, orange
    // auto-links in a lettered list, tables, callouts and the references list.
    await registerAndLandOnDashboard(page, "a11y-lesson");
    await page.goto("/materi/PATH-TEST-STRATEGY/TEST-STRATEGY/STRAT-001");
    await expect(page.getByRole("link", { name: "www.ielts.org" }).first()).toBeVisible();
    const violations = await scan(page);
    expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
  });

  test("module timeline page has no critical/serious violations", async ({ page }) => {
    await registerAndLandOnDashboard(page, "a11y-module");
    await page.goto("/materi/PATH-B2/B2-READING");
    const violations = await scan(page);
    expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
  });
});
