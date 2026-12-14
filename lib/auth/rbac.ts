import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import type { Role } from "@prisma/client";

/**
 * One `auth()` per server request. Each `auth()` runs the jwt callback, which
 * reads `sessionInvalidatedAt` from the DB; a typical page calls it from the
 * group layout AND the page (often also a nested helper), so without this a
 * single navigation paid for the same query 2–4 times. React `cache()` scopes
 * the memo to the current request render, so it never leaks between users.
 * (Outside a React server render — route handlers, server actions — it simply
 * calls through.)
 */
export const getSession = cache(() => auth());

/**
 * Tanpa sesi -> /api/tamu (akun tamu otomatis; aplikasi tidak butuh login).
 * proxy.ts biasanya sudah menangani ini; ini hanya jaring pengaman.
 */
export async function requireUser() {
  const session = await getSession();
  if (!session?.user) {
    redirect("/api/tamu");
  }
  return session.user;
}

/**
 * Redirects to /login if not authenticated, or to /dashboard if authenticated
 * but not one of `roles`. Use at the top of a page/layout, not inside a
 * try/catch — redirect() throws by design.
 */
export async function requireRole(roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    redirect("/dashboard");
  }
  return user;
}
