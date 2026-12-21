import "dotenv/config";
import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { registerAndLandOnDashboard } from "./helpers";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
test.afterAll(async () => prisma.$disconnect());

test.describe("Paket tryout 4 skill", () => {
  test("katalog menampilkan 30 paket dan Lab tidak memuat bacaan paket", async ({ page }) => {
    await registerAndLandOnDashboard(page, "paket-katalog");
    await page.goto("/tryout");
    await expect(page.locator('main li a[href^="/tryout/paket/"]')).toHaveCount(30);
    await page.goto("/reading-lab");
    await expect(page.locator('a[href^="/reading-lab/P0"]')).toHaveCount(0);
    // Halaman dialirkan (loading.tsx), jadi yang diperiksa isinya, bukan status HTTP.
    await page.goto("/reading-lab/P01-R1");
    await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan" })).toBeVisible();
  });

  test("reading: jawaban terakhir tidak hilang, submit ganda tidak menggandakan, pembahasan muncul", async ({
    page,
  }) => {
    const email = await registerAndLandOnDashboard(page, "paket-reading");
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    await page.goto("/tryout/P01-READING");
    // Kunci tidak boleh ikut terkirim ke halaman ujian.
    const q1 = await prisma.question.findUniqueOrThrow({ where: { code: "P01-R1-Q1" } });
    await page.getByRole("button", { name: "Mulai Tryout" }).click();
    await expect(page.getByText("0 / 40 terjawab")).toBeVisible();
    expect(await page.content()).not.toContain(q1.explanation);

    await page.getByRole("button", { name: "Passage 3" }).click();
    const input = page
      .locator("main section:not([hidden]) input:not([type=radio]), main section:not([hidden]) select")
      .first();
    if ((await input.evaluate((e) => e.tagName)) === "SELECT") await input.selectOption({ index: 1 });
    else await input.fill("jawaban terakhir");
    // Langsung submit, sebelum jeda simpan otomatis 800 ms.
    await page.locator("main section:not([hidden])").getByRole("button", { name: "Selesai & Submit" }).click();
    await expect(page.getByText(/39 soal belum dijawab/)).toBeVisible();
    await page.getByRole("button", { name: "Ya, kirim" }).dblclick();
    await expect(page.getByText("Hasil", { exact: true })).toBeVisible({ timeout: 20_000 });

    const attempt = await prisma.attempt.findFirstOrThrow({
      where: { userId: user.id },
      include: { answers: true },
    });
    expect(attempt.answers).toHaveLength(1);
    expect(await prisma.questionAttempt.count({ where: { userId: user.id } })).toBe(40);

    await page.getByRole("button", { name: "Lihat pembahasan semua soal" }).click();
    await expect(page.getByText(q1.explanation)).toBeVisible({ timeout: 10_000 });
  });

  for (const width of [390, 768, 1440]) {
    test(`halaman ujian tidak melebar ke samping pada lebar ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await registerAndLandOnDashboard(page, `paket-lebar-${width}`);
      for (const code of ["P01-READING", "P01-LISTENING"]) {
        await page.goto(`/tryout/${code}`);
        await page.getByRole("button", { name: "Mulai Tryout" }).click();
        await expect(page.getByText("0 / 40 terjawab")).toBeVisible();
        const extra = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(extra).toBeLessThanOrEqual(0);
      }
    });
  }

  test("mode latihan: periksa per soal, tanpa timer dan tanpa band", async ({ page }) => {
    await registerAndLandOnDashboard(page, "paket-latihan");
    await page.goto("/tryout/P02-LISTENING");
    await page.getByRole("button", { name: "Mulai Latihan" }).click();
    await expect(page.getByText("0 / 40 terjawab")).toBeVisible();
    await expect(page.getByRole("timer")).toHaveCount(0);
    const audio = page.locator("main audio").first();
    await expect(audio).toHaveAttribute("controls", "");
    const src = await audio.getAttribute("src");
    expect((await page.request.head(src!)).status()).toBe(200);
    const first = page.locator("main section:not([hidden])").first();
    const text = first.locator("input:not([type=radio])").first();
    if (await text.count()) await text.fill("salah sekali");
    else await first.getByRole("radio").first().click();
    await first.getByRole("button", { name: "Periksa" }).and(page.locator(":enabled")).first().click();
    await expect(first.getByText(/Kunci:/)).toBeVisible();
  });

  test("writing: draf selamat dari reload, contoh muncul setelah submit, penilaian diri jadi band", async ({
    page,
  }) => {
    await registerAndLandOnDashboard(page, "paket-writing");
    await page.goto("/tryout/paket/PAKET-01/writing");
    await page.getByRole("button", { name: "Mulai Writing" }).click();
    await page.getByLabel("Jawaban Task 1").fill("The chart shows several clear changes over time.");
    // Tanpa menunggu simpan otomatis ke server.
    await page.reload();
    await expect(page.getByLabel("Jawaban Task 1")).toHaveValue(/several clear changes/);
    await expect(page.getByText("Contoh jawaban")).toHaveCount(0);
    await page.getByRole("button", { name: "Selesai & Submit" }).click();
    await page.getByRole("button", { name: "Ya, kirim" }).click();
    await expect(page.getByText("Contoh jawaban").first()).toBeVisible({ timeout: 10_000 });
    const selects = page.locator("main select");
    await expect(selects).toHaveCount(8);
    for (let i = 0; i < 8; i++) await selects.nth(i).selectOption(i < 4 ? "5" : "7");
    // (5 + 2×7) / 3 = 6,33 → 6,5
    await expect(page.getByText("Band 6.5")).toBeVisible();
    await expect(page.getByText("Penilaian tersimpan")).toBeVisible({ timeout: 10_000 });
    await page.goto("/tryout/paket/PAKET-01");
    await expect(page.getByText("6.5", { exact: true })).toBeVisible();
  });

  test("speaking: tiga bagian terekam, diputar ulang, dan dinilai sendiri", async ({ page }) => {
    test.setTimeout(90_000);
    await registerAndLandOnDashboard(page, "paket-speaking");
    await page.goto("/tryout/paket/PAKET-01/speaking");
    await page.getByRole("button", { name: "Mulai Speaking" }).click();
    for (const part of [1, 2, 3]) {
      if (part === 2) {
        await page.getByRole("button", { name: "Mulai persiapan 1 menit" }).click();
        await page.getByRole("button", { name: "Saya siap bicara" }).click();
      } else await page.getByRole("button", { name: "Mulai menjawab" }).click();
      await page.waitForTimeout(1500);
      await page.getByRole("button", { name: "Selesai bagian ini" }).click();
      await expect(page.getByText(/Rekaman tersimpan/)).toBeVisible({ timeout: 20_000 });
      if (part < 3) await page.getByRole("button", { name: `Lanjut ke Part ${part + 1}` }).click();
    }
    await page.getByRole("button", { name: "Selesai & nilai jawaban" }).click();
    await expect(page.getByText("Contoh jawaban").first()).toBeVisible({ timeout: 10_000 });
    const src = await page.locator("main audio").first().getAttribute("src");
    expect((await page.request.get(src!)).status()).toBe(200);
    for (const s of await page.locator("main select").all()) await s.selectOption("6");
    await expect(page.getByText(/Band 6\.0/)).toBeVisible();
  });

  test("halaman skor: tabel, contoh band, dan kalkulator", async ({ page }) => {
    await page.goto("/skor-ielts");
    await expect(page.getByRole("table")).toHaveCount(5);
    await page.getByRole("button", { name: "Band 9" }).first().click();
    await expect(page.getByText(/quadrupled their share/)).toBeVisible();
    await page.getByRole("button", { name: "Hitung Overall Band" }).click();
    await expect(page.getByTestId("band-calculator-result")).toHaveText("6");
  });
});
