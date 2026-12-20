import Link from "next/link";
import type { ReactNode } from "react";
import type { Availability } from "@/lib/catalog";
import { formatDay } from "@/lib/dates";

export function PageTitle({ children, back }: { children: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-4">
      {back && (
        <Link href={back.href} className="mb-1 inline-block text-sm text-stone-500 no-underline hover:text-stone-800">
          ← {back.label}
        </Link>
      )}
      <h1 className="text-2xl font-bold tracking-tight text-stone-900">{children}</h1>
    </div>
  );
}

export function AvailabilityBadge({ a }: { a: Availability | undefined }) {
  if (!a || a.total === 0) return <span className="badge bg-stone-100 text-stone-600">Sem exemplares</span>;
  if (a.available > 0) {
    return (
      <span className="badge bg-emerald-100 text-emerald-800">
        {a.available} de {a.total} {a.total === 1 ? "disponível" : "disponíveis"}
      </span>
    );
  }
  return (
    <span className="badge bg-amber-100 text-amber-900">
      Todos emprestados{a.nextDue ? ` · volta ${formatDay(a.nextDue)}` : ""}
    </span>
  );
}

/** Mensagens de sucesso/erro passadas na URL (?msg=… ou ?erro=…) depois de uma ação. */
export function Flash({ msg, erro }: { msg?: string | string[]; erro?: string | string[] }) {
  const m = Array.isArray(msg) ? msg[0] : msg;
  const e = Array.isArray(erro) ? erro[0] : erro;
  if (!m && !e) return null;
  return (
    <div
      role="status"
      className={`mb-4 rounded-xl border px-4 py-3 text-sm font-medium ${
        e ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
    >
      {e ?? m}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-stone-500">{children}</p>;
}

const COPY_STATUS: Record<string, { label: string; cls: string }> = {
  AVAILABLE: { label: "Disponível", cls: "bg-emerald-100 text-emerald-800" },
  LOANED: { label: "Emprestado", cls: "bg-amber-100 text-amber-900" },
  RESERVED: { label: "Separado p/ reserva", cls: "bg-sky-100 text-sky-800" },
  REPAIR: { label: "Em reparo", cls: "bg-stone-200 text-stone-700" },
  LOST: { label: "Extraviado", cls: "bg-red-100 text-red-800" },
};

export function CopyStatusBadge({ status }: { status: string }) {
  const s = COPY_STATUS[status] ?? { label: status, cls: "bg-stone-100" };
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}

export function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}
