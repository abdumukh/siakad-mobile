import 'dart:async';

import 'package:geolocator/geolocator.dart';

/// Error lokasi dengan pesan yang bisa langsung ditampilkan.
class LocationException implements Exception {
  const LocationException(this.message, {this.canOpenSettings = false});

  final String message;
  final bool canOpenSettings;

  @override
  String toString() => message;
}

/// Wrapper izin + pengambilan posisi GPS.
class LocationService {
  const LocationService._();

  static Future<Position> getCurrentPosition() async {
    try {
      final serviceEnabled = await Geolocator.isLocationServiceEnabled();

      if (!serviceEnabled) {
        throw const LocationException(
          'Layanan lokasi (GPS) belum aktif. Aktifkan GPS lalu coba lagi.',
        );
      }

      var permission = await Geolocator.checkPermission();

      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }

      if (permission == LocationPermission.denied) {
        throw const LocationException(
          'Izin lokasi ditolak. Aplikasi membutuhkan lokasi untuk presensi.',
        );
      }

      if (permission == LocationPermission.deniedForever) {
        throw const LocationException(
          'Izin lokasi ditolak permanen. Aktifkan lewat Pengaturan aplikasi.',
          canOpenSettings: true,
        );
      }

      return await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 20),
        ),
      );
    } on LocationException {
      rethrow;
    } on TimeoutException {
      throw const LocationException(
        'Gagal mendapatkan lokasi dalam 20 detik. Coba di area terbuka.',
      );
    } on LocationServiceDisabledException {
      throw const LocationException(
        'Layanan lokasi (GPS) belum aktif. Aktifkan GPS lalu coba lagi.',
        canOpenSettings: true,
      );
    } catch (_) {
      throw const LocationException(
        'Gagal mengambil lokasi perangkat. Pastikan izin lokasi diberikan.',
        canOpenSettings: true,
      );
    }
  }

  static Future<bool> openSettings() => Geolocator.openAppSettings();
}
