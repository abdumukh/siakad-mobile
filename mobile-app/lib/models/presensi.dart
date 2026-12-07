import 'jadwal.dart';
import 'json_utils.dart';

/// Sesi presensi yang dibuat dosen (`POST /api/presensi/sesi`).
class SesiPresensi {
  const SesiPresensi({
    required this.id,
    required this.jadwalId,
    required this.tokenDinamis,
    required this.expiresAt,
    required this.latKampus,
    required this.lngKampus,
    required this.radiusMeter,
    required this.isActive,
    this.jadwal,
  });

  final String id;
  final String jadwalId;
  final String tokenDinamis;
  final DateTime expiresAt;
  final double latKampus;
  final double lngKampus;
  final int radiusMeter;
  final bool isActive;
  final Jadwal? jadwal;

  factory SesiPresensi.fromJson(JsonMap json) {
    final jadwalJson = asJsonMap(json['jadwal']);

    return SesiPresensi(
      id: readString(json, 'id'),
      jadwalId: readString(json, 'jadwalId'),
      tokenDinamis: readString(json, 'tokenDinamis'),
      expiresAt:
          readDateTime(json, 'expiresAt') ??
          DateTime.now().add(const Duration(seconds: 25)),
      latKampus: readDouble(json, 'latKampus'),
      lngKampus: readDouble(json, 'lngKampus'),
      radiusMeter: readInt(json, 'radiusMeter', fallback: 30),
      isActive: readBool(json, 'isActive', fallback: true),
      jadwal: jadwalJson == null ? null : Jadwal.fromJson(jadwalJson),
    );
  }
}

/// Satu baris kehadiran pada rekap sesi presensi.
class LogPresensi {
  const LogPresensi({
    required this.id,
    required this.mahasiswaId,
    required this.deviceId,
    required this.latMhs,
    required this.lngMhs,
    required this.waktuScan,
    required this.status,
    required this.mahasiswaNama,
    required this.mahasiswaUsername,
  });

  final String id;
  final String mahasiswaId;
  final String deviceId;
  final double latMhs;
  final double lngMhs;
  final DateTime waktuScan;
  final String status;
  final String mahasiswaNama;
  final String mahasiswaUsername;

  factory LogPresensi.fromJson(JsonMap json) {
    final mahasiswa = asJsonMap(json['mahasiswa']);

    return LogPresensi(
      id: readString(json, 'id'),
      mahasiswaId: readString(json, 'mahasiswaId'),
      deviceId: readString(json, 'deviceId'),
      latMhs: readDouble(json, 'latMhs'),
      lngMhs: readDouble(json, 'lngMhs'),
      waktuScan: readDateTime(json, 'waktuScan') ?? DateTime.now(),
      status: readString(json, 'status', fallback: 'HADIR'),
      mahasiswaNama: mahasiswa == null
          ? readString(json, 'mahasiswaNama')
          : readString(mahasiswa, 'nama'),
      mahasiswaUsername: mahasiswa == null
          ? readString(json, 'mahasiswaUsername')
          : readString(mahasiswa, 'username'),
    );
  }

  String get initials {
    final parts = mahasiswaNama
        .split(' ')
        .where((part) => part.trim().isNotEmpty)
        .take(2)
        .map((part) => part.trim()[0].toUpperCase())
        .join();

    return parts.isEmpty ? '?' : parts;
  }
}

/// Riwayat presensi mahasiswa (`GET /api/presensi/riwayat`).
class RiwayatPresensi {
  const RiwayatPresensi({
    required this.id,
    required this.sesiId,
    required this.waktuScan,
    required this.status,
    this.jadwal,
  });

  final String id;
  final String sesiId;
  final DateTime waktuScan;
  final String status;
  final Jadwal? jadwal;

  factory RiwayatPresensi.fromJson(JsonMap json) {
    final sesi = asJsonMap(json['sesi']);
    final jadwalJson = sesi == null ? null : asJsonMap(sesi['jadwal']);

    return RiwayatPresensi(
      id: readString(json, 'id'),
      sesiId: readString(json, 'sesiId'),
      waktuScan: readDateTime(json, 'waktuScan') ?? DateTime.now(),
      status: readString(json, 'status', fallback: 'HADIR'),
      jadwal: jadwalJson == null ? null : Jadwal.fromJson(jadwalJson),
    );
  }
}
