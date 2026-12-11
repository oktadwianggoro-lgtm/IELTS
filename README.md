# Success IELTS

Platform belajar dan latihan IELTS komprehensif dari dasar hingga mahir.
_Learn Smart. Practice with Purpose. Achieve Your IELTS Goal._

> Status saat ini: **Fase 0 — fondasi**. Lihat `docs/ARCHITECTURE.md` dan
> `CHANGELOG.md` untuk apa yang sudah dan belum dibangun.

## Menjalankan secara lokal

### Cara cepat (Windows, satu klik)

Klik dua kali **`Jalankan-Aplikasi.bat`** (atau shortcut _Success IELTS_ di Desktop,
atau di VS Code: _Terminal → Run Build Task_ / `Ctrl+Shift+B`). Skrip ini otomatis:

1. memasang dependency bila belum ada (`npm install`),
2. membuka Docker Desktop dan menyalakan PostgreSQL (`docker-compose.dev.yml`),
3. menjalankan migrasi + seed database,
4. memuat semua materi dari `content/` dan **langsung menerbitkannya**
   (`npm run content:import:publish` — hanya konten repo yang masih DRAFT),
5. menjalankan `npm run dev` dan membuka http://localhost:3000.

Tutup jendela hitamnya untuk menghentikan aplikasi.

### Cara manual

Prasyarat: Node.js 24+, npm 11+.

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

> **Jaringan korporat / TLS inspection:** jika `npm install` atau `npx` gagal dengan
> `UNABLE_TO_GET_ISSUER_CERT_LOCALLY`, set `NODE_OPTIONS=--use-system-ca` sebelum
> menjalankan perintah npm (lihat `docs/DECISIONS.md` D-007).
>
> ```bash
> # PowerShell
> $env:NODE_OPTIONS = "--use-system-ca"
> # bash
> export NODE_OPTIONS="--use-system-ca"
> ```

## Skrip yang tersedia

| Perintah                          | Kegunaan                                             |
| --------------------------------- | ---------------------------------------------------- |
| `npm run dev`                     | Server development di port 3000                      |
| `npm run build`                   | Build production                                     |
| `npm run start`                   | Jalankan hasil build                                 |
| `npm run lint`                    | ESLint                                               |
| `npm run typecheck`               | `tsc --noEmit`                                       |
| `npm run format` / `format:check` | Prettier (dengan plugin Tailwind)                    |
| `npm run test`                    | Unit test (Vitest)                                   |
| `npm run test:watch`              | Vitest mode watch                                    |
| `npm run test:e2e`                | Playwright E2E (build + start otomatis di port 3100) |
| `npm run content:validate`        | Validasi semua file materi di `content/`             |
| `npm run content:import`          | Impor materi ke database (masuk sebagai DRAFT)       |
| `npm run content:import:publish`  | Impor + terbitkan materi repo yang masih DRAFT       |

## Dokumentasi

- `docs/ARCHITECTURE.md` — stack, struktur folder, design tokens, i18n.
- `docs/DECISIONS.md` — keputusan teknis dan alasannya per fase.
- `CHANGELOG.md` — riwayat perubahan per fase.
