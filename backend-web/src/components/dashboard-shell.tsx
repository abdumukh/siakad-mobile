"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { UserDTO } from "@/lib/types";
import { AppIcon, RoleBadge, Spinner, cn, type AppIconName } from "./ui";

export interface ShellNavItem {
  id: string;
  label: string;
  icon: AppIconName;
  badge?: string | number;
}

function initials(nama: string): string {
  return nama
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function DashboardShell({
  user,
  portal,
  subtitle,
  navItems,
  active,
  onNavigate,
  children,
}: {
  user: UserDTO;
  portal: string;
  subtitle?: string;
  navItems: ShellNavItem[];
  active: string;
  onNavigate: (id: string) => void;
  children: ReactNode;
}) {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [drawerOpen]);

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  function renderNav(handleSelect: (id: string) => void) {
    return (
      <nav className="space-y-1.5" aria-label="Menu utama">
        {navItems.map((item) => {
          const isActive = active === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-left text-sm font-semibold transition",
                isActive
                  ? "bg-white text-navy shadow-soft"
                  : "text-white/70 hover:bg-white/10 hover:text-white",
              )}
            >
              <AppIcon name={item.icon} className="size-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
              {item.badge !== undefined ? (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold",
                    isActive
                      ? "bg-brand-50 text-brand"
                      : "bg-white/15 text-white",
                  )}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    );
  }

  function renderSidebar(handleSelect: (id: string) => void) {
    return (
      <div className="flex h-full flex-col bg-navy px-4 py-6 text-white">
        <div className="flex items-center gap-3 px-2">
          <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-fresh text-lg font-black text-navy shadow-sm">
            S
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold tracking-tight">SIAKAD</p>
            <p className="truncate text-xs text-white/60">{portal}</p>
          </div>
        </div>

        <p className="mt-8 px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/40">
          Menu
        </p>
        <div className="mt-2 flex-1 overflow-y-auto">
          {renderNav(handleSelect)}
        </div>

        <div className="mt-4 rounded-2xl bg-white/10 p-3 ring-1 ring-white/10">
          <div className="flex items-center gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-bold text-white">
              {initials(user.nama)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight text-white">
                {user.nama}
              </p>
              <p className="truncate text-[11px] text-white/60">
                @{user.username}
              </p>
            </div>
          </div>
          <div className="mt-3">
            <RoleBadge role={user.role} />
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/20 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? (
              <Spinner className="size-3.5" />
            ) : (
              <AppIcon name="logout" className="size-3.5" />
            )}
            Keluar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas">
      {/* Sidebar kiri biru navy pada desktop (disembunyikan & jadi drawer di layar kecil) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 lg:block">
        {renderSidebar(onNavigate)}
      </aside>

      {/* Header mobile (warna navy) */}
      <header className="sticky top-0 z-30 bg-navy px-4 py-3 text-white shadow-soft lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-fresh text-sm font-black text-navy">
              S
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight">SIAKAD</p>
              <p className="truncate text-[11px] text-white/60">{portal}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka menu"
            aria-expanded={drawerOpen}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
          >
            <svg
              className="size-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.9}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </header>

      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-navy/50 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-soft">
            {renderSidebar((id) => {
              onNavigate(id);
              setDrawerOpen(false);
            })}
          </div>
        </div>
      ) : null}

      <div className="lg:pl-72">
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
          {subtitle ? (
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-brand">
              {subtitle}
            </p>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
