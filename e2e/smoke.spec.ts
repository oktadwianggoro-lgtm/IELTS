import { expect, test } from "@playwright/test";
import { registerAndLandOnDashboard } from "./helpers";

test("landing page shows the brand, CTA, and the required IELTS disclaimer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Success IELTS").first()).toBeVisible();
  await expect(page.getByText(/bukan penyelenggara atau mitra resmi IELTS/i)).toBeVisible();
});

test("primary CTA leads to sign-up, then the dashboard shows honest empty states", async ({
  page,
}) => {
  await page.goto("/");
  // Header has the Masuk/Daftar links too, so scope to the hero CTA by name.
  await page.getByRole("link", { name: /mulai belajar gratis/i }).click();
  await expect(page).toHaveURL(/\/register$/);

  await registerAndLandOnDashboard(page, "landing-cta");
  await expect(page.getByText(/belum ada rencana belajar/i)).toBeVisible();
  await expect(page.getByText(/belum ada progress/i)).toBeVisible();
});

test("unauthenticated visits to a protected page still land on login with a callback", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/);
});

test("learning path and grammar & vocabulary hubs show real, progress-aware content", async ({
  page,
}) => {
  await registerAndLandOnDashboard(page, "hubs");
  // Both used to be <ComingSoon> stubs; they are now built on the published
  // course paths and the user's LessonProgress.
  await page.goto("/jalur-belajar");
  await expect(page.getByRole("heading", { level: 1, name: "Jalur Belajar" })).toBeVisible();
  await expect(page.getByText(/tujuh langkah/i)).toBeVisible();
  await expect(page.getByText(/segera tersedia/i)).toHaveCount(0);

  await page.goto("/grammar-vocabulary");
  await expect(page.getByRole("heading", { level: 1, name: "Grammar & Vocabulary" })).toBeVisible();
  await expect(page.getByRole("link", { name: /latihan grammar/i })).toBeVisible();
  await page.getByRole("link", { name: /latihan grammar/i }).click();
  await expect(page).toHaveURL(/\/latihan-harian\?fokus=grammar/);
});

test("landing page (statically cached since Fase 17/D-045) still honors a previously chosen locale cookie", async ({
  page,
}) => {
  // app/page.tsx is `force-static`, which makes getServerLocale()'s
  // cookies() read return empty during prerendering — the server-rendered
  // HTML is always Indonesian. LocaleProvider's mount-time cookie resync
  // must correct this client-side, or a returning English-locale visitor
  // would see Indonesian on every fresh load of "/".
  await page.goto("/");
  await page.evaluate(() => {
    document.cookie = "locale=en; path=/; max-age=31536000; samesite=lax";
  });
  await page.reload();
  await expect(page.getByText("An IELTS learning platform from basics to mastery")).toBeVisible();
});

test("language toggle switches dashboard copy to English", async ({ page }) => {
  // The dashboard greets a named user with "Halo, {name}!" instead of the
  // dictionary's generic welcome title, so assert on body copy that stays
  // dictionary-driven regardless of personalization.
  await registerAndLandOnDashboard(page, "lang-toggle");
  await expect(page.getByText(/rencana hari ini/i)).toBeVisible();
  await page.getByRole("group", { name: "Bahasa" }).getByRole("button", { name: "EN" }).click();
  await expect(page.getByText(/today's plan/i)).toBeVisible();
});

test.describe("responsive navigation", () => {
  test("shows the sidebar on desktop viewports", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await registerAndLandOnDashboard(page, "nav-desktop");
    await expect(page.getByRole("navigation", { name: "Navigasi utama" }).first()).toBeVisible();
  });

  test("shows the bottom nav on mobile viewports", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await registerAndLandOnDashboard(page, "nav-mobile");
    await expect(page.getByRole("link", { name: /^Beranda$/ })).toBeVisible();
  });
});
