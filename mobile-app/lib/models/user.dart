import 'json_utils.dart';

/// User yang sedang login (data disimpan di secure storage).
class AppUser {
  const AppUser({
    required this.id,
    required this.username,
    required this.nama,
    required this.role,
    this.kelasId,
    this.registeredDeviceId,
    this.kelasNama,
    this.angkatan,
  });

  final String id;
  final String username;
  final String nama;
  final String role;
  final String? kelasId;
  final String? registeredDeviceId;
  final String? kelasNama;
  final int? angkatan;

  factory AppUser.fromJson(JsonMap json) {
    final kelas = asJsonMap(json['kelas']);

    return AppUser(
      id: readString(json, 'id'),
      username: readString(json, 'username'),
      nama: readString(json, 'nama'),
      role: readString(json, 'role'),
      kelasId: readNullableString(json, 'kelasId'),
      registeredDeviceId: readNullableString(json, 'registeredDeviceId'),
      kelasNama: kelas == null ? null : readNullableString(kelas, 'namaKelas'),
      angkatan: kelas == null ? null : readInt(kelas, 'angkatan'),
    );
  }

  JsonMap toJson() {
    return <String, dynamic>{
      'id': id,
      'username': username,
      'nama': nama,
      'role': role,
      'kelasId': kelasId,
      'registeredDeviceId': registeredDeviceId,
      'kelas': kelasNama == null
          ? null
          : <String, dynamic>{
              'id': kelasId,
              'namaKelas': kelasNama,
              'angkatan': angkatan,
            },
    };
  }

  bool get isDosen => role == 'DOSEN' || role == 'DOSEN_WALI';

  bool get isMahasiswa => role == 'MAHASISWA';

  bool get isDosenWali => role == 'DOSEN_WALI';

  String get roleLabel {
    switch (role) {
      case 'ADMIN_AKADEMIK':
        return 'Admin Akademik';
      case 'KAPRODI':
        return 'Kaprodi';
      case 'DOSEN':
        return 'Dosen';
      case 'DOSEN_WALI':
        return 'Dosen Wali';
      case 'MAHASISWA':
        return 'Mahasiswa';
      default:
        return role;
    }
  }

  String get kelasLabel {
    if (kelasNama == null) return 'Belum ditentukan';

    return angkatan == null ? kelasNama! : '$kelasNama ($angkatan)';
  }

  String get initials {
    final parts = nama
        .split(' ')
        .where((part) => part.trim().isNotEmpty)
        .take(2)
        .map((part) => part.trim()[0].toUpperCase())
        .join();

    return parts.isEmpty ? '?' : parts;
  }
}
