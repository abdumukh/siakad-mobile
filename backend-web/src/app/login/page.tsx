"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { Alert, Button, Field, Spinner, TextInput } from "@/components/ui";

interface LoginResponse {
  token: string;
  user: {
    id: string;
    username: string;
    nama: string;
    role: string;
  };
}

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    setLoading(true);
    setError(null);

    try {
      const data = await apiFetch<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          username: formData.get("username"),
          password: formData.get("password"),
        }),
      });

      if (data.user.role === "ADMIN_AKADEMIK") {
        router.replace("/admin");
        return;
      }

      if (data.user.role === "KAPRODI") {
        router.replace("/kaprodi");
        return;
      }

      // Role lain hanya memakai aplikasi mobile.
      await fetch("/api/auth/logout", { method: "POST" });
      setError(
        "Akun ini tidak memiliki akses ke dashboard web. Silakan gunakan aplikasi mobile.",
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-1 bg-canvas">
      {/* Latar belakang gradasi lembut: navy -> biru cerah -> hijau pastel */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-navy via-brand to-fresh-50" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -left-20 size-72 rounded-full bg-brand/20 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -right-20 size-72 rounded-full bg-fresh-50 blur-[120px]"
        />
      </div>

      {/* Kartu login di tengah layar */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-white text-navy font-black text-lg shadow-sm">
              S
            </div>
            <div className="min-w-0">
              <p className="text-lg font-bold tracking-tight text-white">
                SIAKAD Mobile
              </p>
              <p className="text-sm text-white/70">Portal Admin & Kaprodi</p>
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-white p-8 shadow-soft sm:p-10">
            <h2 className="text-2xl font-bold tracking-tight text-navy">
              Masuk ke dashboard
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Gunakan akun Admin Akademik atau Kaprodi Anda.
            </p>

            {error ? (
              <Alert variant="error" className="mt-5">
                {error}
              </Alert>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Field label="Username" htmlFor="username">
                <TextInput
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  placeholder="mis. admin"
                  required
                  disabled={loading}
                />
              </Field>

              <Field label="Password" htmlFor="password">
                <TextInput
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  required
                  disabled={loading}
                />
              </Field>

              <Button
                type="submit"
                size="lg"
                className="w-full rounded-full bg-navy text-white hover:bg-navy-deep"
                disabled={loading}
              >
                {loading ? <Spinner /> : null}
                {loading ? "Memproses..." : "Masuk"}
              </Button>
            </form>

            <div className="mt-6 rounded-xl border border-dashed border-brand/30 bg-brand-50/70 px-4 py-3 text-xs text-navy">
              <p className="font-semibold text-navy">Akun demo (hasil seed)</p>
              <p className="mt-1">
                Admin:{" "}
                <span className="font-mono font-bold text-navy-deep">admin</span>{" "}
                · Kaprodi:{" "}
                <span className="font-mono font-bold text-navy-deep">kaprodi</span>
                · password:{" "}
                <span className="font-mono font-bold text-navy-deep">
                  password123
                </span>
              </p>
            </div>

            <p className="mt-6 text-center text-xs text-slate-500">
              Halaman ini hanya untuk pengguna web. Mahasiswa dan dosen menggunakan
              aplikasi Flutter.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
