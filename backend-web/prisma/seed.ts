import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL belum diset. Isi file .env terlebih dahulu.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const DEFAULT_PASSWORD = "password123";

async function main() {
  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  // ----------------------------------------------------------
  // Kelas
  // ----------------------------------------------------------
  const kelasTiVa = await prisma.kelas.upsert({
    where: {
      namaKelas_angkatan: { namaKelas: "TI VA", angkatan: 2024 },
    },
    update: {},
    create: { namaKelas: "TI VA", angkatan: 2024 },
  });

  // ----------------------------------------------------------
  // User (5 peran)
  // ----------------------------------------------------------
  const users = [
    {
      username: "admin",
      nama: "Admin Akademik",
      role: "ADMIN_AKADEMIK" as const,
      kelasId: null,
    },
    {
      username: "kaprodi",
      nama: "Kaprodi Teknik Informatika",
      role: "KAPRODI" as const,
      kelasId: null,
    },
    {
      username: "dosen1",
      nama: "Budi Santoso, M.Kom.",
      role: "DOSEN" as const,
      kelasId: null,
    },
    {
      username: "dosen2",
      nama: "Siti Aminah, M.T.",
      role: "DOSEN" as const,
      kelasId: null,
    },
    {
      username: "dosenwali",
      nama: "Dr. Ahmad Fauzi",
      role: "DOSEN_WALI" as const,
      kelasId: null,
    },
    {
      username: "mahasiswa1",
      nama: "Rizky Pratama",
      role: "MAHASISWA" as const,
      kelasId: kelasTiVa.id,
    },
    {
      username: "mahasiswa2",
      nama: "Nadia Putri",
      role: "MAHASISWA" as const,
      kelasId: kelasTiVa.id,
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { username: user.username },
      update: {
        nama: user.nama,
        role: user.role,
        kelasId: user.kelasId,
        passwordHash,
      },
      create: {
        username: user.username,
        nama: user.nama,
        role: user.role,
        kelasId: user.kelasId,
        passwordHash,
      },
    });
  }

  // ----------------------------------------------------------
  // Mata Kuliah
  // ----------------------------------------------------------
  const mataKuliah = [
    { kodeMk: "IF501", namaMk: "Pemrograman Web Lanjut", sks: 3, semester: 5 },
    { kodeMk: "IF502", namaMk: "Basis Data Terdistribusi", sks: 3, semester: 5 },
    { kodeMk: "IF503", namaMk: "Jaringan Komputer", sks: 3, semester: 5 },
    { kodeMk: "IF504", namaMk: "Kecerdasan Buatan", sks: 3, semester: 5 },
  ];

  for (const mk of mataKuliah) {
    await prisma.mataKuliah.upsert({
      where: { kodeMk: mk.kodeMk },
      update: {
        namaMk: mk.namaMk,
        sks: mk.sks,
        semester: mk.semester,
      },
      create: mk,
    });
  }

  console.log("Seed selesai.");
  console.log(`Kelas     : ${kelasTiVa.namaKelas} (angkatan ${kelasTiVa.angkatan})`);
  console.log(`User      : ${users.length} akun (password default: ${DEFAULT_PASSWORD})`);
  console.log(`MataKuliah: ${mataKuliah.length} mata kuliah`);
  console.log("");
  console.log("Akun:");
  for (const user of users) {
    console.log(`  - ${user.username.padEnd(12)} ${user.role}`);
  }
}

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
