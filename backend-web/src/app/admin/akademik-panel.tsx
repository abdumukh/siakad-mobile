"use client";

import { useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Spinner,
  TextInput,
} from "@/components/ui";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { KelasDTO, MataKuliahDTO } from "@/lib/types";

export function AkademikPanel({
  mataKuliah,
  kelasList,
  onChanged,
}: {
  mataKuliah: MataKuliahDTO[];
  kelasList: KelasDTO[];
  onChanged: () => Promise<void>;
}) {
  const [submittingMatkul, setSubmittingMatkul] = useState(false);
  const [submittingKelas, setSubmittingKelas] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleCreateMatkul(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    setSubmittingMatkul(true);
    setError(null);
    setSuccess(null);

    try {
      await apiFetch("/api/master/matkul", {
        method: "POST",
        body: JSON.stringify({
          kodeMk: formData.get("kodeMk"),
          namaMk: formData.get("namaMk"),
          sks: Number(formData.get("sks")),
          semester: Number(formData.get("semester")),
        }),
      });

      form.reset();
      setSuccess("Mata kuliah berhasil ditambahkan.");
      await onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmittingMatkul(false);
    }
  }

  async function handleCreateKelas(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    setSubmittingKelas(true);
    setError(null);
    setSuccess(null);

    try {
      await apiFetch("/api/master/kelas", {
        method: "POST",
        body: JSON.stringify({
          namaKelas: formData.get("namaKelas"),
          angkatan: Number(formData.get("angkatan")),
        }),
      });

      form.reset();
      setSuccess("Kelas berhasil ditambahkan.");
      await onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmittingKelas(false);
    }
  }

  async function handleDelete(
    kind: "matkul" | "kelas",
    id: string,
    label: string,
  ) {
    const yakin = window.confirm(`Hapus ${label}? Tindakan ini tidak bisa dibatalkan.`);

    if (!yakin) return;

    const key = `${kind}:${id}`;

    setBusyKey(key);
    setError(null);
    setSuccess(null);

    try {
      await apiFetch(`/api/master/${kind}?id=${id}`, { method: "DELETE" });

      setSuccess(`${label} berhasil dihapus.`);
      await onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {error ? <Alert variant="error">{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      <div className="grid gap-6 xl:grid-cols-2">
        {/* ================= MATA KULIAH ================= */}
        <Card>
          <CardHeader
            title={`Mata Kuliah (${mataKuliah.length})`}
            description="Data kurikulum beserta jumlah jadwal yang memakai mata kuliah ini."
          />

          <form
            onSubmit={handleCreateMatkul}
            className="grid gap-4 border-b border-slate-100 p-5 sm:grid-cols-2"
          >
            <Field label="Kode MK" htmlFor="matkul-kode">
              <TextInput
                id="matkul-kode"
                name="kodeMk"
                placeholder="mis. IF505"
                required
                disabled={submittingMatkul}
                className="uppercase"
              />
            </Field>

            <Field label="Nama MK" htmlFor="matkul-nama">
              <TextInput
                id="matkul-nama"
                name="namaMk"
                placeholder="mis. Mobile Programming"
                required
                disabled={submittingMatkul}
              />
            </Field>

            <Field label="SKS" htmlFor="matkul-sks">
              <TextInput
                id="matkul-sks"
                name="sks"
                type="number"
                min={1}
                max={8}
                defaultValue={3}
                required
                disabled={submittingMatkul}
              />
            </Field>

            <Field label="Semester" htmlFor="matkul-semester">
              <TextInput
                id="matkul-semester"
                name="semester"
                type="number"
                min={1}
                max={14}
                defaultValue={5}
                required
                disabled={submittingMatkul}
              />
            </Field>

            <div className="sm:col-span-2">
              <Button type="submit" disabled={submittingMatkul}>
                {submittingMatkul ? <Spinner /> : null}
                {submittingMatkul ? "Menyimpan..." : "Tambah Mata Kuliah"}
              </Button>
            </div>
          </form>

          {mataKuliah.length === 0 ? (
            <EmptyState title="Belum ada mata kuliah" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-brand-50/50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Kode</th>
                    <th className="px-5 py-3 font-semibold">Nama</th>
                    <th className="px-5 py-3 font-semibold">SKS</th>
                    <th className="px-5 py-3 font-semibold">Smt</th>
                    <th className="px-5 py-3 font-semibold">Jadwal</th>
                    <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {mataKuliah.map((item) => (
                    <tr key={item.id} className="hover:bg-brand-50/40">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-brand">
                        {item.kodeMk}
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {item.namaMk}
                      </td>
                      <td className="px-5 py-3 text-slate-600">{item.sks}</td>
                      <td className="px-5 py-3 text-slate-600">
                        {item.semester}
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {item._count?.jadwal ?? 0}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() =>
                            void handleDelete("matkul", item.id, item.namaMk)
                          }
                          disabled={busyKey === `matkul:${item.id}`}
                        >
                          {busyKey === `matkul:${item.id}` ? <Spinner /> : null}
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

        {/* ================= KELAS ================= */}
        <Card>
          <CardHeader
            title={`Kelas (${kelasList.length})`}
            description="Kelas dipakai untuk mengelompokkan mahasiswa dan jadwal."
          />

          <form
            onSubmit={handleCreateKelas}
            className="grid gap-4 border-b border-slate-100 p-5 sm:grid-cols-2"
          >
            <Field label="Nama Kelas" htmlFor="kelas-nama">
              <TextInput
                id="kelas-nama"
                name="namaKelas"
                placeholder="mis. TI VB"
                required
                disabled={submittingKelas}
                className="uppercase"
              />
            </Field>

            <Field label="Angkatan" htmlFor="kelas-angkatan">
              <TextInput
                id="kelas-angkatan"
                name="angkatan"
                type="number"
                min={2000}
                max={2100}
                defaultValue={2024}
                required
                disabled={submittingKelas}
              />
            </Field>

            <div className="sm:col-span-2">
              <Button type="submit" disabled={submittingKelas}>
                {submittingKelas ? <Spinner /> : null}
                {submittingKelas ? "Menyimpan..." : "Tambah Kelas"}
              </Button>
            </div>
          </form>

          {kelasList.length === 0 ? (
            <EmptyState title="Belum ada kelas" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="bg-brand-50/50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Kelas</th>
                    <th className="px-5 py-3 font-semibold">Angkatan</th>
                    <th className="px-5 py-3 font-semibold">Mhs</th>
                    <th className="px-5 py-3 font-semibold">Jadwal</th>
                    <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {kelasList.map((item) => (
                    <tr key={item.id} className="hover:bg-brand-50/40">
                      <td className="px-5 py-3 font-medium text-slate-900">
                        {item.namaKelas}
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {item.angkatan}
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {item._count?.mahasiswa ?? 0}
                      </td>
                      <td className="px-5 py-3 text-slate-600">
                        {item._count?.jadwal ?? 0}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() =>
                            void handleDelete(
                              "kelas",
                              item.id,
                              `kelas ${item.namaKelas} (${item.angkatan})`,
                            )
                          }
                          disabled={busyKey === `kelas:${item.id}`}
                        >
                          {busyKey === `kelas:${item.id}` ? <Spinner /> : null}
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
    </div>
  );
}
