"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Spinner,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { AppIconName } from "@/components/ui";
import { HARI, type JadwalDTO, type UserDTO } from "@/lib/types";

type Tab = "draft" | "riwayat";

function hariIndex(hari: string): number {
  const index = (HARI as readonly string[]).indexOf(hari);

  return index === -1 ? 99 : index;
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-800">{value}</dd>
    </div>
  );
}

export function KaprodiDashboard({ user }: { user: UserDTO }) {
  const [jadwal, setJadwal] = useState<JadwalDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("draft");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await apiFetch<{ jadwal: JadwalDTO[] }>("/api/jadwal");
      setJadwal(result.jadwal);
      setLoadError(null);
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // State hanya diubah setelah await di dalam load, bukan render sinkron.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  function handleReload() {
    setLoading(true);
    setLoadError(null);
    void load();
  }

  const draft = useMemo(
    () =>
      jadwal
        .filter((item) => item.status === "DRAFT")
        .sort(
          (a, b) =>
            hariIndex(a.hari) - hariIndex(b.hari) ||
            a.jamMulai.localeCompare(b.jamMulai),
        ),
    [jadwal],
  );

  const riwayat = useMemo(
    () =>
      jadwal
        .filter((item) => item.status !== "DRAFT")
        .sort(
          (a, b) =>
            hariIndex(a.hari) - hariIndex(b.hari) ||
          a.jamMulai.localeCompare(b.jamMulai),
        ),
    [jadwal],
  );

  const jumlahDisetujui = jadwal.filter(
    (item) => item.status === "DISETUJUI",
  ).length;
  const jumlahDitolak = jadwal.filter(
    (item) => item.status === "DITOLAK",
  ).length;

  const navItems = [
    { id: "draft", label: `Menunggu Persetujuan (${draft.length})`, icon: "calendar" as AppIconName },
    { id: "riwayat", label: `Riwayat Keputusan (${riwayat.length})`, icon: "book" as AppIconName },
  ];

  async function handleApproval(
    item: JadwalDTO,
    status: "DISETUJUI" | "DITOLAK",
  ) {
    if (
      status === "DITOLAK" &&
      !window.confirm(
        `Tolak jadwal ${item.mataKuliah.namaMk} (${item.hari}, ${item.jamMulai}-${item.jamSelesai})?`,
      )
    ) {
      return;
    }

    setBusyId(item.id);
    setError(null);
    setSuccess(null);

    try {
      await apiFetch(`/api/jadwal/${item.id}/approval`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      setSuccess(
        `Jadwal ${item.mataKuliah.namaMk} berhasil ${
          status === "DISETUJUI" ? "disetujui" : "ditolak"
        }.`,
      );
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <DashboardShell
      user={user}
      portal="Panel Kaprodi"
      navItems={navItems}
      active={tab}
      onNavigate={(id: string) => setTab(id as Tab)}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Persetujuan Jadwal Kuliah
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Periksa draf jadwal dari Admin Akademik, lalu setujui atau tolak.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleReload}
          disabled={loading}
        >
          {loading ? <Spinner /> : null}
          Muat ulang
        </Button>
      </div>

      {/* 4 kartu ringkasan: grid responsif, nuansa hijau/biru lembut, ikon lingkaran */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Jadwal"
          value={jadwal.length}
          hint="Seluruh jadwal kuliah"
          accent="brand"
          icon="calendar"
        />
        <StatCard
          label="Menunggu"
          value={draft.length}
          hint="Draft menunggu keputusan"
          accent="draft"
          icon="calendar"
        />
        <StatCard
          label="Disetujui"
          value={jumlahDisetujui}
          hint="Jadwal aktif"
          accent="fresh"
          icon="check-circle"
        />
        <StatCard
          label="Ditolak"
          value={jumlahDitolak}
          hint="Perlu direvisi Admin"
          accent="navy"
          icon="book"
        />
      </div>

      <div className="mt-6 space-y-4">
        {error ? <Alert variant="error">{error}</Alert> : null}
        {success ? <Alert variant="success">{success}</Alert> : null}
        {loadError ? (
          <Alert variant="error" title="Gagal memuat jadwal">
            <div className="space-y-3">
              <p>{loadError}</p>
              <Button variant="secondary" size="sm" onClick={handleReload}>
                Coba lagi
              </Button>
            </div>
          </Alert>
        ) : null}

        {loading && !loadError ? (
          <div className="flex items-center justify-center rounded-2xl border border-line bg-white py-16 text-sm text-slate-500 shadow-card">
            <Spinner className="mr-2 size-5 text-brand" />
            Memuat jadwal...
          </div>
        ) : null}

        {!loading && !loadError && tab === "draft" ? (
          draft.length === 0 ? (
            <Card>
              <EmptyState
                title="Tidak ada jadwal menunggu persetujuan"
                description="Semua draf jadwal sudah ditinjau."
              />
            </Card>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {draft.map((item) => (
                <Card key={item.id}>
                  <div className="flex items-start justify-between gap-3 border-b border-line bg-brand-50/60 px-5 py-4">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-brand">
                        {item.mataKuliah.kodeMk}
                      </p>
                      <h2 className="mt-0.5 truncate text-lg font-bold text-navy">
                        {item.mataKuliah.namaMk}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {item.mataKuliah.sks} SKS · Semester{" "}
                        {item.mataKuliah.semester}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-5 py-4 sm:grid-cols-3">
                    <DetailItem
                      label="Kelas"
                      value={`${item.kelas.namaKelas} (${item.kelas.angkatan})`}
                    />
                    <DetailItem label="Dosen" value={item.dosen.nama} />
                    <DetailItem label="Hari" value={item.hari} />
                    <DetailItem
                      label="Jam"
                      value={`${item.jamMulai}–${item.jamSelesai}`}
                    />
                    <DetailItem label="Ruangan" value={item.ruangan} />
                    <DetailItem
                      label="Status"
                      value="Menunggu persetujuan"
                    />
                  </dl>

                  <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-4">
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => void handleApproval(item, "DITOLAK")}
                      disabled={busyId === item.id}
                    >
                      {busyId === item.id ? <Spinner /> : null}
                      Tolak
                    </Button>
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => void handleApproval(item, "DISETUJUI")}
                      disabled={busyId === item.id}
                    >
                      {busyId === item.id ? <Spinner /> : null}
                      Setujui
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )
        ) : null}

        {!loading && !loadError && tab === "riwayat" ? (
          <Card>
            <CardHeader
              title={`Riwayat Keputusan (${riwayat.length})`}
              description="Jadwal yang sudah disetujui atau ditolak."
            />

            {riwayat.length === 0 ? (
              <EmptyState title="Belum ada riwayat keputusan" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-line bg-brand-50/60 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">
                        Mata Kuliah
                      </th>
                      <th className="px-5 py-3 font-semibold">Kelas</th>
                      <th className="px-5 py-3 font-semibold">Dosen</th>
                      <th className="px-5 py-3 font-semibold">Waktu</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {riwayat.map((item) => (
                      <tr key={item.id} className="hover:bg-brand-50/40">
                        <td className="px-5 py-3">
                          <p className="font-medium text-navy">
                            {item.mataKuliah.namaMk}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.mataKuliah.kodeMk}
                          </p>
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {item.kelas.namaKelas}
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {item.dosen.nama}
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {item.hari}, {item.jamMulai}–{item.jamSelesai}
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={item.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        ) : null}
      </div>
    </DashboardShell>
  );
}
