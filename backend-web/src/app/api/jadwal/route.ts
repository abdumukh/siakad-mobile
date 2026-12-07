import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { jadwalInclude } from "@/lib/db-select";
import {
  isUuid,
  isValidTime,
  jsonError,
  readJsonObject,
  stringField,
} from "@/lib/http";
import { prisma } from "@/lib/prisma";
import {
  isHari,
  isStatusJadwal,
  type BentrokInfo,
  type StatusJadwal,
} from "@/lib/types";

/** GET /api/jadwal?status=DRAFT&kelasId=... (semua role yang login). */
export async function GET(request: Request) {
  const auth = await requireRole(request);

  if (auth.response) return auth.response;

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");
  const kelasIdParam = searchParams.get("kelasId");
  let statusFilter: StatusJadwal | null = null;

  if (statusParam) {
    if (!isStatusJadwal(statusParam)) {
      return jsonError("Filter status tidak valid.", 400);
    }

    statusFilter = statusParam;
  }

  if (kelasIdParam && !isUuid(kelasIdParam)) {
    return jsonError("Filter kelasId tidak valid.", 400);
  }

  const jadwal = await prisma.jadwalKuliah.findMany({
    where: {
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(kelasIdParam ? { kelasId: kelasIdParam } : {}),
    },
    include: jadwalInclude,
    orderBy: [{ hari: "asc" }, { jamMulai: "asc" }],
  });

  return NextResponse.json({ jadwal });
}

/**
 * POST /api/jadwal (ADMIN_AKADEMIK)
 * Menolak dengan 409 jika bentrok dengan jadwal lain yang statusnya bukan DITOLAK
 * pada hari yang sama, untuk dosen, ruangan, atau kelas yang sama.
 */
export async function POST(request: Request) {
  const auth = await requireRole(request, ["ADMIN_AKADEMIK"]);

  if (auth.response) return auth.response;

  const body = await readJsonObject(request);

  if (!body) {
    return jsonError("Body request harus berupa JSON object.", 400);
  }

  const mataKuliahId = stringField(body, "mataKuliahId");
  const kelasId = stringField(body, "kelasId");
  const dosenId = stringField(body, "dosenId");
  const hari = stringField(body, "hari");
  const jamMulai = stringField(body, "jamMulai");
  const jamSelesai = stringField(body, "jamSelesai");
  const ruangan = stringField(body, "ruangan");
  const statusRaw = body.status === undefined ? "DRAFT" : stringField(body, "status");

  if (
    !mataKuliahId ||
    !kelasId ||
    !dosenId ||
    !hari ||
    !jamMulai ||
    !jamSelesai ||
    !ruangan
  ) {
    return jsonError(
      "Mata kuliah, kelas, dosen, hari, jam, dan ruangan wajib diisi.",
      400,
    );
  }

  if (![mataKuliahId, kelasId, dosenId].every(isUuid)) {
    return jsonError("ID mata kuliah, kelas, atau dosen tidak valid.", 400);
  }

  if (!isHari(hari)) {
    return jsonError("Hari tidak valid.", 400);
  }

  if (!isValidTime(jamMulai) || !isValidTime(jamSelesai)) {
    return jsonError("Format jam harus HH:MM (24 jam).", 400);
  }

  if (jamMulai >= jamSelesai) {
    return jsonError("Jam selesai harus lebih besar dari jam mulai.", 400);
  }

  if (!isStatusJadwal(statusRaw)) {
    return jsonError("Status jadwal tidak valid.", 400);
  }

  const [mataKuliah, kelas, dosen] = await Promise.all([
    prisma.mataKuliah.findUnique({
      where: { id: mataKuliahId },
      select: { id: true },
    }),
    prisma.kelas.findUnique({
      where: { id: kelasId },
      select: { id: true },
    }),
    prisma.user.findUnique({
      where: { id: dosenId },
      select: { id: true, nama: true, role: true },
    }),
  ]);

  if (!mataKuliah) {
    return jsonError("Mata kuliah tidak ditemukan.", 400);
  }

  if (!kelas) {
    return jsonError("Kelas tidak ditemukan.", 400);
  }

  if (!dosen || !(dosen.role === "DOSEN" || dosen.role === "DOSEN_WALI")) {
    return jsonError("Dosen tidak ditemukan atau role bukan DOSEN.", 400);
  }

  // ------------------------------------------------------------
  // Validasi anti-bentrok
  // Overlap: jamMulai < existing.jamSelesai && jamSelesai > existing.jamMulai
  // Bentrok jika dosen, ruangan, ATAU kelas sama pada hari yang sama.
  // ------------------------------------------------------------
  const konflik = await prisma.jadwalKuliah.findMany({
    where: {
      hari,
      status: { not: "DITOLAK" },
      jamMulai: { lt: jamSelesai },
      jamSelesai: { gt: jamMulai },
      OR: [
        { dosenId },
        { kelasId },
        { ruangan: { equals: ruangan, mode: "insensitive" } },
      ],
    },
    include: {
      mataKuliah: { select: { namaMk: true } },
      kelas: { select: { namaKelas: true } },
      dosen: { select: { nama: true } },
    },
  });

  if (konflik.length > 0) {
    const bentrok: BentrokInfo[] = [];
    const seen = new Set<string>();

    for (const existing of konflik) {
      const waktu = `${existing.hari}, ${existing.jamMulai}-${existing.jamSelesai}`;

      const tambah = (tipe: BentrokInfo["tipe"], keterangan: string) => {
        const key = `${tipe}:${existing.id}`;

        if (seen.has(key)) return;

        seen.add(key);
        bentrok.push({ tipe, jadwalId: existing.id, keterangan });
      };

      if (existing.dosenId === dosenId) {
        tambah(
          "Dosen",
          `Dosen ${existing.dosen.nama} sudah mengajar ${existing.mataKuliah.namaMk} (${waktu}).`,
        );
      }

      if (existing.kelasId === kelasId) {
        tambah(
          "Kelas",
          `Kelas ${existing.kelas.namaKelas} sudah memiliki jadwal ${existing.mataKuliah.namaMk} (${waktu}).`,
        );
      }

      if (existing.ruangan.toLowerCase() === ruangan.toLowerCase()) {
        tambah(
          "Ruangan",
          `Ruangan ${existing.ruangan} sudah dipakai ${existing.mataKuliah.namaMk} (${waktu}).`,
        );
      }
    }

    const tipeRingkas = Array.from(new Set(bentrok.map((item) => item.tipe)));

    return jsonError(
      `Jadwal bentrok pada hari ${hari}: ${tipeRingkas.join(", ")}. Periksa rincian bentrok.`,
      409,
      { bentrok },
    );
  }

  const jadwal = await prisma.jadwalKuliah.create({
    data: {
      mataKuliahId,
      kelasId,
      dosenId,
      hari,
      jamMulai,
      jamSelesai,
      ruangan,
      status: statusRaw,
    },
    include: jadwalInclude,
  });

  return NextResponse.json({ jadwal }, { status: 201 });
}
