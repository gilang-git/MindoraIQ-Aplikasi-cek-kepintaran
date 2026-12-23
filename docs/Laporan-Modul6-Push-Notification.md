# Laporan Modul 6 — Push Notification

**Proyek:** MindoraIQ (aplikasi tes kognitif)
**Platform:** Expo SDK 58, Expo Router, TypeScript, Supabase
**Nama:** Gilang

## 1. Gambaran Umum

Pada Modul 6 ini, MindoraIQ diberi fitur notifikasi lengkap:

1. **Notifikasi lokal & terjadwal** — instan, tertunda 5 detik, alarm harian berulang (Codelab 1), pengingat misi 30 menit, dan pembatalan notifikasi tertentu berdasarkan `notificationId` (Codelab 2).
2. **Pendaftaran token push** — validasi perangkat fisik, channel Android, permintaan izin, dan pengambilan `ExponentPushToken` yang bisa disalin untuk pengujian.
3. **Pengujian push jarak jauh** — layar panduan pengiriman dari Expo Push Tool beserta contoh payload JSON.
4. **Siklus hidup notifikasi & perutean dalam aplikasi (Codelab 3)** — menangani notifikasi saat foreground, background/diketuk, dan cold-start, lalu mengarahkan pengguna ke layar tujuan berdasarkan `data.screen` melalui `routeToMissionScreen`.

Semua fitur diintegrasikan ke dalam alur MindoraIQ, bukan sekadar layar terpisah. Contohnya, notifikasi hasil tes sekarang membawa payload `{ screen: '/result', id }`, sehingga ketika diketuk aplikasi langsung membuka rincian hasil tes tersebut.

## 2. Pemetaan Rubrik Penilaian

| Kriteria | Bobot | Implementasi |
| --- | --- | --- |
| Codelab 1–3 | 30% | Fungsi `scheduleFiveSecondNotification`, `completeMissionAndCancelAlert`, dan `routeToMissionScreen` ada di `lib/notificationService.ts` dan dipanggil dari UI/layout. |
| Pemberitahuan Lokal & Terjadwal | 5% | Layar `app/(app)/local.tsx`: instan (`trigger: null`), tertunda (`TIME_INTERVAL`), alarm harian 12:00 & 19:00 (`DAILY`), daftar notifikasi terjadwal, batalkan per ID, dan bersihkan semua. |
| Pendaftaran Token Push | 5% | Layar `app/(app)/push.tsx` + `registerForPushNotificationsAsync()`: `Device.isDevice`, channel Android, izin, `getExpoPushTokenAsync` dengan `projectId` EAS, tombol Salin Token (`expo-clipboard`). |
| Pengujian Pemberitahuan Push Jarak Jauh | 10% | Panduan langkah pengujian di layar Push, tombol buka `https://expo.dev/notifications`, contoh payload `{"screen":"/push","orderId":"ORD-771","discount":99}`. |
| Penerima Pemberitahuan & Perutean Dalam Aplikasi | 15% | `app/_layout.tsx`: `getLastNotificationResponseAsync` (cold-start), `addNotificationReceivedListener` (foreground), `addNotificationResponseReceivedListener` (tap), pembersihan `.remove()`. `routeToMissionScreen` membaca payload dan memilih layar. |
| Jawab Pertanyaan | 15% | Dijawab pada bagian 6 dan 8 laporan ini. |
| Menyelesaikan Tantangan (kode langsung) | 20% | Logika dipisah di `lib/notificationService.ts` dan layar demo, sehingga perubahan jam, durasi, teks, route, atau payload mudah dilakukan saat demo. Panduan singkat ada di bagian 9. |

## 3. Library dan File

| Library | Digunakan untuk |
| --- | --- |
| `expo-notifications` | Handler foreground, jadwal lokal, channel Android, izin, token push, listener notifikasi. |
| `expo-device` | Memastikan aplikasi berjalan di perangkat fisik (`Device.isDevice`). |
| `expo-constants` | Mengambil `projectId` dari `app.json` / EAS untuk `getExpoPushTokenAsync`. |
| `expo-clipboard` | Menyalin `ExponentPushToken` ke clipboard (baru diinstal dengan `npx expo install expo-clipboard`). |

