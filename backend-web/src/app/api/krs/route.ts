import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { jadwalInclude, krsInclude } from "@/lib/db-select";
import { isUuid, jsonError, readJsonObject, stringField } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import type { StatusKrs } from "@/lib/types";

interface BentrokKrs {
  jadwalId1: string;
  jadwalId2: string;
  keterangan: string;
}

function stringArrayField(
  body: Record<string, unknown>,
  key: string,
): string[] | null {
  const value = body[key];

  if (!Array.isArray(value)) return null;

  const result: string[] = [];

  for (const item of value) {
    if (typeof item !== "string" || item.trim() === "") return null;

    result.push(item.trim());
  }

  return result;
}

/**
 * GET /api/krs (MAHASISWA)
 * Jadwal DISETUJUI untuk kelas mahasiswa + seluruh pengajuan KRS miliknya.
 */
export async function GET(request: Request) {
  const auth = await requireRole(request, ["MAHASISWA"]);

  if (auth.response) return auth.response;

  const mahasiswa = await prisma.user.findUnique({
    where: { id: auth.user.userId },
    select: { id: true, kelasId: true },
  });

  if (!mahasiswa) {
    return jsonError("Akun tidak ditemukan.", 401);
  }

  const [jadwal, krs] = await Promise.all([
    mahasiswa.kelasId
      ? prisma.jadwalKuliah.findMany({
          where: { status: "DISETUJUI", kelasId: mahasiswa.kelasId },
          include: jadwalInclude,
          orderBy: [{ hari: "asc" }, { jamMulai: "asc" }],
        })
      : Promise.resolve([]),
    prisma.krsPengajuan.findMany({
      where: { mahasiswaId: mahasiswa.id },
      include: krsInclude,
      orderBy: { semesterAktif: "desc" },
    }),
  ]);

  return NextResponse.json({ jadwal, krs });
}

/**
 * POST /api/krs (MAHASISWA)
 * Simpan / perbarui KRS. Status DIAJUKAN jika submit=true, selain itu DRAFT.
 */
