# SIAKAD Mobile

Aplikasi Flutter (Material 3) untuk mahasiswa, dosen, dan dosen wali.
Mengonsumsi REST API dari proyek `backend-web` (Next.js).

## Fitur

- **Login** dengan username/password. `deviceId` perangkat dikirim otomatis
  saat login untuk mengikat akun mahasiswa ke satu perangkat (anti-titip absen).
- **Dosen**
  - Daftar jadwal mengajar (`GET /api/jadwal?status=DISETUJUI`).
  - Membuat sesi presensi dengan titik GPS kelas.
  - Menampilkan QR Code dinamis dan memperbarui token otomatis tiap 20 detik.
  - Menutup sesi dan memantau daftar hadir secara berkala.
- **Mahasiswa**
  - Jadwal kuliah kelas.
  - Riwayat presensi.
  - Scan QR presensi dengan validasi GPS + `deviceId`.
  - Isi KRS: pilih mata kuliah, dosen wali, simpan draft atau ajukan.
- **Dosen Wali**
  - Daftar pengajuan KRS mahasiswa bimbingan.
  - Setujui/tolak dengan catatan.

## Prasyarat

- Flutter 3.47+ (Dart 3.13+).
- Backend `backend-web` berjalan (default `http://localhost:3000`).
- Android Emulator atau perangkat fisik.
- Izin kamera dan lokasi diberikan saat aplikasi meminta.

## Menjalankan

```bash
# 1. Jalankan backend
cd ../backend-web
npm run dev

# 2. Jalankan aplikasi
cd ../mobile-app
flutter pub get
flutter run
```

## Base URL API

Default ada di `lib/config/api_config.dart`:

| Target              | Base URL                        |
| ------------------- | ------------------------------- |
| Android Emulator    | `http://10.0.2.2:3000` (default)|
| iOS Simulator       | `http://localhost:3000`         |
| HP fisik (Wi-Fi)    | `http://<IPv4-laptop>:3000`     |
| Vercel              | `https://<project>.vercel.app`  |

Ubah tanpa menyentuh kode:

```bash
flutter run --dart-define=API_BASE_URL=http://192.168.1.10:3000
```

Untuk HP fisik, pastikan HP dan laptop berada di jaringan yang sama, backend
listen di `0.0.0.0`, dan firewall mengizinkan port 3000.

> Pengembangan lokal memakai HTTP biasa. Android sudah mengaktifkan
> `usesCleartextTraffic` dan iOS sudah memiliki pengecualian ATS. Gunakan HTTPS
> saat deploy produksi lalu hapus pengecualian tersebut.

## Akun Demo

| Username     | Role         | Password      |
| ------------ | ------------ | ------------- |
| `dosen1`     | DOSEN        | `password123` |
| `dosenwali`  | DOSEN_WALI   | `password123` |
| `mahasiswa1` | MAHASISWA    | `password123` |
| `admin`      | ADMIN_AKADEMIK | `password123` |
| `kaprodi`    | KAPRODI      | `password123` |

Akun `admin` dan `kaprodi` hanya dapat mengelola data melalui Web Dashboard.

## Struktur Proyek

```
lib/
├── app.dart                 # MaterialApp + theme
├── config/api_config.dart   # Base URL API
├── models/                  # User, Jadwal, Presensi, KRS
├── pages/
│   ├── splash_page.dart     # Pemeriksaan sesi tersimpan
│   ├── login_page.dart
│   ├── dosen/               # Dashboard + sesi presensi (QR)
│   ├── mahasiswa/           # Jadwal, riwayat, scan QR, KRS
│   └── dosen_wali/          # Review KRS
├── services/
│   ├── api_service.dart     # HTTP + token secure storage
│   ├── device_service.dart  # ID perangkat stabil
│   └── location_service.dart
├── theme/app_theme.dart
├── utils/                   # Formatter tanggal & navigasi
└── widgets/                 # Komponen bersama
```

## Verifikasi

```bash
flutter analyze   # harus tanpa error/warning
flutter test
```
