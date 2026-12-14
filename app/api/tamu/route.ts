import { NextResponse, type NextRequest } from "next/server";
import { signIn } from "@/auth";
import { getSession } from "@/lib/auth/rbac";
import { safeCallbackPath } from "@/lib/auth/guest";

/**
 * Masuk otomatis sebagai tamu — aplikasi tidak memerlukan daftar/login.
 * proxy.ts mengarahkan pengunjung tanpa sesi ke sini; kita buat akun tamu,
 * pasang cookie sesinya, lalu kembali ke halaman yang dituju.
 * Route Handler (bukan Server Action), sama seperti /api/auth-signout, agar
 * tidak ada render ulang halaman dengan cookie lama di respons yang sama.
 */
export async function GET(req: NextRequest) {
  const target = safeCallbackPath(req.nextUrl.searchParams.get("callbackUrl"));
  const session = await getSession();
  if (!session?.user) {
    await signIn("guest", { redirect: false });
  }
  return NextResponse.redirect(new URL(target, req.nextUrl.origin));
}
