import Link from "next/link";
import { EmptyState, Flash, PageTitle } from "@/components/ui";
import { applySubjectRangeAction, deleteSubjectAction, saveSubjectAction } from "@/app/voluntario/actions";
import { db } from "@/lib/db";

type S = { id?: number; name?: string; rangeStart?: number | null; rangeEnd?: number | null; location?: string | null };

function SubjectFields({ s }: { s: S }) {
  return (
    <>
      {s.id && <input type="hidden" name="id" value={s.id} />}
      <input name="name" required defaultValue={s.name} placeholder="Nome do assunto" className="input" maxLength={120} />
      <div className="grid grid-cols-2 gap-2">
        <input name="rangeStart" type="number" min={1} defaultValue={s.rangeStart ?? ""} placeholder="Do nº" className="input" />
        <input name="rangeEnd" type="number" min={1} defaultValue={s.rangeEnd ?? ""} placeholder="Até o nº" className="input" />
      </div>
      <input name="location" defaultValue={s.location ?? ""} placeholder="Localização (ex.: Estante 2, prateleiras 1–3)" className="input" maxLength={200} />
    </>
  );
}

export default async function SubjectsPage({ searchParams }: PageProps<"/voluntario/assuntos">) {
  const sp = await searchParams;
  const subjects = await db.subject.findMany({
    orderBy: [{ rangeStart: "asc" }, { name: "asc" }],
    include: { _count: { select: { titles: true } } },
  });
  const noSubject = await db.title.count({ where: { subjectId: null } });

  return (
    <div className="space-y-5">
      <PageTitle back={{ href: "/voluntario/mais", label: "Mais" }}>Assuntos</PageTitle>
      <Flash msg={sp.msg} erro={sp.erro} />
      <p className="text-sm text-stone-600">
        Os assuntos seguem os grupos da numeração atual. Com a faixa de números preenchida, o botão “Ligar livros da
        faixa” coloca no assunto os livros que ainda estão sem assunto.
        {noSubject > 0 && <strong> {noSubject} livro(s) sem assunto.</strong>}
      </p>

      <details className="card" open={subjects.length === 0}>
        <summary className="cursor-pointer font-semibold">➕ Novo assunto</summary>
        <form action={saveSubjectAction} className="mt-3 space-y-2">
          <SubjectFields s={{}} />
          <button className="btn-primary w-full">Criar assunto</button>
        </form>
      </details>

      {subjects.length ? (
        <ul className="space-y-3">
          {subjects.map((s) => (
            <li key={s.id} className="card">
              <details>
                <summary className="flex cursor-pointer items-center justify-between gap-3">
                  <span>
                    <span className="font-semibold">{s.name}</span>
                    <span className="block text-sm text-stone-500">
                      {s.rangeStart !== null && s.rangeEnd !== null ? `nº ${s.rangeStart}–${s.rangeEnd} · ` : ""}
                      {s._count.titles} livro(s){s.location ? ` · ${s.location}` : ""}
                    </span>
                  </span>
                  <span className="text-sm text-brand-700">Editar</span>
                </summary>
                <form action={saveSubjectAction} className="mt-3 space-y-2">
                  <SubjectFields s={s} />
                  <button className="btn-primary w-full">Salvar</button>
                </form>
                <div className="mt-2 flex flex-wrap gap-2">
                  {s.rangeStart !== null && s.rangeEnd !== null && (
                    <form action={applySubjectRangeAction}>
                      <input type="hidden" name="id" value={s.id} />
                      <button className="btn-secondary btn-sm">Ligar livros da faixa</button>
                    </form>
                  )}
                  <Link href={`/imprimir/etiquetas?assunto=${s.id}`} target="_blank" className="btn-secondary btn-sm">
                    Etiquetas deste assunto
                  </Link>
                  <form action={deleteSubjectAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <button className="btn-danger btn-sm">Excluir</button>
                  </form>
                </div>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>Nenhum assunto ainda.</EmptyState>
      )}
    </div>
  );
}
