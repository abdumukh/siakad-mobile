"use client";

import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";
import type { Role, StatusJadwal } from "@/lib/types";

export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

export function initials(nama: string): string {
  return nama
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

// ============================================================
// Icons
// ============================================================

export type AppIconName = "users" | "book" | "calendar" | "check-circle" | "logout";

export function AppIcon({
  name,
  className,
}: {
  name: AppIconName;
  className?: string;
}) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24",
    "aria-hidden": true,
  };

  const icons: Record<string, ReactNode> = {
    users: (
      <svg {...common} className={cn("size-5 shrink-0", className)}>
        <path d="M16 19v-1.5a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4V19" />
        <circle cx="9" cy="7" r="3.5" />
        <path d="M17 11a3 3 0 1 0 0-6" />
        <path d="M22 19v-1.2a3.5 3.5 0 0 0-2.6-3.4" />
      </svg>
    ),
    book: (
      <svg {...common} className={cn("size-5 shrink-0", className)}>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 1 4 20.5z" />
        <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5z" />
      </svg>
    ),
    calendar: (
      <svg {...common} className={cn("size-5 shrink-0", className)}>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M16 2v4M8 2v4M4 10h18" />
      </svg>
    ),
    "check-circle": (
      <svg {...common} className={cn("size-5 shrink-0", className)}>
        <circle cx="12" cy="12" r="10" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
    logout: (
      <svg {...common} className={cn("size-5 shrink-0", className)}>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <polyline points="16 17 21 12 16 7" />
        <line x1="21" y1="12" x2="9" y2="12" />
      </svg>
    ),
  };

  return icons[name] ?? null;
}

// ============================================================
// Card & layout
// ============================================================

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-line bg-white shadow-card",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-tight text-navy">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

// ============================================================
// Button
// ============================================================

const buttonVariants = {
  primary:
    "bg-navy text-white shadow-sm hover:bg-navy-deep focus-visible:outline-navy focus-visible:outline-2 focus-visible:outline-offset-2",
  secondary:
    "border border-line bg-white text-slate-700 shadow-sm hover:bg-brand-50 focus-visible:outline-brand focus-visible:outline-2 focus-visible:outline-offset-2",
  danger:
    "bg-rose-600 text-white shadow-sm hover:bg-rose-700 focus-visible:outline-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2",
  success:
    "bg-fresh text-white shadow-sm hover:bg-fresh-dark focus-visible:outline-fresh-dark focus-visible:outline-2 focus-visible:outline-offset-2",
  ghost:
    "text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-slate-400",
} as const;

const buttonSizes = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  lg: "px-5 py-2.5 text-sm",
} as const;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof buttonVariants;
  size?: keyof typeof buttonSizes;
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    />
  );
}

// ============================================================
// Form controls
// ============================================================

const controlClass =
  "w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-slate-100 disabled:text-slate-500";

export function TextInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClass, className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(controlClass, className)} {...props}>
      {children}
    </select>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-sm font-medium text-navy"
      >
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

// ============================================================
// Badge & alert
// ============================================================

const statusStyles: Record<StatusJadwal, string> = {
  DRAFT: "bg-draft/20 border-draft/30 text-amber-800 ring-1 ring-inset ring-draft/40",
  DISETUJUI: "bg-fresh-50 border-fresh/30 text-fresh-dark ring-1 ring-inset ring-fresh/40",
  DITOLAK: "bg-navy/10 border-navy/20 text-navy ring-1 ring-inset ring-navy/40",
};

export function StatusBadge({ status }: { status: StatusJadwal }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        statusStyles[status],
      )}
    >
      {status}
    </span>
  );
}

const roleStyles: Record<Role, string> = {
  ADMIN_AKADEMIK: "bg-brand-50 text-brand ring-1 ring-inset ring-brand/40",
  KAPRODI: "bg-fresh-50 text-fresh-dark ring-1 ring-inset ring-fresh/40",
  DOSEN: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
  DOSEN_WALI: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
  MAHASISWA: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
};

