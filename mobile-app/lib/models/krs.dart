import 'jadwal.dart';
import 'json_utils.dart';

class DosenWaliInfo {
  const DosenWaliInfo({
    required this.id,
    required this.username,
    required this.nama,
  });

  final String id;
  final String username;
  final String nama;

  factory DosenWaliInfo.fromJson(JsonMap json) {
    return DosenWaliInfo(
      id: readString(json, 'id'),
      username: readString(json, 'username'),
      nama: readString(json, 'nama'),
    );
  }

  String get label => '$nama (@$username)';
}

class KrsDetail {
  const KrsDetail({required this.id, required this.jadwal});

  final String id;
  final Jadwal jadwal;

  factory KrsDetail.fromJson(JsonMap json) {
    return KrsDetail(
      id: readString(json, 'id'),
      jadwal: Jadwal.fromJson(
        asJsonMap(json['jadwal']) ?? const <String, dynamic>{},
      ),
    );
  }
}

/// Pengajuan KRS mahasiswa (`GET /api/krs`, `GET /api/krs/review`).
class KrsPengajuan {
  const KrsPengajuan({
    required this.id,
    required this.semesterAktif,
    required this.status,
    required this.detail,
    this.dosenWaliId,
    this.catatanWali,
    this.dosenWaliNama,
    this.mahasiswaNama,
    this.mahasiswaUsername,
    this.kelasLabel,
  });

  final String id;
  final String semesterAktif;
  final String status;
  final String? dosenWaliId;
  final String? catatanWali;
  final String? dosenWaliNama;
  final String? mahasiswaNama;
  final String? mahasiswaUsername;
  final String? kelasLabel;
  final List<KrsDetail> detail;

  factory KrsPengajuan.fromJson(JsonMap json) {
    final dosenWali = asJsonMap(json['dosenWali']);
    final mahasiswa = asJsonMap(json['mahasiswa']);
    final kelas = mahasiswa == null ? null : asJsonMap(mahasiswa['kelas']);

    return KrsPengajuan(
      id: readString(json, 'id'),
      semesterAktif: readString(json, 'semesterAktif'),
      status: readString(json, 'status', fallback: 'DRAFT'),
      dosenWaliId: readNullableString(json, 'dosenWaliId'),
      catatanWali: readNullableString(json, 'catatanWali'),
      dosenWaliNama: dosenWali == null ? null : readString(dosenWali, 'nama'),
      mahasiswaNama: mahasiswa == null ? null : readString(mahasiswa, 'nama'),
      mahasiswaUsername: mahasiswa == null
          ? null
          : readString(mahasiswa, 'username'),
      kelasLabel: kelas == null
          ? null
          : '${readString(kelas, 'namaKelas')} (${readInt(kelas, 'angkatan')})',
      detail: asJsonMapList(json['detail']).map(KrsDetail.fromJson).toList(),
    );
  }

  int get totalSks => detail.fold(0, (total, item) => total + item.jadwal.sks);

  bool get canEdit => status != 'DISETUJUI';

  bool get isSubmitted => status == 'DIAJUKAN';
}
