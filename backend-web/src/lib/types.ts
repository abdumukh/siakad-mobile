export const ROLES = [
  "ADMIN_AKADEMIK",
  "KAPRODI",
  "DOSEN",
  "DOSEN_WALI",
  "MAHASISWA",
] as const;

export type Role = (typeof ROLES)[number];

export const STATUS_JADWAL = ["DRAFT", "DISETUJUI", "DITOLAK"] as const;

export type StatusJadwal = (typeof STATUS_JADWAL)[number];

export const STATUS_KRS = [
  "DRAFT",
  "DIAJUKAN",
  "DISETUJUI",
  "DITOLAK",
] as const;

export type StatusKrs = (typeof STATUS_KRS)[number];

export const HARI = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
] as const;

export type Hari = (typeof HARI)[number];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function isStatusJadwal(value: unknown): value is StatusJadwal {
  return (
    typeof value === "string" &&
    (STATUS_JADWAL as readonly string[]).includes(value)
  );
}

export function isStatusKrs(value: unknown): value is StatusKrs {
  return (
    typeof value === "string" && (STATUS_KRS as readonly string[]).includes(value)
  );
}

export function isHari(value: unknown): value is Hari {
  return typeof value === "string" && (HARI as readonly string[]).includes(value);
}

export interface KelasDTO {
  id: string;
  namaKelas: string;
  angkatan: number;
  _count?: { mahasiswa: number; jadwal: number };
}

export interface UserDTO {
  id: string;
  username: string;
  nama: string;
  role: Role;
  kelasId: string | null;
  registeredDeviceId: string | null;
  kelas: KelasDTO | null;
}

export interface MataKuliahDTO {
  id: string;
  kodeMk: string;
  namaMk: string;
  sks: number;
  semester: number;
  _count?: { jadwal: number };
}

export interface JadwalDTO {
  id: string;
  hari: string;
  jamMulai: string;
  jamSelesai: string;
  ruangan: string;
  status: StatusJadwal;
  mataKuliahId: string;
  kelasId: string;
  dosenId: string;
  createdAt: string;
  mataKuliah: MataKuliahDTO;
  kelas: KelasDTO;
  dosen: Pick<UserDTO, "id" | "username" | "nama" | "role">;
}

export interface BentrokInfo {
  tipe: "Dosen" | "Ruangan" | "Kelas";
  jadwalId: string;
  keterangan: string;
}
