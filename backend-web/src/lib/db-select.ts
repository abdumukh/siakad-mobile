/**
 * Kolom user yang aman dikirim ke client (tanpa passwordHash).
 * Dipakai bersama oleh API master data dan session server.
 */
export const publicUserSelect = {
  id: true,
  username: true,
  nama: true,
  role: true,
  kelasId: true,
  registeredDeviceId: true,
  kelas: {
    select: {
      id: true,
      namaKelas: true,
      angkatan: true,
    },
  },
} as const;

/** Relasi yang selalu disertakan pada data jadwal kuliah. */
export const jadwalInclude = {
  mataKuliah: {
    select: { id: true, kodeMk: true, namaMk: true, sks: true, semester: true },
  },
  kelas: {
    select: { id: true, namaKelas: true, angkatan: true },
  },
  dosen: {
    select: { id: true, username: true, nama: true, role: true },
  },
} as const;

/** Relasi lengkap KRS (detail jadwal + dosen wali). */
export const krsInclude = {
  dosenWali: {
    select: { id: true, username: true, nama: true, role: true },
  },
  detail: {
    include: {
      jadwal: { include: jadwalInclude },
    },
  },
} as const;

/** KRS + data mahasiswa, dipakai dashboard review dosen wali. */
export const krsReviewInclude = {
  mahasiswa: { select: publicUserSelect },
  ...krsInclude,
} as const;