export async function POST(request: Request) {
  const auth = await requireRole(request, ["MAHASISWA"]);

  if (auth.response) return auth.response;

  const body = await readJsonObject(request);

  if (!body) {
    return jsonError("Body request harus berupa JSON object.", 400);
  }

  const semesterAktif = stringField(body, "semesterAktif");
  const dosenWaliId = stringField(body, "dosenWaliId");
  const jadwalIds = stringArrayField(body, "jadwalIds");
  const submit = body.submit === true;

  if (!semesterAktif || !dosenWaliId || !jadwalIds) {
    return jsonError(
      "semesterAktif, dosenWaliId, dan jadwalIds wajib diisi.",
      400,
    );
  }

  if (!isUuid(dosenWaliId)) {
    return jsonError("ID dosen wali tidak valid.", 400);
  }

  if (jadwalIds.length === 0) {
    return jsonError("Pilih minimal satu jadwal mata kuliah.", 400);
  }

  if (jadwalIds.some((id) => !isUuid(id))) {
    return jsonError("Terdapat ID jadwal yang tidak valid.", 400);
  }

  const uniqueJadwalIds = Array.from(new Set(jadwalIds));

  if (uniqueJadwalIds.length !== jadwalIds.length) {
    return jsonError("Terdapat jadwal yang dipilih lebih dari sekali.", 400);
  }

  const [mahasiswa, dosenWali] = await Promise.all([
    prisma.user.findUnique({
      where: { id: auth.user.userId },
      select: { id: true, kelasId: true },
    }),
    prisma.user.findUnique({
      where: { id: dosenWaliId },
      select: { id: true, role: true },
    }),
  ]);

  if (!mahasiswa) {
    return jsonError("Akun tidak ditemukan.", 401);
  }

  if (!mahasiswa.kelasId) {
    return jsonError(
      "Anda belum terdaftar pada kelas mana pun, sehingga belum dapat mengisi KRS.",
      400,
    );
  }

  if (!dosenWali || dosenWali.role !== "DOSEN_WALI") {
    return jsonError("Dosen wali tidak ditemukan.", 400);
  }

  const jadwalList = await prisma.jadwalKuliah.findMany({
    where: { id: { in: uniqueJadwalIds } },
    include: jadwalInclude,
  });

  if (jadwalList.length !== uniqueJadwalIds.length) {
    return jsonError("Beberapa jadwal yang dipilih tidak ditemukan.", 400);
  }

  const tidakDisetujui = jadwalList.filter(
    (item) => item.status !== "DISETUJUI",
  );

  if (tidakDisetujui.length > 0) {
    return jsonError("Hanya jadwal berstatus DISETUJUI yang dapat diambil.", 400, {
      jadwalIds: tidakDisetujui.map((item) => item.id),
    });
  }

  const bukanKelas = jadwalList.filter(
    (item) => item.kelasId !== mahasiswa.kelasId,
  );

  if (bukanKelas.length > 0) {
    return jsonError(
      "Terdapat jadwal yang bukan untuk kelas Anda.",
      403,
      { jadwalIds: bukanKelas.map((item) => item.id) },
    );
  }

  // Validasi bentrok antar jadwal yang dipilih (hari sama + jam beririsan).
  const bentrok: BentrokKrs[] = [];

  for (let i = 0; i < jadwalList.length; i += 1) {
    for (let j = i + 1; j < jadwalList.length; j += 1) {
      const a = jadwalList[i];
      const b = jadwalList[j];

      if (a.hari !== b.hari) continue;
      if (!(a.jamMulai < b.jamSelesai && a.jamSelesai > b.jamMulai)) continue;

      bentrok.push({
        jadwalId1: a.id,
        jadwalId2: b.id,
        keterangan:
          `${a.mataKuliah.kodeMk} ${a.mataKuliah.namaMk} ` +
          `(${a.hari}, ${a.jamMulai}-${a.jamSelesai}) bentrok dengan ` +
          `${b.mataKuliah.kodeMk} ${b.mataKuliah.namaMk} ` +
          `(${b.hari}, ${b.jamMulai}-${b.jamSelesai}).`,
      });
    }
  }

  if (bentrok.length > 0) {
    return jsonError(
      "Jadwal yang dipilih saling bentrok pada hari dan jam yang sama.",
      409,
      { bentrok },
    );
  }

  const existing = await prisma.krsPengajuan.findUnique({
    where: {
      mahasiswaId_semesterAktif: {
        mahasiswaId: mahasiswa.id,
        semesterAktif,
      },
    },
    select: { id: true, status: true },
  });

  if (existing?.status === "DISETUJUI") {
    return jsonError(
      "KRS pada semester ini sudah disetujui dan tidak dapat diubah.",
      400,
    );
  }

  const status: StatusKrs = submit ? "DIAJUKAN" : "DRAFT";

  const krs = await prisma.$transaction(async (tx) => {
    const saved = await tx.krsPengajuan.upsert({
      where: {
        mahasiswaId_semesterAktif: {
          mahasiswaId: mahasiswa.id,
          semesterAktif,
        },
      },
      create: {
        mahasiswaId: mahasiswa.id,
        dosenWaliId,
        semesterAktif,
        status,
      },
      update: {
        dosenWaliId,
        status,
        catatanWali: null,
      },
      select: { id: true },
    });

    await tx.krsDetail.deleteMany({ where: { krsId: saved.id } });

    await tx.krsDetail.createMany({
      data: uniqueJadwalIds.map((jadwalId) => ({
        krsId: saved.id,
        jadwalId,
      })),
    });

    return tx.krsPengajuan.findUniqueOrThrow({
      where: { id: saved.id },
      include: krsInclude,
    });
  });

  return NextResponse.json(
    {
      message: submit
        ? "KRS berhasil diajukan ke dosen wali."
        : "KRS berhasil disimpan sebagai draft.",
      krs,
    },
    { status: existing ? 200 : 201 },
  );
}
