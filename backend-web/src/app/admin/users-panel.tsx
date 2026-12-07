"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  RoleBadge,
  Select,
  Spinner,
  TextInput,
} from "@/components/ui";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { ROLES, type KelasDTO, type Role, type UserDTO } from "@/lib/types";

const roleOptions: Array<{ value: Role; label: string }> = [
  { value: "ADMIN_AKADEMIK", label: "Admin Akademik" },
  { value: "KAPRODI", label: "Kaprodi" },
  { value: "DOSEN", label: "Dosen" },
  { value: "DOSEN_WALI", label: "Dosen Wali" },
  { value: "MAHASISWA", label: "Mahasiswa" },
];

export function UsersPanel({
  users,
  kelasList,
  onChanged,
}: {
  users: UserDTO[];
  kelasList: KelasDTO[];
  onChanged: () => Promise<void>;
}) {
  const [roleFilter, setRoleFilter] = useState<"ALL" | Role>("ALL");
  const [newRole, setNewRole] = useState<Role>("MAHASISWA");
  const [submitting, setSubmitting] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      roleFilter === "ALL"
        ? users
        : users.filter((item) => item.role === roleFilter),
    [users, roleFilter],
  );

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await apiFetch("/api/master/users", {
        method: "POST",
        body: JSON.stringify({
          username: formData.get("username"),
          nama: formData.get("nama"),
          password: formData.get("password"),
          role: formData.get("role"),
          kelasId:
            newRole === "MAHASISWA" ? formData.get("kelasId") || null : null,
        }),
      });

      form.reset();
      setNewRole("MAHASISWA");
      setSuccess("User baru berhasil ditambahkan.");
      await onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetDevice(target: UserDTO) {
    const yakin = window.confirm(
      `Reset Device ID milik ${target.nama} (${target.username})? Mahasiswa akan bisa login dari perangkat baru.`,
    );

    if (!yakin) return;

    setResettingId(target.id);
    setError(null);
    setSuccess(null);

    try {
      await apiFetch(`/api/master/users/${target.id}/reset-device`, {
        method: "PATCH",
      });

      setSuccess(`Device ID ${target.nama} berhasil direset.`);
      await onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setResettingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Tambah User"
          description="Password di-hash dengan bcrypt sebelum disimpan. Device ID mahasiswa terikat otomatis saat login pertama di mobile."
        />

        <form onSubmit={handleCreate} className="space-y-4 p-5">
          {error ? <Alert variant="error">{error}</Alert> : null}
          {success ? <Alert variant="success">{success}</Alert> : null}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Field label="Username" htmlFor="user-username">
              <TextInput
                id="user-username"
                name="username"
                placeholder="mis. mahasiswa3"
                autoComplete="off"
                required
                disabled={submitting}
              />
            </Field>

            <Field label="Nama Lengkap" htmlFor="user-nama">
              <TextInput
                id="user-nama"
                name="nama"
                placeholder="mis. Andi Wijaya"
                required
                disabled={submitting}
              />
            </Field>

            <Field label="Password" htmlFor="user-password" hint="Minimal 6 karakter.">
              <TextInput
                id="user-password"
                name="password"
                type="password"
                placeholder="••••••••"
                autoComplete="new-password"
                minLength={6}
                required
                disabled={submitting}
              />
            </Field>

            <Field label="Role" htmlFor="user-role">
              <Select
                id="user-role"
                name="role"
                value={newRole}
                onChange={(event) => setNewRole(event.target.value as Role)}
                disabled={submitting}
              >
                {roleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>

            {newRole === "MAHASISWA" ? (
              <Field label="Kelas" htmlFor="user-kelas">
                <Select
                  id="user-kelas"
                  name="kelasId"
                  defaultValue=""
                  disabled={submitting}
                >
                  <option value="">Belum ditentukan</option>
                  {kelasList.map((kelas) => (
                    <option key={kelas.id} value={kelas.id}>
                      {kelas.namaKelas} ({kelas.angkatan})
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}

            <div className="flex items-end">
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? <Spinner /> : null}
                {submitting ? "Menyimpan..." : "Tambah User"}
              </Button>
            </div>
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader
          title={`Daftar User (${filtered.length})`}
          description="Reset Device ID hanya untuk mahasiswa yang mengganti perangkat."
          action={
            <Select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value as "ALL" | Role)
              }
              className="w-44"
              aria-label="Filter role"
            >
              <option value="ALL">Semua role</option>
              {roleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          }
        />

        {filtered.length === 0 ? (
          <EmptyState
            title="Belum ada user"
            description="Tambahkan user melalui form di atas."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line/70 bg-brand-50/50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">User</th>
                  <th className="px-5 py-3 font-semibold">Role</th>
                  <th className="px-5 py-3 font-semibold">Kelas</th>
                  <th className="px-5 py-3 font-semibold">Device ID</th>
                  <th className="px-5 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((item) => (
                  <tr key={item.id} className="align-middle hover:bg-brand-50/40">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{item.nama}</p>
                      <p className="text-xs text-slate-500">@{item.username}</p>
                    </td>
                    <td className="px-5 py-3">
                      <RoleBadge role={item.role} />
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {item.kelas
                        ? `${item.kelas.namaKelas} (${item.kelas.angkatan})`
                        : "—"}
                    </td>
                    <td className="px-5 py-3">
                      {item.registeredDeviceId ? (
                        <span
                          className="inline-block max-w-[160px] truncate rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600"
                          title={item.registeredDeviceId}
                        >
                          {item.registeredDeviceId}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Belum terikat
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {item.role === "MAHASISWA" ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleResetDevice(item)}
                          disabled={resettingId === item.id}
                        >
                          {resettingId === item.id ? <Spinner /> : null}
                          Reset Device ID
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="text-xs text-slate-500">
        Total role tersedia: {ROLES.length}. Gunakan filter untuk melihat role
        tertentu.
      </p>
    </div>
  );
}
