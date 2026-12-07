"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Select,
  Spinner,
  StatusBadge,
  TextInput,
} from "@/components/ui";
import { ApiError, apiFetch, errorMessage } from "@/lib/api-client";
import {
  HARI,
  STATUS_JADWAL,
  type BentrokInfo,
  type JadwalDTO,
  type KelasDTO,
  type MataKuliahDTO,
  type StatusJadwal,
  type UserDTO,
} from "@/lib/types";

function hariIndex(hari: string): number {
  const index = (HARI as readonly string[]).indexOf(hari);

  return index === -1 ? 99 : index;
}

export function JadwalPanel({
  jadwal,
  mataKuliah,
  kelasList,
  dosenList,
  onChanged,
}: {
  jadwal: JadwalDTO[];
  mataKuliah: MataKuliahDTO[];
  kelasList: KelasDTO[];
  dosenList: UserDTO[];
  onChanged: () => Promise<void>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [bentrok, setBentrok] = useState<BentrokInfo[]>([]);
  const [filterStatus, setFilterStatus] = useState<"ALL" | StatusJadwal>("ALL");
  const [filterKelas, setFilterKelas] = useState<"ALL" | string>("ALL");

  const filtered = useMemo(() => {
    const result = jadwal.filter((item) => {
      if (filterStatus !== "ALL" && item.status !== filterStatus) return false;
      if (filterKelas !== "ALL" && item.kelasId !== filterKelas) return false;

      return true;
    });

    return result.sort(
      (a, b) =>
        hariIndex(a.hari) - hariIndex(b.hari) ||
        a.jamMulai.localeCompare(b.jamMulai),
    );
  }, [jadwal, filterStatus, filterKelas]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    setSubmitting(true);
    setError(null);
    setSuccess(null);
    setBentrok([]);

    try {
      const result = await apiFetch<{ jadwal: JadwalDTO }>("/api/jadwal", {
        method: "POST",
        body: JSON.stringify({
          mataKuliahId: formData.get("mataKuliahId"),
          kelasId: formData.get("kelasId"),
          dosenId: formData.get("dosenId"),
          hari: formData.get("hari"),
          jamMulai: formData.get("jamMulai"),
          jamSelesai: formData.get("jamSelesai"),
          ruangan: formData.get("ruangan"),
        }),
      });

      form.reset();
      setSuccess(
        `Jadwal ${result.jadwal.mataKuliah.namaMk} berhasil ditambahkan sebagai DRAFT.`,
      );
      await onChanged();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setBentrok(
          Array.isArray(err.data.bentrok)
            ? (err.data.bentrok as BentrokInfo[])
            : [],
        );
      }

      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item: JadwalDTO) {
    const yakin = window.confirm(
      `Hapus jadwal ${item.mataKuliah.namaMk} (${item.hari}, ${item.jamMulai}-${item.jamSelesai})?`,
    );

    if (!yakin) return;

    setDeletingId(item.id);
    setError(null);
    setSuccess(null);
    setBentrok([]);

    try {
      await apiFetch(`/api/jadwal/${item.id}`, { method: "DELETE" });
      setSuccess("Jadwal kuliah berhasil dihapus.");
      await onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  const referensiKurang =
    mataKuliah.length === 0 || kelasList.length === 0 || dosenList.length === 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Susun Jadwal Kuliah"
          description="Jadwal baru selalu masuk sebagai DRAFT dan diperiksa otomatis terhadap dosen, ruangan, dan kelas lain pada hari yang sama."
        />

        <form onSubmit={handleCreate} className="space-y-4 p-5">
          {referensiKurang ? (
            <Alert variant="warning" title="Data referensi belum lengkap">
              Pastikan sudah ada minimal satu mata kuliah, satu kelas, dan satu
              akun dosen sebelum menyusun jadwal.
            </Alert>
          ) : null}

          {error && bentrok.length === 0 ? (
            <Alert variant="error">{error}</Alert>
          ) : null}

          {bentrok.length > 0 ? (
            <Alert
              variant="error"
              title="Jadwal bentrok — tidak disimpan"
            >
              <p>{error}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {bentrok.map((item, index) => (
                  <li key={`${item.tipe}-${item.jadwalId}-${index}`}>
                    <span className="font-semibold">{item.tipe}:</span>{" "}
                    {item.keterangan}
                  </li>
                ))}
              </ul>
            </Alert>
          ) : null}

          {success ? <Alert variant="success">{success}</Alert> : null}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Field label="Mata Kuliah" htmlFor="jadwal-matkul">
              <Select
                id="jadwal-matkul"
                name="mataKuliahId"
                defaultValue=""
                required
                disabled={submitting || mataKuliah.length === 0}
              >
                <option value="" disabled>
                  Pilih mata kuliah
                </option>
                {mataKuliah.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.kodeMk} — {item.namaMk} ({item.sks} SKS)
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Kelas" htmlFor="jadwal-kelas">
              <Select
                id="jadwal-kelas"
                name="kelasId"
                defaultValue=""
                required
                disabled={submitting || kelasList.length === 0}
              >
                <option value="" disabled>
                  Pilih kelas
                </option>
                {kelasList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.namaKelas} ({item.angkatan})
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Dosen" htmlFor="jadwal-dosen">
              <Select
                id="jadwal-dosen"
                name="dosenId"
                defaultValue=""
                required
                disabled={submitting || dosenList.length === 0}
              >
                <option value="" disabled>
                  Pilih dosen
                </option>
                {dosenList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nama} ({item.username})
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Hari" htmlFor="jadwal-hari">
              <Select
                id="jadwal-hari"
                name="hari"
                defaultValue="Senin"
                required
                disabled={submitting}
              >
                {HARI.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Jam Mulai" htmlFor="jadwal-mulai">
              <TextInput
                id="jadwal-mulai"
                name="jamMulai"
                type="time"
                defaultValue="08:00"
                required
                disabled={submitting}
              />
            </Field>

            <Field label="Jam Selesai" htmlFor="jadwal-selesai">
              <TextInput
                id="jadwal-selesai"
                name="jamSelesai"
                type="time"
                defaultValue="09:40"
                required
                disabled={submitting}
              />
            </Field>

            <Field label="Ruangan" htmlFor="jadwal-ruangan">
              <TextInput
                id="jadwal-ruangan"
                name="ruangan"
                placeholder="mis. Lab RPL 1"
                required
                disabled={submitting}
              />
            </Field>

            <div className="flex items-end">
              <Button
                type="submit"
                disabled={submitting || referensiKurang}
                className="w-full"
              >
                {submitting ? <Spinner /> : null}
                {submitting ? "Memeriksa..." : "Tambah Jadwal"}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader
          title={`Daftar Jadwal (${filtered.length})`}
          description="Badge menunjukkan status persetujuan Kaprodi."
          action={
            <div className="flex flex-wrap gap-2">
              <Select
                value={filterStatus}
                onChange={(event) =>
                  setFilterStatus(event.target.value as "ALL" | StatusJadwal)
                }
                className="w-40"
                aria-label="Filter status"
              >
                <option value="ALL">Semua status</option>
                {STATUS_JADWAL.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>

              <Select
                value={filterKelas}
                onChange={(event) => setFilterKelas(event.target.value)}
                className="w-44"
                aria-label="Filter kelas"
              >
                <option value="ALL">Semua kelas</option>
                {kelasList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.namaKelas} ({item.angkatan})
                  </option>
                ))}
              </Select>
            </div>
          }
        />

        {filtered.length === 0 ? (
          <EmptyState
            title="Belum ada jadwal"
            description="Tambahkan jadwal melalui form di atas."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="border-b border-line/70 bg-brand-50/50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Hari & Jam</th>
                  <th className="px-5 py-3 font-semibold">Mata Kuliah</th>
                  <th className="px-5 py-3 font-semibold">Kelas</th>
                  <th className="px-5 py-3 font-semibold">Dosen</th>
                  <th className="px-5 py-3 font-semibold">Ruangan</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-brand-50/40">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{item.hari}</p>
                      <p className="font-mono text-xs text-slate-500">
                        {item.jamMulai}–{item.jamSelesai}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">
                        {item.mataKuliah.namaMk}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.mataKuliah.kodeMk} · {item.mataKuliah.sks} SKS · Smt{" "}
                        {item.mataKuliah.semester}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {item.kelas.namaKelas}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {item.dosen.nama}
                    </td>
                    <td className="px-5 py-3 text-slate-600">{item.ruangan}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        onClick={() => void handleDelete(item)}
                        disabled={deletingId === item.id}
                      >
                        {deletingId === item.id ? <Spinner /> : null}
                        Hapus
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