| File | Isi perubahan |
| --- | --- |
| `lib/notificationService.ts` (baru) | Handler foreground, channel Android, izin, token push, semua fungsi penjadwalan/pembatalan, `routeToMissionScreen`. |
| `utils/notificationRouting.ts` (baru) | Fungsi murni `resolveMissionRoute` untuk validasi `screen` dan fallback ke beranda. |
| `app/(app)/local.tsx` (baru) | Layar demo notifikasi lokal & terjadwal + pembatalan misi. |
| `app/(app)/push.tsx` (baru) | Layar token push, salin token, panduan Expo Push Tool, tampilan payload yang diterima. |
| `app/_layout.tsx` | Menambahkan listener notifikasi (cold-start, foreground, tap) dan pembersihan langganan. |
| `app/(app)/_layout.tsx` | Mendaftarkan screen `local` dan `push` di Stack. |
| `app/(app)/settings.tsx` | Menu menuju layar Notifikasi Lokal dan Push Token. |
| `app/(app)/index.tsx` | Tombol cepat "Notifikasi & Pengingat" di beranda. |
| `utils/quizFeedback.ts` | Notifikasi hasil tes membawa `data: { screen: '/result', id }` agar bisa dirutekan saat diketuk. |
| `app.json` | Menambahkan config plugin `expo-notifications` (`color`, `defaultChannel: "default"`). |
| `app/(app)/history/[id].tsx` | Memperbaiki 2 error lint lama (tanda kutip belum di-escape). |

## 4. Detail Implementasi

### 4.1 Handler Foreground

`Notifications.setNotificationHandler` dipasang di level modul `lib/notificationService.ts` (dijaga `Platform.OS !== 'web'`). Handler mengembalikan `shouldShowBanner: true`, `shouldShowList: true`, `shouldPlaySound: true`, dan `shouldSetBadge: false`, sehingga banner tetap muncul walaupun aplikasi sedang dibuka.

### 4.2 Notifikasi Lokal & Terjadwal (Codelab 1)

- **Instan:** `scheduleInstantNotification()` memakai `trigger: null` (atau `{ channelId: 'default' }` saat channel Android siap).
- **Tertunda 5 detik:** `scheduleDelayedNotification(5)` memakai `type: TIME_INTERVAL`, `seconds: 5`, `repeats: false`.
- **Alarm harian (Codelab 1):** `scheduleFiveSecondNotification(12, 0)` memakai `type: DAILY`, `hour: 12`, `minute: 0`. Pada SDK 58, tipe `DailyTriggerInput` sudah otomatis berulang setiap hari sehingga properti `repeats` tidak ada di tipe dan tidak perlu ditulis. Selain itu ada `scheduleDailyStudyReminder(19, 0)` untuk pengingat belajar MindoraIQ.

Di layar `local.tsx`, setiap aksi meminta izin terlebih dahulu bila belum aktif, lalu memperbarui daftar `getAllScheduledNotificationsAsync()` secara real-time.

### 4.3 Pembatalan Notifikasi Tertentu (Codelab 2)

Alur yang dipakai:

```
startMissionWithReminder(1800)
  -> scheduleNotificationAsync()
  -> notificationId
  -> simpan ke variabel activeReminderId + AsyncStorage (ACTIVE_MISSION_KEY)

completeMissionAndCancelAlert()
  -> baca notificationId
  -> cancelScheduledNotificationAsync(notificationId)
  -> hapus ID dari penyimpanan
```

Karena `notificationId` disimpan, pembatalan hanya mengenai pengingat misi tersebut. Alarm harian dan notifikasi terjadwal lainnya di antrean tetap aman. Layar juga menyediakan `cancelSpecificReminder(id)` per item dan `clearAllReminders()` (memanggil `cancelAllScheduledNotificationsAsync()` lalu `dismissAllNotificationsAsync()`) agar perbedaannya mudah didemonstrasikan.

### 4.4 Pendaftaran Token Push

Alur di `registerForPushNotificationsAsync()`:

