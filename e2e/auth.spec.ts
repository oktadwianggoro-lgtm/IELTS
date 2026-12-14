import "dotenv/config";
import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  uniqueEmail,
  startAsGuest,
  createPasswordUser,
  signInWithPassword,
  signOut,
} from "./helpers";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

test.afterAll(async () => {
  await prisma.$disconnect();
});

test.describe("tanpa login (akun tamu otomatis)", () => {
  test("visiting an app page creates a guest session and lands on that page", async ({ page }) => {
    const email = await startAsGuest(page, "/dashboard");
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.role).toBe("STUDENT");
    expect(user.passwordHash).toBeNull();

    // No email to verify, no sign-out button for a guest.
    await expect(page.getByText(/email anda belum diverifikasi/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Keluar" })).toHaveCount(0);
  });

  test("the original path and query survive the guest redirect", async ({ page }) => {
    await page.goto("/materi?x=1");
    await expect(page).toHaveURL(/\/materi\?x=1$/);
  });

  test("the guest keeps the same account across visits", async ({ page }) => {
    const first = await startAsGuest(page, "/dashboard");
    const second = await startAsGuest(page, "/progress");
    expect(second).toBe(first);
  });

  test("/register no longer exists as a form and sends people straight into the app", async ({
    page,
  }) => {
    await page.goto("/register");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("/api/tamu ignores off-site callback URLs", async ({ page }) => {
    await page.goto("/api/tamu?callbackUrl=//evil.example.com/x");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("visiting /admin without a session still requires a staff login", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("onboarding sebagai tamu", () => {
  test("a guest can complete onboarding", async ({ page }) => {
    await startAsGuest(page);
    await page.goto("/onboarding");
    await page.getByRole("button", { name: "Lanjut: Target" }).click();
    await page.getByRole("button", { name: "Lanjut: Kebiasaan belajar" }).click();
    await page.getByRole("button", { name: "Selesai" }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText(/onboarding selesai/i)).toBeVisible();
  });

  test("onboarding can be resumed from the profile page", async ({ page }) => {
    await startAsGuest(page);
    await expect(page.getByText(/lengkapi tujuan belajar anda/i)).toBeVisible();

    await page.goto("/profil");
    await expect(page.getByText(/anda belum melengkapi onboarding/i)).toBeVisible();
    await expect(page.getByText(/anda memakai aplikasi tanpa login/i)).toBeVisible();
  });
});

test.describe("login staf", () => {
  test("staff sign in, sign out, and sign back in", async ({ page }) => {
    const email = uniqueEmail("staff");
    await createPasswordUser(email, "Password123", "TEACHER");

    await signInWithPassword(page, email, "Password123");
    await expect(page).toHaveURL(/\/dashboard$/);
    await signOut(page);

    await signInWithPassword(page, email, "Password123");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("a guest can still open /login to sign in as staff", async ({ page }) => {
    await startAsGuest(page);
    await page.goto("/login");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("wrong password shows an error and does not sign in", async ({ page }) => {
    const email = uniqueEmail("wrongpw");
    await createPasswordUser(email, "Password123", "TEACHER");

    await signInWithPassword(page, email, "TotallyWrong1");
    await expect(page.getByText(/email atau password salah/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("email verification", () => {
  test("clicking the verification link clears the unverified banner", async ({ page }) => {
    const email = uniqueEmail("verify");
    await createPasswordUser(email, "Password123", "TEACHER");
    const token = `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
    await prisma.verificationToken.create({
      data: { identifier: email, token, expires: new Date(Date.now() + 60 * 60 * 1000) },
    });

    await signInWithPassword(page, email, "Password123");
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText(/email anda belum diverifikasi/i)).toBeVisible();

    await page.goto(`/verify-email?token=${token}`);
    await expect(page.getByText(/email terverifikasi/i)).toBeVisible();

    await page.goto("/dashboard");
    await expect(page.getByText(/email anda belum diverifikasi/i)).not.toBeVisible();
  });

  test("an invalid verification token shows an error, not a crash", async ({ page }) => {
    await page.goto("/verify-email?token=not-a-real-token");
    await expect(page.getByText(/tautan tidak valid/i)).toBeVisible();
  });
});

test.describe("forgot / reset password (staf)", () => {
  test("resetting the password via the emailed token allows signing in with the new password", async ({
    page,
  }) => {
    const email = uniqueEmail("reset");
    const oldPassword = "Password123";
    const newPassword = "NewPassword456";
    await createPasswordUser(email, oldPassword, "TEACHER");

    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Kirim tautan reset" }).click();
    await expect(page.getByText(/jika email terdaftar/i)).toBeVisible();

    const resetToken = await prisma.passwordResetToken.findFirstOrThrow({
      where: { user: { email } },
      orderBy: { createdAt: "desc" },
    });

    await page.goto(`/reset-password?token=${resetToken.token}`);
    await page.getByLabel("Password baru").fill(newPassword);
    await page.getByRole("button", { name: "Simpan password baru" }).click();
    await expect(page.getByText(/password berhasil diubah/i)).toBeVisible();

    await page.getByRole("link", { name: "Ke halaman masuk" }).click();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(oldPassword);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page.getByText(/email atau password salah/i)).toBeVisible();

    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(newPassword);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("an invalid reset token is rejected", async ({ page }) => {
    await page.goto("/reset-password?token=not-a-real-token");
    await page.getByLabel("Password baru").fill("SomePassword1");
    await page.getByRole("button", { name: "Simpan password baru" }).click();
    await expect(page.getByText(/tidak valid atau sudah kedaluwarsa/i)).toBeVisible();
  });
});

test.describe("role-based access control", () => {
  test("a guest cannot reach /admin and is redirected to the dashboard", async ({ page }) => {
    await startAsGuest(page);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("the seeded admin can reach /admin and sees real user counts", async ({ page }) => {
    const adminEmail = process.env.SEED_ADMIN_EMAIL;
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    test.skip(!adminEmail || !adminPassword, "SEED_ADMIN_EMAIL/PASSWORD not set");

    await signInWithPassword(page, adminEmail!, adminPassword!);
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByText("Panel Admin")).toBeVisible();
    await expect(page.getByText("Total pengguna")).toBeVisible();
  });
});
