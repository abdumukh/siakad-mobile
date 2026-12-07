/// Konfigurasi koneksi REST API Next.js (backend-web).
///
/// Nilai default memakai `10.0.2.2` karena Android Emulator memetakan
/// alamat tersebut ke `localhost` mesin host.
///
/// Cara mengganti base URL:
/// 1. Android Emulator  : `http://10.0.2.2:3000` (default)
/// 2. iOS Simulator     : `http://localhost:3000`
/// 3. HP fisik (Wi-Fi)  : `http://192.168.1.10:3000`
///    Ganti `192.168.1.10` dengan IPv4 laptop/server (cek `ipconfig`).
///    Pastikan HP dan laptop berada di jaringan yang sama.
/// 4. Deploy Vercel     : `https://nama-project.vercel.app`
///
/// Tanpa mengubah kode, base URL juga bisa dioverride saat menjalankan app:
/// `flutter run --dart-define=API_BASE_URL=http://192.168.1.10:3000`
class ApiConfig {
  const ApiConfig._();

  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:3000',
  );

  /// Batas waktu satu request HTTP.
  static const Duration requestTimeout = Duration(seconds: 20);
}
