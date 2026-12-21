// QA paket tryout, halaman skor, dan mode latihan (build produksi, viewport HP).
// Jalankan: npm run build && npx vite preview --port 5310  lalu  node tests-e2e/qa-paket.cjs
const path = require("node:path");
const root = path.join(__dirname, "..", "..", "node_modules");
const { chromium } = require(path.join(root, "playwright-core"));
const AxeBuilder = require(path.join(root, "@axe-core", "playwright")).default;
const BASE = process.env.QA_URL || "http://localhost:5310/";
const SHOTS = path.join(__dirname, "shots") + path.sep;
require("node:fs").mkdirSync(SHOTS, { recursive: true });
const results = [];
const errors = [];
const ok = (name, pass, info = "") => {
  results.push(!!pass);
  console.log((pass ? "PASS " : "FAIL ") + name + (info ? " — " + info : ""));
};

(async () => {
  const browser = await chromium.launch({
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
  });
  const ctx = await browser.newContext({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, permissions: ["microphone"] });
  await ctx.addInitScript(() => {
    if (!localStorage.getItem("ogto:v1")) localStorage.setItem("ogto:v1", JSON.stringify({ v: 1, onboarded: true }));
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  const btn = (name) => page.getByRole("button", { name }).first();
  const shot = (n) => page.screenshot({ path: SHOTS + n + ".png" });
  // Aplikasi menulis ke localStorage 300 ms setelah perubahan terakhir.
  const state = async () => {
    await page.waitForTimeout(450);
    return page.evaluate(() => JSON.parse(localStorage.getItem("ogto:v1")));
  };
  const go = async (r) => {
    await page.goto(BASE + "#" + r);
    await page.waitForTimeout(400);
  };
  const axe = async (name) => {
    await page.waitForTimeout(500); // animasi masuk selesai dulu
    const v = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze()).violations.filter((x) => x.impact === "critical" || x.impact === "serious");
    ok(`Aksesibilitas: ${name}`, v.length === 0, v.map((x) => `${x.id} ${x.nodes.length}× ${x.nodes[0].target} ${x.nodes[0].any[0]?.message ?? ""}`).join(" | ").slice(0, 600));
  };

  // Katalog + ringkasan paket
  await go("/tryout");
  ok("Katalog menampilkan 30 paket", (await page.getByText(/^Sasaran band/).count()) === 30);
  await axe("katalog tryout");
  await shot("30-katalog-paket");
  await page.getByText(/^Sasaran band/).first().click();
  await page.getByText("Perkiraan band keseluruhan").waitFor();
  await axe("ringkasan paket");
  await shot("31-paket");
  await go("/reading");
  ok("Reading Lab tidak memuat bacaan paket", (await page.locator("main .card button").count()) === 8);

  // Reading mode ujian: kelompok soal, pilih, muat ulang, kirim
  await go("/tryout/P01-READING");
  await btn("Mulai ujian").click();
  await btn(/^Soal 1/).click();
  ok("Soal dikelompokkan seperti kertas ujian", (await page.getByRole("heading", { name: /^Questions 1–/ }).count()) === 1);
  await axe("soal ujian Reading");
  await shot("32-ujian-reading");
  const sel = page.locator("main select").first();
  const input = page.locator("main input").first();
  if (await sel.count()) await sel.selectOption({ index: 1 });
  else if (await input.count()) await input.fill("test");
  else await page.locator("main .card button:has(> span.grid), main .card .grid-cols-3 button").first().click();
  await page.reload();
  await page.waitForTimeout(500);
  ok("Jawaban ujian bertahan setelah aplikasi dibuka ulang", Object.keys((await state()).tryoutRun.answers).length === 1);
  await btn("Kirim").click();
  await page.locator(".fixed.inset-0 button", { hasText: /^Kirim$/ }).click();
  await page.getByText("Hasil tryout").waitFor();
  let s = await state();
  ok("Hasil ujian Reading tersimpan 40 soal", s.tryouts.length === 1 && s.tryouts[0].total === 40 && s.tryouts[0].mode === "EXAM" && s.answers.length === 40);
  ok("Bukti dan teks bacaan tersedia di hasil", (await btn(/Lihat bukti/).count()) > 0 && (await page.locator("summary", { hasText: "Teks bacaan" }).count()) === 3);
  await shot("33-hasil-reading");

  // Listening mode latihan: tanpa timer, putar ulang, periksa per soal
  await go("/tryout/P02-LISTENING");
  await btn("Mulai latihan").click();
  await btn("Putar").click();
  await page.waitForTimeout(1500);
  ok("Audio paket berputar", (await page.evaluate(() => document.querySelector("audio").currentTime)) > 0.5);
  ok("Mode latihan tanpa timer, audio bisa dijeda", (await page.getByRole("timer").count()) === 0 && (await btn("Jeda").count()) > 0);
  const card = page.locator("main .card.relative").first();
  const text = card.locator("input");
  if (await text.count()) await text.fill("salah sekali");
  else if (await card.locator("select").count()) await card.locator("select").selectOption({ index: 1 });
  else await card.locator("button:has(> span.grid)").first().click();
  await card.getByRole("button", { name: "Periksa" }).click();
  ok("Pembahasan langsung muncul di mode latihan", (await card.getByText(/Benar!|Belum tepat/).count()) === 1);
  await axe("mode latihan Listening");
  await btn("Kirim").click();
  await page.locator(".fixed.inset-0 button", { hasText: /^Kirim$/ }).click();
  await page.getByText("Hasil tryout").waitFor();
  s = await state();
  ok("Soal yang sudah diperiksa tidak dicatat dua kali", s.answers.length === 80, `jawaban=${s.answers.length}`);
  ok("Mode latihan tidak menghasilkan band", s.tryouts[1].band === null && s.tryouts[1].mode === "PRACTICE");

  // Writing
  await go("/tryout/PAKET-01/writing");
  await btn("Mulai ujian").click();
  await page.getByLabel("Jawaban Task 1").fill("The chart shows several clear changes over time.");
  await axe("ujian Writing");
  await shot("34-writing");
  await page.reload();
  await page.waitForTimeout(500);
  ok("Draf Writing bertahan", (await page.getByLabel("Jawaban Task 1").inputValue()).includes("several clear"));
  ok("Contoh jawaban tersembunyi saat ujian", (await page.getByText("Contoh jawaban").count()) === 0);
  await btn("Selesai").click();
  await btn("Ya, kirim").click();
  await page.getByText("Contoh jawaban").first().waitFor();
  const selects = page.locator("main select");
  for (let i = 0; i < 8; i++) await selects.nth(i).selectOption(i < 4 ? "5" : "7");
  await page.waitForTimeout(400);
  ok("Penilaian diri Writing: Task 2 berbobot dua kali", (await state()).packs[0].band === 6.5);
  await axe("penilaian Writing");
  await shot("35-writing-nilai");

  // Speaking
  await go("/tryout/PAKET-01/speaking");
  await btn("Mulai ujian").click();
  for (const part of [1, 2, 3]) {
    if (part === 2) {
      await btn("Mulai persiapan 1 menit").click();
      await btn("Saya siap bicara").click();
    } else await btn("Mulai menjawab").click();
    await btn("Selesai bagian ini").waitFor();
    await page.waitForTimeout(1300);
    if (part === 2) await shot("36-speaking");
    await btn("Selesai bagian ini").click();
    await page.getByText(/Rekaman tersimpan/).waitFor();
    if (part < 3) await btn(`Lanjut ke Part ${part + 1}`).click();
  }
  await btn("Selesai & nilai jawaban").click();
  await page.locator("main audio").first().waitFor();
  ok("Tiga rekaman bisa diputar ulang", (await page.locator("main audio").count()) === 3);
  for (const x of await page.locator("main select").all()) await x.selectOption("6");
  await page.waitForTimeout(400);
  s = await state();
  ok("Penilaian diri Speaking", s.packs[1].band === 6 && Object.keys(s.packs[1].recs).length === 3);
  await go("/tryout/PAKET-01");
  ok("Ringkasan paket menampilkan band per skill", (await page.getByText("6.5", { exact: true }).count()) > 0 && (await page.getByText("6.0", { exact: true }).count()) > 0);

  // Skor + kalkulator
  await go("/skor");
  await axe("halaman skor");
  await shot("37-skor");
  await btn("Kalkulator").click();
  await page.getByLabel("Listening").selectOption("6.5");
  await page.getByLabel("Reading").selectOption("6.5");
  await page.getByLabel("Writing").selectOption("5");
  await page.getByLabel("Speaking").selectOption("7");
  ok("Kalkulator: 6,25 dibulatkan ke 6,5", (await page.getByRole("status").innerText()).includes("6.5"));
  await btn("Writing").click();
  await btn("Band 8").click();
  await shot("38-skor-writing");
  await axe("contoh band Writing");

  // Mode latihan harian + tema gelap
  await go("/latihan-harian?fokus=waktu");
  ok("Lawan waktu menampilkan timer dan 10 soal", (await page.getByText(/^[78]:\d\d$/).count()) === 1 && (await page.getByText("1/10").count()) === 1);
  await go("/latihan-harian?fokus=cepat");
  ok("Kuis cepat 5 soal", (await page.getByText("1/5").count()) === 1);
  await go("/profil");
  await btn("Gelap").click();
  for (const [r, n] of [["/", "beranda"], ["/tryout", "katalog"], ["/tryout/PAKET-01", "paket"], ["/skor", "skor"], ["/latihan", "latihan"], ["/progres", "progres"]]) {
    await go(r);
    await axe(`${n} (gelap)`);
    await shot(`39-gelap-${n}`);
  }
  await page.setViewportSize({ width: 360, height: 640 });
  let over = "";
  for (const r of ["/", "/latihan", "/tryout", "/tryout/PAKET-01", "/tryout/PAKET-01/writing", "/tryout/P05-READING", "/skor", "/progres"]) {
    await go(r);
    if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) over += r + " ";
  }
  ok("Layar 360px tanpa gulir horizontal", !over, over);
  ok("Tanpa error JavaScript", errors.length === 0, errors.slice(0, 5).join(" | "));
  await browser.close();
  const fail = results.filter((x) => !x).length;
  console.log(`\n${results.length - fail}/${results.length} lulus`);
  process.exit(fail ? 1 : 0);
})().catch((e) => {
  console.error("FATAL", e.message, errors.slice(0, 5));
  process.exit(2);
});
