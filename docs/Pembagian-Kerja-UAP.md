# Pembagian kerja UAP MindoraIQ

Setiap anggota memegang dua modul, menyiapkan satu bagian demo, dan menguji bagian milik anggota lain. Tabel ini menetapkan tanggung jawab untuk persiapan UAP. Riwayat commit mencatat kontribusi kode yang sudah masuk.

| Penanggung jawab | Modul dan fokus | Hasil yang disiapkan | Kode utama |
| --- | --- | --- | --- |
| Syahid | 1 dan 2 · UI responsif, komponen, state, navigasi | Tunjukkan alur masuk, beranda, kategori, dan kuis di HP serta laptop. Cocokkan APK dan QR dengan versi demo. | `app/(auth)/login.tsx`, `app/(app)/index.tsx`, `app/(app)/_layout.tsx`, `components/CategoryGrid.tsx`, `styles/index.ts` |
| Rakha | 3 dan 5 · API, proses asinkron, GPS dan haptics | Tunjukkan respons API dan cadangan saat offline, lalu uji izin lokasi diterima dan ditolak. Siapkan laporan akses perangkat 5–10 halaman. | `utils/timeApi.ts`, `components/TimeWidget.tsx`, `utils/location.ts`, `utils/permissions.ts`, `utils/quizFeedback.ts` |
| Gilang | 4 dan 6 · autentikasi, penyimpanan, notifikasi | Buktikan riwayat tetap ada setelah aplikasi dibuka ulang dan terpisah antar akun. Tunjukkan penerimaan serta pembatalan notifikasi di HP. | `context/AuthContext.tsx`, `context/QuizContext.tsx`, `supabase/schema.sql`, `lib/notificationService.ts`, `app/(app)/notifikasi/` |

## Pengujian silang

- [ ] Syahid menguji bagian Gilang dengan dua akun di satu HP. Periksa sapaan, riwayat, dan notifikasi.
- [ ] Rakha menguji bagian Syahid di layar sempit dan lebar. Periksa tombol kembali, pilihan jawaban, dan halaman hasil.
- [ ] Gilang menguji bagian Rakha tanpa koneksi dan tanpa izin lokasi. Pastikan pengguna masih bisa menyelesaikan kuis yang sudah dimuat.

Catat perangkat, versi aplikasi, langkah uji, hasil, dan tangkapan layar. Laporkan kendala kepada penanggung jawab sebelum demo.

## Presentasi dan video

| Waktu presentasi | Anggota | Materi |
| --- | --- | --- |
| 0–80 detik | Syahid | Masalah pengguna, kondisi sebelum dan sesudah login, navigasi, QR unduhan |
| 80–160 detik | Rakha | Waktu dari API, izin perangkat, latihan dan umpan balik |
| 160–240 detik | Gilang | Hasil, riwayat per akun, notifikasi dan penutup |

Setiap anggota menyiapkan satu bagian slide dan klip maksimal 20 detik agar video gabungan tidak melebihi satu menit. Ketiganya berlatih menjawab pertanyaan sesuai bagian masing-masing.

## Versi demo

APK 1.0.1 dibuat dari kode aplikasi yang tersimpan di commit [99fdfb7](https://github.com/gilang-git/MindoraIQ-Aplikasi-cek-kepintaran/commit/99fdfb7aa0124d9423c6f310c2ddf29ed4241afa) dengan konfigurasi EAS terpisah. Menu notifikasi terpisah masuk ke `main` setelah APK itu dibuat. Sebelum menampilkan menu baru, buat APK dari revisi yang akan didemonstrasikan, perbarui QR, dan uji unduhannya tanpa login.
