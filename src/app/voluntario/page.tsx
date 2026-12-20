import Link from "next/link";
import { LoanRow } from "@/components/loan-row";
import { EmptyState, Flash } from "@/components/ui";
import { cancelReservationAction } from "@/app/voluntario/actions";
import { db } from "@/lib/db";
import { addDays, formatDateTime, todayLocal } from "@/lib/dates";
import { getLibrarySettings } from "@/lib/settings";
import { readerCode } from "@/lib/text";

const loanInclude = { reader: true, copy: { include: { title: true } } } as const;

export default async function Dashboard({ searchParams }: PageProps<"/voluntario">) {
  const sp = await searchParams;
  const today = todayLocal();
  const settings = await getLibrarySettings();

  const [overdue, dueSoon, ready, waitingCount, activeCount, dueWeek] = await Promise.all([
    db.loan.findMany({ where: { returnedAt: null, dueDate: { lt: today } }, include: loanInclude, orderBy: { dueDate: "asc" } }),
    db.loan.findMany({
      where: { returnedAt: null, dueDate: { gte: today, lte: addDays(today, 2) } },
      include: loanInclude,
      orderBy: { dueDate: "asc" },
    }),
    db.reservation.findMany({
      where: { status: "READY" },
      include: { reader: true, title: true, copy: true },
      orderBy: { readyAt: "asc" },
    }),
    db.reservation.count({ where: { status: "WAITING" } }),
    db.loan.count({ where: { returnedAt: null } }),
    db.loan.count({ where: { returnedAt: null, dueDate: { gte: today, lte: addDays(today, 7) } } }),
  ]);

  return (
    <div className="space-y-6">
      <Flash msg={sp.msg} erro={sp.erro} />

      <div className="grid grid-cols-2 gap-3">
        <Link href="/voluntario/emprestar" className="btn-primary py-5 text-lg">
          📤 Emprestar
        </Link>
        <Link href="/voluntario/devolver" className="btn-primary py-5 text-lg">
          📥 Devolver
        </Link>
        <Link href="/voluntario/consultar" className="btn-secondary">
          🔎 Consultar QR
        </Link>
        <Link href="/voluntario/leitores/novo" className="btn-secondary">
          ➕ Novo leitor
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <Stat label="emprestados" value={activeCount} href="/voluntario/emprestimos" />
        <Stat label="atrasados" value={overdue.length} href="/voluntario/emprestimos?filtro=atrasados" alert={overdue.length > 0} />
        <Stat label="vencem em 7 dias" value={dueWeek} href="/voluntario/emprestimos?filtro=semana" />
      </div>

      <Section title={`Atrasados (${overdue.length})`}>
        {overdue.length ? (
          <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {overdue.map((l) => (
              <LoanRow key={l.id} loan={l} back="/voluntario" maxRenewals={settings.maxRenewals} />
            ))}
          </ul>
        ) : (
          <EmptyState>Nenhum empréstimo atrasado. 🎉</EmptyState>
        )}
      </Section>

      <Section title={`Vencem em até 2 dias (${dueSoon.length})`}>
        {dueSoon.length ? (
          <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {dueSoon.map((l) => (
              <LoanRow key={l.id} loan={l} back="/voluntario" maxRenewals={settings.maxRenewals} />
            ))}
          </ul>
        ) : (
          <EmptyState>Nada vencendo nos próximos dias.</EmptyState>
        )}
      </Section>

      <Section title={`Reservas separadas (${ready.length})`}>
        {waitingCount > 0 && (
          <p className="mb-2 text-sm text-stone-600">
            Mais {waitingCount} reserva(s) aguardando um exemplar ser devolvido.
          </p>
        )}
        {ready.length ? (
          <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {ready.map((r) => (
              <li key={r.id} className="px-4 py-3">
                <p className="font-semibold">{r.title.title}</p>
                <p className="text-sm text-stone-600">
                  Separado <span className="font-mono">{r.copy?.code}</span> para{" "}
                  <Link href={`/voluntario/leitores/${r.readerId}`}>{r.reader.name}</Link> ({readerCode(r.reader.cardNumber)})
                  {r.readyAt && ` desde ${formatDateTime(r.readyAt)}`}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {r.reader.phone && (
                    <a href={`/voluntario/avisar-reserva/${r.id}`} target="_blank" rel="noopener" className="btn-whatsapp btn-sm">
                      Avisar no WhatsApp
                    </a>
                  )}
                  <form action={cancelReservationAction}>
                    <input type="hidden" name="reservationId" value={r.id} />
                    <input type="hidden" name="back" value="/voluntario" />
                    <button className="btn-danger btn-sm">Cancelar reserva</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>Nenhum livro separado para reserva.</EmptyState>
        )}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Stat({ label, value, href, alert }: { label: string; value: number; href: string; alert?: boolean }) {
  return (
    <Link href={href} className="card px-2 py-3 text-stone-900 no-underline">
      <p className={`text-2xl font-bold ${alert ? "text-red-700" : ""}`}>{value}</p>
      <p className="text-xs text-stone-500">{label}</p>
    </Link>
  );
}
