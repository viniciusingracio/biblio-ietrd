import Link from "next/link";
import { notFound } from "next/navigation";
import { TitleForm } from "@/components/title-form";
import { AvailabilityBadge, CopyStatusBadge, Flash, PageTitle } from "@/components/ui";
import {
  addCopyAction,
  cancelReservationAction,
  deleteCopyAction,
  deleteTitleAction,
  reserveAction,
  updateTitleAction,
} from "@/app/voluntario/actions";
import { availabilityFor } from "@/lib/catalog";
import { db } from "@/lib/db";
import { formatDate, formatDay } from "@/lib/dates";
import { padNumber, readerCode } from "@/lib/text";

export default async function TitleAdminPage({ params, searchParams }: PageProps<"/voluntario/acervo/[id]">) {
  const sp = await searchParams;
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const title = await db.title.findUnique({
    where: { id },
    include: {
      copies: {
        orderBy: { suffix: "asc" },
        include: {
          loans: { where: { returnedAt: null }, include: { reader: true } },
          _count: { select: { loans: true } },
        },
      },
      reservations: {
        where: { status: { in: ["WAITING", "READY"] } },
        include: { reader: true, copy: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!title) notFound();
  const [subjects, availability] = await Promise.all([
    db.subject.findMany({ orderBy: { name: "asc" } }),
    availabilityFor([title.id]),
  ]);
  const path = `/voluntario/acervo/${title.id}`;

  return (
    <div className="space-y-6">
      <PageTitle back={{ href: "/voluntario/acervo", label: "Acervo" }}>{title.title}</PageTitle>
      <Flash msg={sp.msg} erro={sp.erro} />

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-stone-500">Nº {padNumber(title.number)}</span>
        <AvailabilityBadge a={availability.get(title.id)} />
        <Link href={`/livro/${title.number}`} className="text-sm">
          Ver no catálogo público
        </Link>
      </div>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Exemplares</h2>
        <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
          {title.copies.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div>
                <Link href={`/voluntario/exemplar/${c.code}`} className="font-mono font-semibold">
                  {c.code}
                </Link>
                {c.loans[0] && (
                  <p className="text-sm text-stone-600">
                    com {c.loans[0].reader.name} até {formatDay(c.loans[0].dueDate)}
                  </p>
                )}
                {!c.labelPrintedAt && <p className="text-xs text-amber-700">Etiqueta ainda não impressa</p>}
              </div>
              <div className="flex items-center gap-2">
                <CopyStatusBadge status={c.status} />
                {c._count.loans === 0 && title.copies.length > 1 && (
                  <form action={deleteCopyAction}>
                    <input type="hidden" name="copyId" value={c.id} />
                    <button className="text-sm text-red-600" aria-label={`Excluir ${c.code}`}>
                      Excluir
                    </button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex flex-wrap gap-2">
          <form action={addCopyAction}>
            <input type="hidden" name="titleId" value={title.id} />
            <button className="btn-secondary btn-sm">➕ Adicionar exemplar</button>
          </form>
          <Link href={`/imprimir/etiquetas?livro=${title.id}`} className="btn-secondary btn-sm" target="_blank">
            🏷️ Imprimir etiquetas deste livro
          </Link>
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Reservas</h2>
        {title.reservations.length > 0 && (
          <ol className="mb-3 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {title.reservations.map((r, i) => (
              <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p>
                    {i + 1}. <Link href={`/voluntario/leitores/${r.readerId}`}>{r.reader.name}</Link>{" "}
                    <span className="text-stone-400">({readerCode(r.reader.cardNumber)})</span>
                  </p>
                  <p className="text-stone-500">
                    {r.status === "READY" ? `Separado: ${r.copy?.code}` : `Na fila desde ${formatDate(r.createdAt)}`}
                  </p>
                </div>
                <form action={cancelReservationAction}>
                  <input type="hidden" name="reservationId" value={r.id} />
                  <input type="hidden" name="back" value={path} />
                  <button className="text-red-600">Cancelar</button>
                </form>
              </li>
            ))}
          </ol>
        )}
        <form action={reserveAction} className="flex gap-2">
          <input type="hidden" name="titleId" value={title.id} />
          <input name="reader" placeholder="Leitor: nome ou carteirinha" className="input" required />
          <button className="btn-secondary">Reservar</button>
        </form>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Dados do livro</h2>
        <TitleForm action={updateTitleAction} subjects={subjects} values={title} submitLabel="Salvar alterações" />
      </section>

      <details className="text-center">
        <summary className="cursor-pointer text-sm text-red-600">Excluir este livro</summary>
        <form action={deleteTitleAction} className="mt-2">
          <input type="hidden" name="id" value={title.id} />
          <p className="mb-2 text-sm text-stone-600">Isso apaga o livro e todos os exemplares.</p>
          <button className="btn-danger btn-sm">Sim, excluir</button>
        </form>
      </details>
    </div>
  );
}
