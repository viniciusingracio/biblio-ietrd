import Link from "next/link";
import { LoanRow } from "@/components/loan-row";
import { EmptyState, Flash, PageTitle, first } from "@/components/ui";
import { db } from "@/lib/db";
import { addDays, todayLocal } from "@/lib/dates";
import { getLibrarySettings } from "@/lib/settings";
import type { Prisma } from "@/generated/prisma/client";

const FILTERS = {
  todos: "Todos",
  atrasados: "Atrasados",
  semana: "Vencem em 7 dias",
} as const;

export default async function LoansPage({ searchParams }: PageProps<"/voluntario/emprestimos">) {
  const sp = await searchParams;
  const f = (first(sp.filtro) ?? "todos") as keyof typeof FILTERS;
  const filter = f in FILTERS ? f : "todos";
  const today = todayLocal();
  const where: Prisma.LoanWhereInput = { returnedAt: null };
  if (filter === "atrasados") where.dueDate = { lt: today };
  if (filter === "semana") where.dueDate = { gte: today, lte: addDays(today, 7) };
  const [loans, settings] = await Promise.all([
    db.loan.findMany({ where, include: { reader: true, copy: { include: { title: true } } }, orderBy: { dueDate: "asc" } }),
    getLibrarySettings(),
  ]);
  const path = `/voluntario/emprestimos?filtro=${filter}`;

  return (
    <div className="space-y-4">
      <PageTitle>Empréstimos em aberto</PageTitle>
      <Flash msg={sp.msg} erro={sp.erro} />
      <div className="flex gap-2 overflow-x-auto">
        {Object.entries(FILTERS).map(([key, label]) => (
          <Link
            key={key}
            href={`/voluntario/emprestimos?filtro=${key}`}
            className={`badge px-3 py-1.5 text-sm no-underline ${
              filter === key ? "bg-brand-700 text-white" : "bg-white text-stone-700 ring-1 ring-stone-300"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>
      {loans.length ? (
        <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
          {loans.map((l) => (
            <LoanRow key={l.id} loan={l} back={path} maxRenewals={settings.maxRenewals} />
          ))}
        </ul>
      ) : (
        <EmptyState>Nenhum empréstimo neste filtro.</EmptyState>
      )}
    </div>
  );
}
