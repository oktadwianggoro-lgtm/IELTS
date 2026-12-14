import "dotenv/config";
import { expect, type Page } from "@playwright/test";
import { PrismaClient, type Role } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

export function uniqueEmail(label: string) {
  return `e2e-${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

/**
 * Aplikasi tidak memakai daftar/login untuk siswa: membuka halaman aplikasi
 * mana pun otomatis membuat akun tamu (lewat /api/tamu). Mengembalikan email
 * tamu (alamat `@tamu.invalid`) dari sesi, untuk query DB di test.
 */
export async function startAsGuest(page: Page, path = "/dashboard"): Promise<string> {
  await page.goto(path);
  await expect(page).toHaveURL(new RegExp(`${path.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}$`));
  const res = await page.request.get("/api/auth/session");
  const session = (await res.json()) as { user?: { email?: string } } | null;
  const email = session?.user?.email;
  expect(email, "guest session should exist").toMatch(/@tamu\.invalid$/);
  return email!;
}

/**
 * Nama lama dipertahankan agar spec yang ada tetap ringkas: kini cukup
 * masuk sebagai tamu dan mendarat di /dashboard.
 */
export async function registerAndLandOnDashboard(page: Page, _label?: string): Promise<string> {
  void _label;
  return startAsGuest(page);
}

/**
 * Akun staf (atau akun berpassword lain) dibuat langsung di DB — tidak ada
 * lagi laman daftar publik.
 */
export async function createPasswordUser(
  email: string,
  password: string,
  role: Role = "STUDENT",
  name = "Staf Uji",
) {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    return await prisma.user.create({
      data: { email, name, role, passwordHash: await bcrypt.hash(password, 4) },
    });
  } finally {
    await prisma.$disconnect();
  }
}

export async function signInWithPassword(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
}

export async function skipOnboarding(page: Page) {
  await page.getByRole("link", { name: "Lewati, isi nanti" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

/**
 * Clicks "Keluar" and waits for the resulting navigation to land on "/"
 * before returning. Only staff (password) accounts have this button — a
 * guest has nothing to sign out of. Sign-out does a hard reload rather than
 * a soft client-router push (D-035), so a caller that immediately issues its
 * own page.goto right after the click can race that reload and get
 * net::ERR_ABORTED — always await this instead of clicking directly.
 */
export async function signOut(page: Page) {
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/$/);
}
