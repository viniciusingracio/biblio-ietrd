import Link from "next/link";
import { SearchForm, TitleList } from "@/components/title-list";
import { EmptyState, Flash, PageTitle, first } from "@/components/ui";
import { availabilityFor, searchTitles } from "@/lib/catalog";
import { db } from "@/lib/db";

export default async function CollectionPage({ searchParams }: PageProps<"/voluntario/acervo">) {
  const sp = await searchParams;
  const q = first(sp.q)?.trim() ?? "";
  const [{ items, fuzzy }, total] = await Promise.all([
    q ? searchTitles(q) : db.title.findMany({
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: { id: true, number: true, title: true, author: true, location: true, searchText: true, subject: { select: { id: true, name: true, location: true } } },
    }).then((items) => ({ items, fuzzy: false })),
    db.title.count(),
  ]);
  const availability = await availabilityFor(items.map((t) => t.id));

  return (
    <div className="space-y-4">
      <PageTitle>Acervo</PageTitle>
      <Flash msg={sp.msg} erro={sp.erro} />
      <div className="flex gap-2">
        <Link href="/voluntario/acervo/novo" className="btn-primary flex-1">
          ➕ Cadastrar livro
        </Link>
        <Link href="/voluntario/importar" className="btn-secondary flex-1">
          Importar planilha
        </Link>
      </div>
      <SearchForm action="/voluntario/acervo" q={q} placeholder="Título, autor, assunto ou número" />
      <p className="text-sm text-stone-500">
        {q
          ? fuzzy && items.length
            ? `Nada exato para “${q}”. Parecidos:`
            : `${items.length} resultado(s)`
          : `${total} título(s) no acervo. Últimos alterados:`}
      </p>
      {items.length ? (
        <TitleList items={items} availability={availability} hrefFor={(t) => `/voluntario/acervo/${t.id}`} />
      ) : (
        <EmptyState>{q ? "Nenhum livro encontrado." : "O acervo ainda está vazio. Cadastre ou importe os livros."}</EmptyState>
      )}
    </div>
  );
}
