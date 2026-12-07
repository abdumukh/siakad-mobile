import 'dart:convert';
import 'dart:math';

import 'package:device_info_plus/device_info_plus.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Menghasilkan ID perangkat yang stabil untuk anti-titip absen.
///
/// ID disimpan di secure storage sehingga tetap sama setiap aplikasi dibuka.
/// Informasi dari `device_info_plus` dipakai sebagai basis identitas, lalu
/// ditambah suffix acak sekali agar dua perangkat dengan model/ROM sama
/// tetap memiliki ID berbeda.
class DeviceService {
  const DeviceService._();

  static const String _storageKey = 'siakad_device_id';
  static const FlutterSecureStorage _storage = FlutterSecureStorage();

  static Future<String> getDeviceId() async {
    final existing = await _storage.read(key: _storageKey);

    if (existing != null && existing.trim().isNotEmpty) return existing;

    final plugin = DeviceInfoPlugin();
    var base = 'unknown';

    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      final info = await plugin.androidInfo;
      base = 'android-${info.manufacturer}-${info.model}-${info.id}';
    } else if (!kIsWeb && defaultTargetPlatform == TargetPlatform.iOS) {
      final info = await plugin.iosInfo;
      final vendorId = info.identifierForVendor;

      if (vendorId != null && vendorId.trim().isNotEmpty) {
        await _storage.write(key: _storageKey, value: vendorId);
        return vendorId;
      }

      base = 'ios-${info.model}';
    } else if (kIsWeb) {
      final info = await plugin.webBrowserInfo;
      base = 'web-${info.browserName.name}-${info.platform ?? 'unknown'}';
    }

    final random = Random.secure();
    final suffix = List<int>.generate(
      8,
      (_) => random.nextInt(256),
      growable: false,
    ).map((byte) => byte.toRadixString(16).padLeft(2, '0')).join();

    final sanitized = base.replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '_');
    final deviceId = '$sanitized-$suffix';

    await _storage.write(key: _storageKey, value: deviceId);

    return deviceId;
  }

  /// Ringkasan singkat perangkat untuk ditampilkan di halaman login.
  static Future<String> getDeviceLabel() async {
    final plugin = DeviceInfoPlugin();

    try {
      if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
        final info = await plugin.androidInfo;

        return '${info.manufacturer} ${info.model} · Android ${info.version.release}';
      }

      if (!kIsWeb && defaultTargetPlatform == TargetPlatform.iOS) {
        final info = await plugin.iosInfo;

        return '${info.name} · ${info.systemName} ${info.systemVersion}';
      }

      if (kIsWeb) {
        final info = await plugin.webBrowserInfo;

        return 'Browser ${info.browserName.name}';
      }
    } catch (_) {
      // Abaikan: label perangkat hanya informasi tambahan.
    }

    return 'Perangkat tidak dikenal';
  }

  /// Menyimpan ID perangkat ke secure storage (dipakai saat testing/reset).
  static Future<void> saveDeviceId(String deviceId) async {
    await _storage.write(key: _storageKey, value: deviceId);
  }

  static Future<Map<String, dynamic>?> readJsonUser() async {
    final raw = await _storage.read(key: 'siakad_auth_user');

    if (raw == null || raw.isEmpty) return null;

    try {
      final decoded = jsonDecode(raw);

      if (decoded is Map<String, dynamic>) return decoded;
      if (decoded is Map) return Map<String, dynamic>.from(decoded);
    } catch (_) {
      return null;
    }

    return null;
  }
}
