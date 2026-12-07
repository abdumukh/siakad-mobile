-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN_AKADEMIK', 'KAPRODI', 'DOSEN', 'DOSEN_WALI', 'MAHASISWA');

-- CreateEnum
CREATE TYPE "StatusJadwal" AS ENUM ('DRAFT', 'DISETUJUI', 'DITOLAK');

-- CreateEnum
CREATE TYPE "StatusKrs" AS ENUM ('DRAFT', 'DIAJUKAN', 'DISETUJUI', 'DITOLAK');

-- CreateEnum
CREATE TYPE "StatusHadir" AS ENUM ('HADIR', 'IZIN', 'SAKIT', 'ALPA');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "username" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "registeredDeviceId" TEXT,
    "kelasId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kelas" (
    "id" UUID NOT NULL,
    "namaKelas" TEXT NOT NULL,
    "angkatan" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Kelas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MataKuliah" (
    "id" UUID NOT NULL,
    "kodeMk" TEXT NOT NULL,
    "namaMk" TEXT NOT NULL,
    "sks" INTEGER NOT NULL,
    "semester" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MataKuliah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JadwalKuliah" (
    "id" UUID NOT NULL,
    "mataKuliahId" UUID NOT NULL,
    "kelasId" UUID NOT NULL,
    "dosenId" UUID NOT NULL,
    "hari" TEXT NOT NULL,
    "jamMulai" TEXT NOT NULL,
    "jamSelesai" TEXT NOT NULL,
    "ruangan" TEXT NOT NULL,
    "status" "StatusJadwal" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JadwalKuliah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SesiPresensi" (
    "id" UUID NOT NULL,
    "jadwalId" UUID NOT NULL,
    "tokenDinamis" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "latKampus" DOUBLE PRECISION NOT NULL,
    "lngKampus" DOUBLE PRECISION NOT NULL,
    "radiusMeter" INTEGER NOT NULL DEFAULT 30,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SesiPresensi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogPresensi" (
    "id" UUID NOT NULL,
    "sesiId" UUID NOT NULL,
    "mahasiswaId" UUID NOT NULL,
    "deviceId" TEXT NOT NULL,
    "latMhs" DOUBLE PRECISION NOT NULL,
    "lngMhs" DOUBLE PRECISION NOT NULL,
    "waktuScan" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "StatusHadir" NOT NULL,

    CONSTRAINT "LogPresensi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KrsPengajuan" (
    "id" UUID NOT NULL,
    "mahasiswaId" UUID NOT NULL,
    "dosenWaliId" UUID NOT NULL,
    "semesterAktif" TEXT NOT NULL,
    "status" "StatusKrs" NOT NULL DEFAULT 'DRAFT',
    "catatanWali" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KrsPengajuan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KrsDetail" (
    "id" UUID NOT NULL,
    "krsId" UUID NOT NULL,
    "jadwalId" UUID NOT NULL,

    CONSTRAINT "KrsDetail_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_kelasId_idx" ON "User"("kelasId");

-- CreateIndex
CREATE UNIQUE INDEX "Kelas_namaKelas_angkatan_key" ON "Kelas"("namaKelas", "angkatan");

-- CreateIndex
CREATE UNIQUE INDEX "MataKuliah_kodeMk_key" ON "MataKuliah"("kodeMk");

-- CreateIndex
CREATE INDEX "JadwalKuliah_mataKuliahId_idx" ON "JadwalKuliah"("mataKuliahId");

-- CreateIndex
CREATE INDEX "JadwalKuliah_kelasId_idx" ON "JadwalKuliah"("kelasId");

-- CreateIndex
CREATE INDEX "JadwalKuliah_dosenId_idx" ON "JadwalKuliah"("dosenId");

-- CreateIndex
CREATE INDEX "SesiPresensi_jadwalId_idx" ON "SesiPresensi"("jadwalId");

-- CreateIndex
CREATE INDEX "SesiPresensi_tokenDinamis_idx" ON "SesiPresensi"("tokenDinamis");

-- CreateIndex
CREATE INDEX "LogPresensi_mahasiswaId_idx" ON "LogPresensi"("mahasiswaId");

-- CreateIndex
CREATE INDEX "LogPresensi_waktuScan_idx" ON "LogPresensi"("waktuScan");

-- CreateIndex
CREATE UNIQUE INDEX "LogPresensi_sesiId_mahasiswaId_key" ON "LogPresensi"("sesiId", "mahasiswaId");

-- CreateIndex
CREATE INDEX "KrsPengajuan_dosenWaliId_idx" ON "KrsPengajuan"("dosenWaliId");

-- CreateIndex
CREATE UNIQUE INDEX "KrsPengajuan_mahasiswaId_semesterAktif_key" ON "KrsPengajuan"("mahasiswaId", "semesterAktif");

-- CreateIndex
CREATE INDEX "KrsDetail_jadwalId_idx" ON "KrsDetail"("jadwalId");

-- CreateIndex
CREATE UNIQUE INDEX "KrsDetail_krsId_jadwalId_key" ON "KrsDetail"("krsId", "jadwalId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_kelasId_fkey" FOREIGN KEY ("kelasId") REFERENCES "Kelas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JadwalKuliah" ADD CONSTRAINT "JadwalKuliah_mataKuliahId_fkey" FOREIGN KEY ("mataKuliahId") REFERENCES "MataKuliah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JadwalKuliah" ADD CONSTRAINT "JadwalKuliah_kelasId_fkey" FOREIGN KEY ("kelasId") REFERENCES "Kelas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JadwalKuliah" ADD CONSTRAINT "JadwalKuliah_dosenId_fkey" FOREIGN KEY ("dosenId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SesiPresensi" ADD CONSTRAINT "SesiPresensi_jadwalId_fkey" FOREIGN KEY ("jadwalId") REFERENCES "JadwalKuliah"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogPresensi" ADD CONSTRAINT "LogPresensi_sesiId_fkey" FOREIGN KEY ("sesiId") REFERENCES "SesiPresensi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogPresensi" ADD CONSTRAINT "LogPresensi_mahasiswaId_fkey" FOREIGN KEY ("mahasiswaId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KrsPengajuan" ADD CONSTRAINT "KrsPengajuan_mahasiswaId_fkey" FOREIGN KEY ("mahasiswaId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KrsPengajuan" ADD CONSTRAINT "KrsPengajuan_dosenWaliId_fkey" FOREIGN KEY ("dosenWaliId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KrsDetail" ADD CONSTRAINT "KrsDetail_krsId_fkey" FOREIGN KEY ("krsId") REFERENCES "KrsPengajuan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KrsDetail" ADD CONSTRAINT "KrsDetail_jadwalId_fkey" FOREIGN KEY ("jadwalId") REFERENCES "JadwalKuliah"("id") ON DELETE CASCADE ON UPDATE CASCADE;
