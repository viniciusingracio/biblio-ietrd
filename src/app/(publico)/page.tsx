import Link from "next/link";
import { SearchForm, TitleList } from "@/components/title-list";
import { EmptyState, first } from "@/components/ui";
import { availabilityFor, searchTitles } from "@/lib/catalog";
import { db } from "@/lib/db";

export default async function Home({ searchParams }: PageProps<"/">) {
  const q = first((await searchParams).q)?.trim() ?? "";

  if (q) {
    const { items, fuzzy } = await searchTitles(q);
    const availability = await availabilityFor(items.map((t) => t.id));
    return (
      <div className="space-y-4">
        <SearchForm action="/" q={q} />
        {fuzzy && items.length > 0 && (
          <p className="text-sm text-stone-600">Não achei exatamente “{q}”. Talvez seja um destes:</p>
        )}
        {items.length ? (
          <TitleList items={items} availability={availability} />
        ) : (
          <EmptyState>Nenhum livro encontrado para “{q}”.</EmptyState>
        )}
      </div>
    );
  }

  const subjects = await db.subject.findMany({
    orderBy: [{ rangeStart: "asc" }, { name: "asc" }],
    include: { _count: { select: { titles: true } } },
  });

  return (
    <div className="space-y-6">
      <section>
        <h1 className="mb-1 text-2xl font-bold">Procure um livro</h1>
        <p className="mb-3 text-stone-600">Veja se o livro existe, onde fica na estante e se está disponível.</p>
        <SearchForm action="/" />
      </section>

      {subjects.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Assuntos</h2>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {subjects.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/assunto/${s.id}`}
                  className="card flex items-center justify-between text-stone-900 no-underline hover:border-brand-600"
                >
                  <span className="font-medium">{s.name}</span>
                  <span className="text-sm text-stone-500">{s._count.titles}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
