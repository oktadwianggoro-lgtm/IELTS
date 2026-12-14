// QA end-to-end semua menu (build produksi) di viewport HP, memakai Playwright dari repo induk.
// Jalankan: npm run build && npx vite preview --port 5310  lalu  node tests-e2e/qa-menu.cjs
// Tangkapan layar tersimpan di tests-e2e/shots/ (diabaikan Git).
// QA end-to-end aplikasi Android (versi web build) di viewport HP.
const { chromium } = require(require("node:path").join(__dirname, "..", "..", "node_modules", "playwright-core"));
const BASE = process.env.QA_URL || "http://localhost:5310/";
const SHOTS = __dirname + "/shots/";
require("node:fs").mkdirSync(SHOTS, { recursive: true });
const results = [];
const errors = [];
function ok(name, cond, info = "") { results.push({ name, pass: !!cond, info }); console.log((cond ? "PASS " : "FAIL ") + name + (info ? " — " + info : "")); }

(async () => {
  const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: { width: 393, height: 851 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, permissions: ["microphone", "clipboard-read", "clipboard-write"] });
  let page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
  page.on("requestfailed", (r) => !(r.url().endsWith(".mp3") && r.failure()?.errorText === "net::ERR_ABORTED") && errors.push("requestfailed: " + r.url() + " " + (r.failure()?.errorText ?? "")));
  const shot = (n) => page.screenshot({ path: SHOTS + n + ".png" });
  const click = (sel, opt) => page.locator(sel).first().click(opt);
  const btn = (name) => page.getByRole("button", { name }).first();
  const path = () => new URL(page.url()).hash || "#/";

  // Jawab soal yang sedang tampil (pilihan pertama / ketik "test" / chip urut).
  async function answerCurrent(scope = page) {
    const choice = scope.locator("button:has(> span.grid)").first();
    const tf = scope.getByRole("button", { name: /^(TRUE|YES)$/ }).first();
    const input = scope.locator("input[type=text], input:not([type])").first();
    if (await tf.count() && await tf.isVisible()) return tf.click();
    if (await input.count() && await input.isVisible()) return input.fill("test");
    if (await choice.count() && await choice.isVisible()) return choice.click();
    // chip ordering: ketuk semua chip
    const chips = scope.locator("div.border-dashed + div.flex-wrap > button");
    const n = await chips.count();
    for (let i = 0; i < n; i++) await chips.nth(i).click({ timeout: 2000 }).catch(() => {});
  }
  async function runQuiz(maxQ = 40) {
    for (let i = 0; i < maxQ; i++) {
      await answerCurrent();
      const primary = page.locator("div.fixed.bottom-0 button").last();
      if (await primary.isDisabled()) { await shot("debug-stuck"); console.log("STUCK HTML:", (await page.locator("main, .card").first().innerHTML()).slice(0, 3000)); throw new Error("stuck"); }
      await primary.click();
      await page.waitForTimeout(60);
      const label = (await page.locator("div.fixed.bottom-0 button").last().textContent().catch(() => "")) || "";
      if (/Lanjut|Lihat hasil/.test(label) && !(await page.locator("div.fixed.bottom-0 button").last().isDisabled())) {
        await page.locator("div.fixed.bottom-0 button").last().click();
        await page.waitForTimeout(60);
      }
      if (!(await page.locator("div.fixed.bottom-0").count())) return true;
    }
    return false;
  }

  // 1. Onboarding
  await page.goto(BASE);
  await page.waitForURL(/#\/mulai/);
  ok("Pengguna baru diarahkan ke onboarding", path() === "#/mulai");
  await shot("01-onboarding");
  await page.fill("#nm", "Okta");
  await btn("Lanjut").click();
  await btn("7.5").click();
  await shot("02-onboarding-target");
  await btn("Lanjut").click();
  await btn(/Serius/).click();
  await btn("Ikuti tes penempatan").click();
  await page.waitForURL(/#\/diagnostic/);
  ok("Onboarding → tes penempatan", true);

  // 2. Diagnostik
  await btn("Mulai tes").click();
  const doneDiag = await runQuiz(30);
  await page.waitForTimeout(200);
  ok("Tes penempatan selesai sampai hasil", doneDiag && (await page.getByText("Level Anda saat ini").count()) > 0);
  await shot("03-diagnostic-hasil");
  await btn("Ke Beranda").click();

  // 3. Beranda
  await page.waitForTimeout(300);
  ok("Beranda tampil dengan nama", (await page.getByText("Okta").count()) > 0);
  await shot("04-beranda");

  // 4. Belajar → jalur → lesson → bookmark → kuis
  await btn("Belajar").click();
  await page.waitForTimeout(300);
  await shot("05-belajar");
  await page.locator("main button").first().click();
  await page.waitForURL(/#\/jalur\//);
  await page.waitForTimeout(300);
  await shot("06-jalur");
  await page.locator("main .card button").first().click();
  await page.waitForURL(/#\/lesson\//);
  await page.waitForTimeout(400);
  await shot("07-lesson");
  await page.getByRole("button", { name: "Tandai lesson" }).click();
  ok("Bookmark lesson menampilkan toast", await page.getByRole("status").isVisible());
  await btn(/Mulai kuis/).click();
  const doneLesson = await runQuiz(20);
  await page.waitForTimeout(200);
  await shot("08-lesson-hasil");
  ok("Kuis lesson selesai sampai ringkasan", doneLesson);
  await page.goto(BASE + "#/belajar");
  await page.waitForTimeout(300);
  ok("Lesson ditandai muncul di tab Belajar", (await page.getByText(/Ditandai · 1/).count()) > 0);

  // 5. Latihan Harian
  await page.goto(BASE + "#/latihan-harian");
  await page.waitForTimeout(500);
  const doneDaily = await runQuiz(12);
  ok("Latihan Harian selesai", doneDaily);
  await shot("09-harian-hasil");

  // 6. Buku Kesalahan
  await page.goto(BASE + "#/buku-kesalahan");
  await page.waitForTimeout(300);
  await shot("10-kesalahan");
  const reviewBtn = btn(/Mulai review/);
  if (await reviewBtn.count()) {
    await reviewBtn.click();
    await page.waitForTimeout(300);
    await answerCurrent();
    await btn("Periksa").click();
    await page.waitForTimeout(150);
    await shot("11-review");
    const rate = page.getByRole("button", { name: /Bisa|Lanjut|Ulangi/ }).first();
    ok("Review Buku Kesalahan bisa dinilai", (await rate.count()) > 0);
  } else ok("Review Buku Kesalahan tersedia", false, "tidak ada kesalahan jatuh tempo");

  // 7. Listening + audio
  await page.goto(BASE + "#/listening");
  await page.waitForTimeout(300);
  await shot("12-listening-list");
  await page.locator("main .card button").first().click();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Putar" }).click();
  await page.waitForTimeout(2500);
  const t = await page.evaluate(() => document.querySelector("audio")?.currentTime ?? -1);
  ok("Audio Listening benar-benar berputar", t > 1, "currentTime=" + t.toFixed(2));
  await shot("13-listening-audio");
  await page.getByRole("button", { name: "Jeda" }).click();
  for (const q of await page.locator("main .card.p-4").all()) await answerCurrent(q);
  await btn(/Periksa jawaban/).click();
  await page.waitForTimeout(200);
  ok("Listening: periksa jawaban + transkrip", (await btn(/transkrip/).count()) > 0);
  await btn(/Tampilkan transkrip/).click();
  await shot("14-listening-hasil");

  // 8. Reading
  await page.goto(BASE + "#/reading");
  await page.waitForTimeout(300);
  await page.locator("main .card button").first().click();
  await page.waitForTimeout(500);
  await shot("15-reading-teks");
  await btn("Ke soal").click().catch(async () => btn(/^Soal/).click());
  await page.waitForTimeout(200);
  for (const q of await page.locator("main .card.p-4").all()) await answerCurrent(q);
  await btn(/Periksa jawaban/).click();
  await page.waitForTimeout(200);
  ok("Reading: periksa jawaban", (await btn("Kerjakan ulang").count()) > 0);
  await shot("16-reading-hasil");

  // 9. Writing
  await page.goto(BASE + "#/writing");
  await page.waitForTimeout(300);
  await page.locator("main .card button").first().click();
  await page.waitForTimeout(500);
  await page.fill("textarea", "Technology has changed the way people learn. ".repeat(30));
  await page.waitForTimeout(1200);
  await btn(/Selesai & bandingkan/).click();
  await page.waitForTimeout(300);
  await shot("17-writing-review");
  await btn("Simpan hasil").click();
  await page.waitForTimeout(200);
  await page.goto(BASE + "#/writing");
  await page.waitForTimeout(300);
  ok("Writing tersimpan di riwayat", (await page.getByText(/Riwayat/).count()) > 0);

  // 10. Speaking (mikrofon palsu)
  await page.goto(BASE + "#/speaking");
  await page.waitForTimeout(300);
  await page.locator("main .card button").first().click();
  await page.waitForTimeout(400);
  await btn(/Mulai/).click();
  const skip = btn("Lewati persiapan");
  if (await skip.count()) await skip.click();
  await page.waitForTimeout(2500);
  ok("Speaking merekam (mikrofon diizinkan)", (await page.getByText("● Merekam").count()) > 0);
  await shot("18-speaking-rekam");
  await btn(/Selesai bicara/).click();
  await page.waitForTimeout(600);
  await btn(/Simpan latihan/).click();
  await page.waitForTimeout(500);
  ok("Speaking tersimpan", (await btn(/Tersimpan/).count()) > 0);
  await shot("19-speaking-review");

  // 11. Tryout (mini listening 10 soal) + ketahanan reload
  await page.goto(BASE + "#/tryout");
  await page.waitForTimeout(300);
  await shot("20-tryout-list");
  await page.getByRole("button", { name: /Mini|10 soal/ }).first().click();
  await page.waitForTimeout(400);
  await btn("Mulai tryout").click();
  await page.waitForTimeout(400);
  const qcards = await page.locator("main .card.relative").all();
  await answerCurrent(qcards[0]);
  await answerCurrent(qcards[1]);
  await page.getByRole("button", { name: "Tandai soal" }).nth(2).click();
  const clock1 = await page.locator("header .tabular-nums").first().textContent();
  await shot("21-tryout-run");
  await page.reload();
  await page.waitForTimeout(1500);
  const counter = await page.locator("header button:has-text('/')").first().textContent();
  ok("Tryout: jawaban tetap tersimpan setelah aplikasi dibuka ulang", /2\/\d+/.test(counter || ""), "penghitung=" + counter + " jam=" + clock1);
  await page.locator("header button:has-text('/')").first().click();
  await page.waitForTimeout(200);
  await shot("22-tryout-navigasi");
  ok("Tryout: navigator menandai soal bertanda", (await page.locator(".ring-gold").count()) > 0);
  await page.mouse.click(200, 150); // latar gelap di atas lembar navigasi
  // waktu habis: majukan tenggat ke masa lalu lewat localStorage, lalu muat ulang
  // Tutup aplikasi, lalu buka lagi setelah "waktu habis" (tenggat dimundurkan sebelum app dimuat).
  const url = page.url();
  await page.close();
  page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
  await page.addInitScript(() => {
    if (sessionStorage.getItem("expired")) return;
    sessionStorage.setItem("expired", "1");
    const s = JSON.parse(localStorage.getItem("ogto:v1"));
    if (s && s.tryoutRun) { s.tryoutRun.deadline = Date.now() - 1000; localStorage.setItem("ogto:v1", JSON.stringify(s)); }
  });
  await page.goto(url);
  await page.waitForTimeout(2000);
  ok("Tryout: terkirim otomatis saat waktu habis (setelah dibuka ulang)", (await page.getByText("Hasil tryout").count()) > 0);
  await shot("23-tryout-hasil");

  // 12. Progres
  await page.goto(BASE + "#/progres");
  await page.waitForTimeout(400);
  ok("Progres: grafik aktivitas tampil", (await page.locator("svg[role=img]").count()) > 0);
  await shot("24-progres");

  // 13. Profil: tema gelap, cadangan, pulihkan
  await page.goto(BASE + "#/profil");
  await page.waitForTimeout(300);
  await btn("Gelap").click();
  ok("Tema gelap aktif", await page.evaluate(() => document.documentElement.classList.contains("dark")));
  await shot("25-profil-gelap");
  await page.goto(BASE + "#/");
  await page.waitForTimeout(300);
  await shot("26-beranda-gelap");
  await page.goto(BASE + "#/progres");
  await page.waitForTimeout(300);
  await shot("27-progres-gelap");
  await page.goto(BASE + "#/profil");
  await page.waitForTimeout(300);
  await btn("Salin cadangan").click();
  await page.waitForTimeout(300);
  const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => "");
  ok("Cadangan tersalin ke clipboard", clip.startsWith('{"v":1'), clip.length + " karakter");
  await btn("Pulihkan").click();
  await page.fill("textarea", "bukan json");
  await page.locator(".fixed.inset-0 button", { hasText: "Pulihkan" }).click();
  ok("Pulihkan menolak teks salah", (await page.getByText(/tidak bisa dibaca/).count()) > 0);
  await page.fill("textarea", clip);
  await page.locator(".fixed.inset-0 button", { hasText: "Pulihkan" }).click();
  await page.waitForTimeout(300);
  ok("Pulihkan cadangan berhasil", (await page.getByText("Progres berhasil dipulihkan.").count()) > 0);
  await btn("Terang").click();

  // 14. Reload pertahankan data
  await page.reload();
  await page.waitForTimeout(500);
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("ogto:v1")));
  ok("Data tersimpan di localStorage", st.totals.answered > 20 && st.writing.length === 1 && st.speaking.length === 1 && st.tryouts.length === 1, `jawaban=${st.totals.answered}`);

  // Lembar dialog tidak tertutup navigasi bawah (cek ulang di Profil > Hapus)
  await page.goto(BASE + "#/profil");
  await page.waitForTimeout(300);
  await btn("Hapus semua progres").click();
  ok("Dialog hapus: tombol Hapus nonaktif sebelum mengetik HAPUS", await page.locator(".fixed.inset-0 button", { hasText: /^Hapus$/ }).isDisabled());
  await page.locator(".fixed.inset-0 button", { hasText: "Batal" }).click();
  // Layar kecil (360x640) & lebar (tablet 800): tanpa scroll horizontal
  for (const vp of [{ width: 360, height: 640 }, { width: 800, height: 1280 }]) {
    await page.setViewportSize(vp);
    for (const r of ["#/", "#/belajar", "#/latihan", "#/progres", "#/tryout", "#/listening"]) {
      await page.goto(BASE + r);
      await page.waitForTimeout(250);
      const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (over) ok("Tanpa overflow horizontal " + vp.width + " " + r, false);
    }
    await shot("28-beranda-" + vp.width);
  }
  ok("Tata letak 360px & 800px tanpa overflow horizontal", true);
  ok("Tanpa error JavaScript / request gagal", errors.length === 0, errors.slice(0, 8).join(" | "));
  await browser.close();
  const fail = results.filter((r) => !r.pass);
  console.log(`\n${results.length - fail.length}/${results.length} lulus`);
  process.exit(fail.length ? 1 : 0);
})().catch((e) => { console.error("FATAL", e); console.log("errors:", errors.slice(0, 10)); process.exit(2); });
