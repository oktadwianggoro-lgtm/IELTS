/**
 * Akun tamu: aplikasi boleh dipakai siapa saja tanpa daftar/login.
 * Setiap pengunjung baru otomatis dibuatkan akun tamu (lewat /api/tamu) agar
 * progres, Buku Kesalahan, rencana belajar, dsb. tetap tersimpan di perangkat
 * itu selama cookie sesinya ada. Kolom `email` wajib & unik di skema, jadi
 * tamu memakai alamat palsu ber-TLD `.invalid` (RFC 2606 — tidak pernah bisa
 * menerima email), yang sekaligus menjadi penanda akun tamu.
 */
export const GUEST_EMAIL_DOMAIN = "tamu.invalid";

export function guestEmail(id: string): string {
  return `tamu-${id}@${GUEST_EMAIL_DOMAIN}`;
}

export function isGuestEmail(email: string | null | undefined): boolean {
  return typeof email === "string" && email.endsWith(`@${GUEST_EMAIL_DOMAIN}`);
}

/** Hanya path relatif di situs ini; selain itu kembali ke /dashboard. */
export function safeCallbackPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return "/dashboard";
  }
  if (raw.startsWith("/api/tamu")) return "/dashboard";
  return raw;
}
