"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import {
  Alert,
  Button,
  Spinner,
  StatCard,
} from "@/components/ui";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { AppIconName } from "@/components/ui";
import type {
  JadwalDTO,
  KelasDTO,
  MataKuliahDTO,
  UserDTO,
} from "@/lib/types";
import { AkademikPanel } from "./akademik-panel";
import { JadwalPanel } from "./jadwal-panel";
import { UsersPanel } from "./users-panel";

type Tab = "users" | "akademik" | "jadwal";

const tabs: Array<{ id: Tab; label: string; icon: AppIconName }> = [
  { id: "users", label: "Kelola User", icon: "users" },
  { id: "akademik", label: "Mata Kuliah & Kelas", icon: "book" },
  { id: "jadwal", label: "Susun Jadwal", icon: "calendar" },
];

export function AdminDashboard({ user }: { user: UserDTO }) {
  const [tab, setTab] = useState<Tab>("users");
  const [users, setUsers] = useState<UserDTO[]>([]);
  const [kelasList, setKelasList] = useState<KelasDTO[]>([]);
  const [mataKuliah, setMataKuliah] = useState<MataKuliahDTO[]>([]);
  const [jadwal, setJadwal] = useState<JadwalDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [usersRes, matkulRes, kelasRes, jadwalRes] = await Promise.all([
        apiFetch<{ users: UserDTO[] }>("/api/master/users"),
        apiFetch<{ mataKuliah: MataKuliahDTO[] }>("/api/master/matkul"),
        apiFetch<{ kelas: KelasDTO[] }>("/api/master/kelas"),
        apiFetch<{ jadwal: JadwalDTO[] }>("/api/jadwal"),
      ]);

      setUsers(usersRes.users);
      setMataKuliah(matkulRes.mataKuliah);
      setKelasList(kelasRes.kelas);
      setJadwal(jadwalRes.jadwal);
      setLoadError(null);
    } catch (error) {
      setLoadError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // State hanya diubah setelah await di dalam loadAll, bukan render sinkron.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAll();
  }, [loadAll]);

  function handleReload() {
    setLoading(true);
    setLoadError(null);
    void loadAll();
  }

  const dosenList = useMemo(
    () => users.filter((item) => item.role === "DOSEN" || item.role === "DOSEN_WALI"),
    [users],
  );

  const jumlahMahasiswa = useMemo(
    () => users.filter((item) => item.role === "MAHASISWA").length,
    [users],
  );

  const jumlahDraft = useMemo(
    () => jadwal.filter((item) => item.status === "DRAFT").length,
    [jadwal],
  );

  return (
    <DashboardShell
      user={user}
      portal="Panel Admin Akademik"
      navItems={tabs}
      active={tab}
      onNavigate={(id: string) => setTab(id as Tab)}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy">
            Dashboard Admin Akademik
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola master data dan susun jadwal kuliah bebas bentrok.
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
          label="Total User"
          value={users.length}
          hint={`${jumlahMahasiswa} mahasiswa terdaftar`}
          accent="brand"
          icon="users"
        />
        <StatCard
          label="Mata Kuliah"
          value={mataKuliah.length}
          hint="Kurikulum aktif"
          accent="navy"
          icon="book"
        />
        <StatCard
          label="Kelas"
          value={kelasList.length}
          hint="Kelas perkuliahan"
          accent="brand"
          icon="calendar"
        />
        <StatCard
          label="Jadwal DRAFT"
          value={jumlahDraft}
          hint="Menunggu persetujuan Kaprodi"
          accent="draft"
          icon="calendar"
        />
      </div>

      <div className="mt-6">
        {loadError ? (
          <Alert variant="error" title="Gagal memuat data">
            <div className="space-y-3">
              <p>{loadError}</p>
              <Button variant="secondary" size="sm" onClick={handleReload}>
                Coba lagi
              </Button>
            </div>
          </Alert>
        ) : null}

        {!loadError && loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-line bg-white py-16 text-sm text-slate-500 shadow-card">
            <Spinner className="mr-2 size-5 text-brand" />
            Memuat data...
          </div>
        ) : null}

        {!loadError && !loading ? (
          <>
            {tab === "users" ? (
              <UsersPanel
                users={users}
                kelasList={kelasList}
                onChanged={loadAll}
              />
            ) : null}

            {tab === "akademik" ? (
              <AkademikPanel
                mataKuliah={mataKuliah}
                kelasList={kelasList}
                onChanged={loadAll}
              />
            ) : null}

            {tab === "jadwal" ? (
              <JadwalPanel
                jadwal={jadwal}
                mataKuliah={mataKuliah}
                kelasList={kelasList}
                dosenList={dosenList}
                onChanged={loadAll}
              />
            ) : null}
          </>
        ) : null}
      </div>
    </DashboardShell>
  );
}
