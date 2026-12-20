import Link from "next/link";
import { notFound } from "next/navigation";
import { LoanRow } from "@/components/loan-row";
import { CopyStatusBadge, Flash, PageTitle } from "@/components/ui";
import { setCopyStatusAction } from "@/app/voluntario/actions";
import { db } from "@/lib/db";
import { formatDate, formatDay } from "@/lib/dates";
import { getLibrarySettings } from "@/lib/settings";
import { parseScan } from "@/lib/text";

export default async function CopyPage({ params, searchParams }: PageProps<"/voluntario/exemplar/[codigo]">) {
  const sp = await searchParams;
  const scan = parseScan(decodeURIComponent((await params).codigo));
  if (scan?.kind !== "copy") notFound();
  const copy = await db.copy.findUnique({
    where: { code: scan.code },
    include: {
      title: true,
      loans: { include: { reader: true }, orderBy: { loanedAt: "desc" }, take: 20 },
      heldFor: { where: { status: "READY" }, include: { reader: true } },
    },
  });
  if (!copy) notFound();
  const settings = await getLibrarySettings();
  const active = copy.loans.find((l) => !l.returnedAt);
  const history = copy.loans.filter((l) => l.returnedAt);
  const path = `/voluntario/exemplar/${copy.code}`;

  return (
    <div className="space-y-5">
      <PageTitle back={{ href: `/voluntario/acervo/${copy.titleId}`, label: "Ficha do livro" }}>
        {copy.title.title}
      </PageTitle>
      <Flash msg={sp.msg} erro={sp.erro} />
      <div className="card flex items-center justify-between">
        <div>
          <p className="font-mono text-xl font-bold">{copy.code}</p>
          <p className="text-sm text-stone-600">{copy.title.author}</p>
        </div>
        <CopyStatusBadge status={copy.status} />
      </div>

      {active && (
        <section>
          <h2 className="mb-2 font-semibold">Empréstimo atual</h2>
          <ul className="rounded-2xl border border-stone-200 bg-white">
            <LoanRow loan={{ ...active, copy }} back={path} maxRenewals={settings.maxRenewals} />
          </ul>
          <Link href="/voluntario/devolver" className="btn-primary mt-3 w-full">
            Registrar devolução
          </Link>
        </section>
      )}

      {copy.heldFor.map((r) => (
        <p key={r.id} className="rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900">
          Separado para <Link href={`/voluntario/leitores/${r.readerId}`}>{r.reader.name}</Link> (reserva).
        </p>
      ))}

      {!active && copy.status !== "RESERVED" && (
        <section className="card">
          <h2 className="mb-2 font-semibold">Mudar situação</h2>
          <form action={setCopyStatusAction} className="flex flex-wrap gap-2">
            <input type="hidden" name="copyId" value={copy.id} />
            <input type="hidden" name="back" value={path} />
            {copy.status !== "AVAILABLE" && (
              <button name="status" value="AVAILABLE" className="btn-secondary btn-sm">
                Disponível
              </button>
            )}
            {copy.status !== "REPAIR" && (
              <button name="status" value="REPAIR" className="btn-secondary btn-sm">
                Em reparo
              </button>
            )}
            {copy.status !== "LOST" && (
              <button name="status" value="LOST" className="btn-danger btn-sm">
                Extraviado
              </button>
            )}
          </form>
        </section>
      )}

      <section>
        <h2 className="mb-2 font-semibold">Histórico</h2>
        {history.length ? (
          <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white text-sm">
            {history.map((l) => (
              <li key={l.id} className="flex justify-between gap-3 px-4 py-2">
                <Link href={`/voluntario/leitores/${l.readerId}`}>{l.reader.name}</Link>
                <span className="text-stone-500">
                  {formatDate(l.loanedAt)} → {l.returnedAt ? formatDate(l.returnedAt) : formatDay(l.dueDate)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-stone-500">Ainda não foi emprestado.</p>
        )}
      </section>
    </div>
  );
}
