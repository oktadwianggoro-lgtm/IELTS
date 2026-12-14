import { redirect } from "next/navigation";

// Aplikasi boleh dipakai siapa saja tanpa daftar: pengunjung otomatis
// mendapat akun tamu (lihat app/api/tamu/route.ts). Laman daftar lama
// dialihkan agar tautan/bookmark lama tetap berfungsi.
export default function RegisterPage() {
  redirect("/dashboard");
}