const roleLabels: Record<Role, string> = {
  ADMIN_AKADEMIK: "Admin Akademik",
  KAPRODI: "Kaprodi",
  DOSEN: "Dosen",
  DOSEN_WALI: "Dosen Wali",
  MAHASISWA: "Mahasiswa",
};

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        roleStyles[role],
      )}
    >
      {roleLabels[role]}
    </span>
  );
}

const alertStyles = {
  error: "border-rose-200 bg-rose-50 text-rose-800",
  success: "border-fresh/30 bg-fresh-50 text-fresh-dark",
  warning: "border-draft/30 bg-draft/20 text-amber-800",
  info: "border-brand/30 bg-brand-50 text-brand",
} as const;

export function Alert({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: keyof typeof alertStyles;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-xl border px-4 py-3 text-sm",
        alertStyles[variant],
        className,
      )}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? (
        <div className={title ? "mt-1" : ""}>{children}</div>
      ) : null}
    </div>
  );
}

// ============================================================
// Dashboard cards
// ============================================================

const statVariants: Record<
  "brand" | "fresh" | "draft" | "navy",
  {
    card: string;
    icon: string;
    label: string;
    value: string;
    hint: string;
    fallbackIcon: AppIconName;
  }
> = {
  brand: {
    card: "border-brand/25 bg-brand-50",
    icon: "bg-brand text-white",
    label: "text-navy/70",
    value: "text-navy",
    hint: "text-navy/60",
    fallbackIcon: "users",
  },
  fresh: {
    card: "border-fresh/30 bg-fresh-50",
    icon: "bg-fresh text-white",
    label: "text-fresh-dark/80",
    value: "text-fresh-dark",
    hint: "text-fresh-dark/70",
    fallbackIcon: "check-circle",
  },
  draft: {
    card: "border-draft/40 bg-draft/20",
    icon: "bg-draft text-navy",
    label: "text-amber-800/80",
    value: "text-amber-800",
    hint: "text-amber-800/70",
    fallbackIcon: "calendar",
  },
  navy: {
    card: "border-navy/20 bg-navy/10",
    icon: "bg-navy text-white",
    label: "text-navy/70",
    value: "text-navy",
    hint: "text-navy/60",
    fallbackIcon: "book",
  },
};

export function StatCard({
  label,
  value,
  hint,
  accent = "brand",
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: keyof typeof statVariants;
  icon?: AppIconName;
}) {
  const style = statVariants[accent];

  return (
    <div
      className={cn(
        "flex items-start gap-4 rounded-2xl border p-5 shadow-card",
        style.card,
      )}
    >
      <div
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-full shadow-sm",
          style.icon,
        )}
      >
        <AppIcon name={icon ?? style.fallbackIcon} />
      </div>
      <div className="min-w-0">
        <p
          className={cn(
            "text-xs font-semibold uppercase tracking-wide",
            style.label,
          )}
        >
          {label}
        </p>
        <p className={cn("mt-1 text-2xl font-bold leading-none", style.value)}>
          {value}
        </p>
        {hint ? (
          <p className={cn("mt-1.5 text-xs", style.hint)}>{hint}</p>
        ) : null}
      </div>
    </div>
  );
}

// ============================================================
// Misc
// ============================================================

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={cn("size-4 animate-spin", className)}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}

export function EmptyState({
  title,
  description,
  icon,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      {icon ? <div className="text-slate-300">{icon}</div> : null}
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {description ? (
        <p className="max-w-sm text-sm text-slate-500">{description}</p>
      ) : null}
    </div>
  );
}

export function PageLoader({ label }: { label: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <div className="flex items-center gap-3 rounded-2xl border border-line bg-white px-5 py-4 text-sm text-slate-600 shadow-card">
        <Spinner className="size-5 text-brand" />
        {label}
      </div>
    </div>
  );
}
