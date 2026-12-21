# Rancangan sinkronisasi web dan Android (belum dibangun)

Dokumen ini hanya rancangan. Tidak ada kodenya di aplikasi, dan membangunnya
butuh persetujuan pemilik karena memerlukan server serta tautan ke akun.

## Syarat yang tidak boleh dilanggar

- Android tetap berfungsi penuh tanpa internet, akun, atau server.
- Sinkronisasi mati secara bawaan dan dinyalakan sendiri oleh pengguna.
- Gagal sinkron tidak pernah menghapus atau mengunci progres di HP.

## Langkah kecil yang disarankan lebih dulu

Halaman Progres di web menerima teks cadangan dari Android (Profil → Cadangan).
Ini tidak butuh akun, dan pengguna melihat apa yang dipindahkan. Kode soal,
pelajaran, dan paket sudah sama di kedua aplikasi, jadi datanya bisa dicocokkan.

## Bila sinkronisasi otomatis dibutuhkan

1. **Menghubungkan perangkat**: web menampilkan kode sekali pakai yang berlaku
   10 menit; Android memasukkannya dan menerima token perangkat. Token bisa
   dicabut dari Profil web.
2. **Yang dikirim**: kejadian, bukan keadaan akhir. Contohnya "soal X dijawab
   salah pada waktu T", masing-masing dengan ID acak dari perangkat.
3. **Penggabungan**: kejadian dengan ID yang sama diabaikan, sehingga kirim ulang
   tidak menggandakan XP. Buku Kesalahan dan streak dihitung ulang dari kejadian.
4. **Yang tidak dikirim**: rekaman suara Speaking dan nama pengguna.
5. **Tulisan Writing**: versi terbaru menang; versi lama disimpan sebagai riwayat.

## Yang perlu diputuskan pemilik

- Apakah server web akan selalu menyala dan bisa dibuka dari internet.
- Siapa saja yang boleh menautkan perangkat, karena akun web saat ini adalah akun
  tamu yang terikat pada satu browser.