1. `setupDeviceAndChannel()` memeriksa `Device.isDevice` dan membuat channel Android `default` dengan `AndroidImportance.MAX`, pola getar, dan suara. Pembuatan channel dibungkus `try/catch` untuk mengantisipasi bug Expo Go Android 58 (issue #53907).
2. `requestNotificationPermission()` menampilkan dialog penjelasan aplikasi lalu popup izin sistem melalui `utils/permissions.ts`.
3. `fetchDevicePushToken()` mengambil `projectId` dari `Constants.expoConfig.extra.eas.projectId ?? Constants.easConfig.projectId`, memanggil `Notifications.getExpoPushTokenAsync({ projectId })`, lalu menyimpan token ke AsyncStorage.

Layar `push.tsx` menampilkan status perangkat/izin, tombol **Daftarkan & Ambil Token Push**, kotak token yang bisa disalin (`Clipboard.setStringAsync`), tombol **Salin Token**, tombol **Buka Expo Push Tool**, serta kartu payload yang diterima. Jika token gagal didapat di Android Expo Go, layar menjelaskan bahwa push jarak jauh Android membutuhkan development build (sejak SDK 53), sementara notifikasi lokal tetap berjalan.

### 4.5 Siklus Hidup & Perutean (Codelab 3)

`app/_layout.tsx` mendaftarkan tiga jalur:

1. **Cold-start:** `Notifications.getLastNotificationResponseAsync()` dijalankan setelah sesi selesai dimuat (`isLoading === false`), payload dibaca, lalu `clearLastNotificationResponse()` dipanggil agar tidak diproses dua kali.
2. **Foreground:** `addNotificationReceivedListener` mencatat isi notifikasi yang datang saat aplikasi aktif.
3. **Background/tap:** `addNotificationResponseReceivedListener` membaca `response.notification.request.content.data` lalu memanggil `routeToMissionScreen(data)`.

`routeToMissionScreen(payload)`:

- Mengambil `payload.screen` bertipe string.
- Hanya mengizinkan route yang terdaftar (`/`, `/category`, `/quiz`, `/result`, `/history`, `/settings`, `/local`, `/push`, dan `/history/:id`) agar tidak membuka alamat sembarangan.
- Jika `screen` tidak ada atau tidak valid, fallback ke beranda (`/`).
- Data primitif lain pada payload (misalnya `orderId`, `discount`, `id`) diteruskan menjadi query param ke layar tujuan.
- Memanggil `router.push(target)` dan mengembalikan target tersebut untuk logging.

Pembersihan: kedua listener memanggil `.remove()` di fungsi cleanup `useEffect` untuk mencegah kebocoran memori.

## 5. Alur Demo yang Disarankan

1. Buka aplikasi, login, lalu dari beranda tekan **Notifikasi & Pengingat** (atau Pengaturan → Notifikasi).
2. Di layar **Notifikasi Lokal**:
   - Tekan **Minta Izin Notifikasi** lalu izinkan.
   - Tekan **Kirim Notifikasi Instan** → banner muncul.
   - Tekan **Jadwalkan Notifikasi 5 Detik** → tunggu banner muncul.
   - Tekan **Alarm Harian 12:00 (Lunchtime)** → muncul di daftar terjadwal dengan trigger `Harian 12:00`.
   - Tekan **Mulai Misi (30 Menit)** atau **Uji Cepat Pengingat (10 Detik)** → `activeReminderId` tampil.
   - Tekan **Selesaikan Misi & Batalkan Pengingat** sebelum waktunya → ID hilang dari daftar, notifikasi tidak berbunyi; alarm harian tetap ada di daftar.
   - Coba tombol silang pada salah satu item untuk `cancelSpecificReminder`, lalu tombol tempat sampah untuk `clearAllReminders`.
3. Tekan **Kelola Token Push Jarak Jauh** → layar **Token Push**:
   - Tekan **Daftarkan & Ambil Token Push** (di perangkat fisik).
   - Salin token, buka `https://expo.dev/notifications`.
   - Isi judul `Misi Baru MindoraIQ`, isi bebas, dan Data (JSON):
     ```json
     {"screen": "/push", "orderId": "ORD-771", "discount": 99}
     ```
   - Kirim, lalu uji: aplikasi terbuka (foreground), aplikasi di background lalu diketuk, dan aplikasi ditutup total lalu diketuk (cold-start).
   - Saat diketuk, aplikasi masuk ke layar `/push` dan kartu **Payload Diterima** menampilkan `orderId` dan `discount`.
4. Uji fallback: kirim push dengan Data `{}` atau `{"screen":"/tidak-ada"}`. Saat diketuk, aplikasi kembali ke beranda (`/`).
5. Uji integrasi: selesaikan satu tes. Notifikasi **Tes Selesai!** muncul dengan payload `{ screen: '/result', id }`; saat diketuk, aplikasi membuka rincian hasil tes tersebut.

## 6. Vibe Coding Reflection

### 6.1 Strategi

Saya menggunakan AI untuk: (1) membaca ulang tipe TypeScript `expo-notifications` SDK 58 agar tidak memakai API versi lama, (2) memetakan materi modul ke struktur proyek MindoraIQ yang sudah ada, lalu (3) meminta implementasi per bagian kecil (service, layar lokal, layar push, listener root layout) dan (4) melakukan audit serta typecheck/lint setelah tiap bagian. Kode sumber modul (`code1.ts`, `code2.ts`, `code6.tsx`) tetap menjadi dasar penamaan fungsi dan alur.

### 6.2 Prompt Utama

> Saya sedang mengerjakan Modul 6 Push Notification di proyek Expo SDK 58 + Expo Router. Buat `lib/notificationService.ts` berisi handler foreground, channel Android, izin, `getExpoPushTokenAsync` dengan projectId EAS, fungsi `scheduleFiveSecondNotification` (trigger harian), `startMissionWithReminder`/`completeMissionAndCancelAlert` yang menyimpan `notificationId`, serta `routeToMissionScreen`. Jangan mengubah alur auth/GPS yang sudah ada. Gunakan tipe resmi expo-notifications SDK 58 dan jelaskan perbedaan trigger sekali jalan vs berulang.

### 6.3 Evaluasi

Hasil AI diverifikasi dengan: membaca tipe `node_modules/expo-notifications/build/Notifications.types.d.ts` (memastikan `DailyTriggerInput` tidak membutuhkan `repeats`), menjalankan `npx tsc --noEmit`, `npx expo lint`, `npx expo export --platform all`, menguji 14 kasus `resolveMissionRoute` dengan Node, dan mencocokkan alur dengan modul (urutan schedule → simpan ID → cancel ID, serta tiga status lifecycle notifikasi).

### 6.4 Debugging

Kesalahan yang ditemukan saat implementasi:

- Tipe trigger `withChannel` sempat melebar menjadi `SchedulableTriggerInputTypes` sehingga ditolak TypeScript. Diperbaiki dengan memberi anotasi eksplisit `Notifications.DailyTriggerInput` / `Notifications.TimeIntervalTriggerInput` pada setiap trigger.
- Modul menulis `repeats: ___` pada trigger DAILY, tetapi tipe SDK 58 tidak memiliki properti itu karena trigger harian memang sudah berulang. Properti tidak ditambahkan dan alasannya didokumentasikan.
- Dua error lint lama di `app/(app)/history/[id].tsx` (tanda kutip belum di-escape) ikut diperbaiki agar `npx expo lint` bersih.
- API `clearLastNotificationResponseAsync` sudah deprecated di SDK 58, diganti `clearLastNotificationResponse()`.

### 6.5 Pemahaman

`routeToMissionScreen` bekerja dengan menerima objek payload dari `response.notification.request.content.data`. Fungsi mengambil nilai `screen`, memvalidasi apakah path tersebut termasuk route yang diizinkan, lalu memanggil `router.push(target)`. Jika `screen` tidak ada atau tidak valid, target jatuh ke `/`. Data primitif lain seperti `orderId` atau `id` ikut ditempel sebagai query param agar layar tujuan bisa menampilkannya. Fungsi yang sama dipakai di tiga kondisi: cold-start (`getLastNotificationResponseAsync`), background/tap (`addNotificationResponseReceivedListener`), dan tidak dipanggil di foreground listener karena foreground listener hanya mencatat kedatangan notifikasi tanpa perpindahan layar.

## 7. Catatan Pengujian Perangkat

- **iOS (Expo Go, perangkat fisik):** notifikasi lokal dan pengambilan token push dapat diuji.
- **Android (Expo Go):** notifikasi lokal berjalan; push jarak jauh tidak tersedia di Expo Go sejak SDK 53 sehingga perlu development build (`npx expo run:android` / `eas build --profile development`). Pembuatan channel juga dibungkus `try/catch` karena bug Expo Go 58 Android.
- Notifikasi lokal tetap bekerja di emulator/simulator, tetapi token push membutuhkan perangkat fisik (`Device.isDevice`).
- Pengujian UI di perangkat belum bisa dilakukan dari lingkungan kode ini; tabel di bawah mencatat pemeriksaan statis yang sudah dijalankan.

| Pemeriksaan | Hasil |
| --- | --- |
| `npx tsc --noEmit` | Lulus tanpa error |
| `npx expo lint` | Lulus tanpa error |
| `npx expo export --platform all` | Berhasil, bundle iOS, Android, dan web terbentuk; route `/local` dan `/push` ikut terbundel |
| Uji unit `resolveMissionRoute` (14 kasus) | Lulus 14/14: payload valid, query param, route dinamis, fallback, dan URL tidak valid |
| `npx expo-doctor` | 19/20 lulus; 1 peringatan versi minor paket bawaan proyek (tidak terkait perubahan Modul 6) |
| Uji perangkat fisik (lokal, cancel, push, routing) | Isi setelah uji di HP lewat `npx expo start --go` |

## 8. Jawaban Pertanyaan Modul

**1. Apa perbedaan trigger notifikasi sekali jalan dan trigger berulang?**

Trigger sekali jalan (misalnya `TIME_INTERVAL` dengan `repeats: false` atau `trigger: null`) dijadwalkan untuk satu kali pengiriman saja lalu selesai. Trigger berulang (misalnya `DAILY` atau `TIME_INTERVAL` dengan `repeats: true`) dijadwalkan ulang oleh sistem operasi setiap kali kondisi waktunya terpenuhi. Pada `DailyTriggerInput` SDK 58, pengulangan harian sudah menjadi sifat trigger sehingga tidak perlu (dan tidak didukung) properti `repeats`.

**2. Mengapa `notificationId` harus disimpan ketika `scheduleNotificationAsync()` dipanggil? Dan apa yang terjadi jika tidak disimpan?**

`scheduleNotificationAsync()` mengembalikan identifier unik untuk notifikasi yang dijadwalkan. Karena `cancelScheduledNotificationAsync(identifier)` membutuhkan ID tersebut, tanpa menyimpannya aplikasi tidak tahu notifikasi mana yang harus dibatalkan. Jika tidak disimpan, satu-satunya cara membatalkan adalah `cancelAllScheduledNotificationsAsync()` yang ikut menghapus alarm harian dan pengingat lain. Di MindoraIQ ID disimpan di variabel `activeReminderId` dan AsyncStorage agar tetap ada setelah aplikasi dimuat ulang.

**3. Jelaskan bagaimana `routeToMissionScreen` bekerja.**

Lihat bagian 6.5. Singkatnya: payload → ambil `data.screen` → validasi whitelist route → fallback `/` bila kosong/tidak valid → teruskan data primitif sebagai query param → `router.push(target)`. Fungsi ini dipanggil pada cold-start dan saat notifikasi diketuk dari background.

## 9. Panduan Tantangan Kode Langsung

- **Mengubah jam alarm harian:** ubah argumen `scheduleFiveSecondNotification(12, 0)` di `app/(app)/local.tsx` atau nilai default `hour`/`minute` di `lib/notificationService.ts`.
- **Mengubah durasi pengingat misi:** ubah `startMissionWithReminder(1800)` menjadi jumlah detik yang diminta (misalnya `10` atau `3600`).
- **Mengubah teks notifikasi:** ada di properti `content.title` dan `content.body` pada fungsi di `lib/notificationService.ts`.
- **Menambah layar tujuan baru:** buat route di `app/(app)/...`, daftarkan di `app/(app)/_layout.tsx`, lalu tambahkan path-nya ke `ALLOWED_ROUTES` di `utils/notificationRouting.ts`.
- **Membatalkan satu notifikasi tertentu dari daftar:** gunakan tombol silang per item (memanggil `cancelSpecificReminder(request.identifier)`) atau tambahkan tombol dengan ID tertentu.
- **Menguji payload tanpa mengetuk notifikasi:** panggil `routeToMissionScreen({ screen: '/push', orderId: 'ORD-771', discount: 99 })` dari tombol sementara.
- **Mengganti field payload:** ubah objek `data` pada penyusunan notifikasi; field primitif otomatis menjadi query param di layar tujuan.
- **Menguji fallback:** kirim `{"screen":"/tidak-ada"}` atau `{}`; aplikasi harus kembali ke `/`.
