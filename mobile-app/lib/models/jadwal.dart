import 'json_utils.dart';

class MataKuliahInfo {
  const MataKuliahInfo({
    required this.id,
    required this.kodeMk,
    required this.namaMk,
    required this.sks,
    required this.semester,
  });

  final String id;
  final String kodeMk;
  final String namaMk;
  final int sks;
  final int semester;

  factory MataKuliahInfo.fromJson(JsonMap json) {
    return MataKuliahInfo(
      id: readString(json, 'id'),
      kodeMk: readString(json, 'kodeMk'),
      namaMk: readString(json, 'namaMk'),
      sks: readInt(json, 'sks'),
      semester: readInt(json, 'semester'),
    );
  }
}

class KelasInfo {
  const KelasInfo({
    required this.id,
    required this.namaKelas,
    required this.angkatan,
  });

  final String id;
  final String namaKelas;
  final int angkatan;

  factory KelasInfo.fromJson(JsonMap json) {
    return KelasInfo(
      id: readString(json, 'id'),
      namaKelas: readString(json, 'namaKelas'),
      angkatan: readInt(json, 'angkatan'),
    );
  }

  String get label => '$namaKelas ($angkatan)';
}

class DosenInfo {
  const DosenInfo({
    required this.id,
    required this.username,
    required this.nama,
  });

  final String id;
  final String username;
  final String nama;

  factory DosenInfo.fromJson(JsonMap json) {
    return DosenInfo(
      id: readString(json, 'id'),
      username: readString(json, 'username'),
      nama: readString(json, 'nama'),
    );
  }
}

/// Jadwal kuliah dari `GET /api/jadwal`.
class Jadwal {
  const Jadwal({
    required this.id,
    required this.mataKuliahId,
    required this.kelasId,
    required this.dosenId,
    required this.hari,
    required this.jamMulai,
    required this.jamSelesai,
    required this.ruangan,
    required this.status,
    required this.mataKuliah,
    required this.kelas,
    required this.dosen,
  });

  final String id;
  final String mataKuliahId;
  final String kelasId;
  final String dosenId;
  final String hari;
  final String jamMulai;
  final String jamSelesai;
  final String ruangan;
  final String status;
  final MataKuliahInfo mataKuliah;
  final KelasInfo kelas;
  final DosenInfo dosen;

  factory Jadwal.fromJson(JsonMap json) {
    return Jadwal(
      id: readString(json, 'id'),
      mataKuliahId: readString(json, 'mataKuliahId'),
      kelasId: readString(json, 'kelasId'),
      dosenId: readString(json, 'dosenId'),
      hari: readString(json, 'hari'),
      jamMulai: readString(json, 'jamMulai'),
      jamSelesai: readString(json, 'jamSelesai'),
      ruangan: readString(json, 'ruangan'),
      status: readString(json, 'status'),
      mataKuliah: MataKuliahInfo.fromJson(
        asJsonMap(json['mataKuliah']) ?? const <String, dynamic>{},
      ),
      kelas: KelasInfo.fromJson(
        asJsonMap(json['kelas']) ?? const <String, dynamic>{},
      ),
      dosen: DosenInfo.fromJson(
        asJsonMap(json['dosen']) ?? const <String, dynamic>{},
      ),
    );
  }

  int get sks => mataKuliah.sks;

  String get waktuLabel => '$hari, $jamMulai–$jamSelesai';
}
