import Link from "next/link";
import { notFound } from "next/navigation";
import { LoanRow } from "@/components/loan-row";
import { ReaderForm } from "@/components/reader-form";
import { EmptyState, Flash, PageTitle } from "@/components/ui";
import { cancelReservationAction, updateReaderAction } from "@/app/voluntario/actions";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { getLibrarySettings } from "@/lib/settings";
import { formatPhone, readerCode } from "@/lib/text";

export default async function ReaderPage({ params, searchParams }: PageProps<"/voluntario/leitores/[id]">) {
  const sp = await searchParams;
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const reader = await db.reader.findUnique({
    where: { id },
    include: {
      loans: { include: { copy: { include: { title: true } } }, orderBy: { loanedAt: "desc" }, take: 50 },
      reservations: { where: { status: { in: ["WAITING", "READY"] } }, include: { title: true, copy: true } },
    },
  });
  if (!reader) notFound();
  const settings = await getLibrarySettings();
  const path = `/voluntario/leitores/${reader.id}`;
  const active = reader.loans.filter((l) => !l.returnedAt);
  const history = reader.loans.filter((l) => l.returnedAt);

  return (
    <div className="space-y-6">
      <PageTitle back={{ href: "/voluntario/leitores", label: "Leitores" }}>{reader.name}</PageTitle>
      <Flash msg={sp.msg} erro={sp.erro} />
      <div className="card flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-lg font-bold">{readerCode(reader.cardNumber)}</p>
          <p className="text-sm text-stone-600">{formatPhone(reader.phone) || "sem telefone"}</p>
        </div>
        <div className="flex flex-col gap-2">
          <Link href={`/voluntario/emprestar?leitor=${reader.id}`} className="btn-primary btn-sm">
            Emprestar
          </Link>
          <Link href={`/imprimir/carteirinhas?leitor=${reader.id}`} target="_blank" className="btn-secondary btn-sm">
            Carteirinha
          </Link>
        </div>
      </div>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Com o leitor ({active.length})</h2>
        {active.length ? (
          <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {active.map((l) => (
              <LoanRow key={l.id} loan={{ ...l, reader }} back={path} showReader={false} maxRenewals={settings.maxRenewals} />
            ))}
          </ul>
        ) : (
          <EmptyState>Nenhum livro com este leitor.</EmptyState>
        )}
      </section>

      {reader.reservations.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Reservas</h2>
          <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {reader.reservations.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <Link href={`/voluntario/acervo/${r.titleId}`} className="font-medium">
                    {r.title.title}
                  </Link>
                  <p className="text-stone-500">{r.status === "READY" ? `Separado (${r.copy?.code})` : "Na fila"}</p>
                </div>
                <form action={cancelReservationAction}>
                  <input type="hidden" name="reservationId" value={r.id} />
                  <input type="hidden" name="back" value={path} />
                  <button className="text-red-600">Cancelar</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-lg font-semibold">Histórico</h2>
        {history.length ? (
          <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white text-sm">
            {history.map((l) => (
              <li key={l.id} className="flex justify-between gap-3 px-4 py-2">
                <span>{l.copy.title.title}</span>
                <span className="shrink-0 text-stone-500">{formatDate(l.loanedAt)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-stone-500">Nenhum empréstimo encerrado.</p>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Dados</h2>
        <ReaderForm action={updateReaderAction} values={reader} submitLabel="Salvar" />
      </section>
    </div>
  );
}
