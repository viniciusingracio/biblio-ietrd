import Link from "next/link";
import { SearchForm } from "@/components/title-list";
import { EmptyState, Flash, PageTitle, first } from "@/components/ui";
import { searchReaders } from "@/lib/catalog";
import { db } from "@/lib/db";
import { todayLocal } from "@/lib/dates";
import { formatPhone, readerCode } from "@/lib/text";

export default async function ReadersPage({ searchParams }: PageProps<"/voluntario/leitores">) {
  const sp = await searchParams;
  const q = first(sp.q)?.trim() ?? "";
  const readers = await searchReaders(q, q ? 50 : 30);
  const today = todayLocal();
  const loans = await db.loan.groupBy({
    by: ["readerId"],
    where: { returnedAt: null, readerId: { in: readers.map((r) => r.id) } },
    _count: true,
    _min: { dueDate: true },
  });
  const byReader = new Map(loans.map((l) => [l.readerId, l]));

  return (
    <div className="space-y-4">
      <PageTitle>Leitores</PageTitle>
      <Flash msg={sp.msg} erro={sp.erro} />
      <Link href="/voluntario/leitores/novo" className="btn-primary w-full">
        ➕ Cadastrar leitor
      </Link>
      <SearchForm action="/voluntario/leitores" q={q} placeholder="Nome, telefone ou carteirinha" />
      {readers.length ? (
        <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
          {readers.map((r) => {
            const l = byReader.get(r.id);
            const late = l?._min.dueDate && l._min.dueDate < today;
            return (
              <li key={r.id}>
                <Link href={`/voluntario/leitores/${r.id}`} className="flex justify-between gap-3 px-4 py-3 text-stone-900 no-underline">
                  <div>
                    <p className={`font-semibold ${r.active ? "" : "text-stone-400 line-through"}`}>{r.name}</p>
                    <p className="text-sm text-stone-500">{formatPhone(r.phone) || "sem telefone"}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm text-stone-500">{readerCode(r.cardNumber)}</p>
                    {l && (
                      <p className={`text-xs font-medium ${late ? "text-red-700" : "text-stone-600"}`}>
                        {l._count} livro(s){late ? " · atraso" : ""}
                      </p>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState>{q ? "Nenhum leitor encontrado." : "Nenhum leitor cadastrado ainda."}</EmptyState>
      )}
    </div>
  );
}
