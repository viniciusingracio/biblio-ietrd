import { TitleForm } from "@/components/title-form";
import { Flash, PageTitle } from "@/components/ui";
import { createTitleAction } from "@/app/voluntario/actions";
import { nextFreeNumber } from "@/lib/catalog";
import { db } from "@/lib/db";

export default async function NewTitlePage({ searchParams }: PageProps<"/voluntario/acervo/novo">) {
  const sp = await searchParams;
  const [subjects, number] = await Promise.all([db.subject.findMany({ orderBy: { name: "asc" } }), nextFreeNumber()]);
  return (
    <div>
      <PageTitle back={{ href: "/voluntario/acervo", label: "Acervo" }}>Cadastrar livro</PageTitle>
      <Flash msg={sp.msg} erro={sp.erro} />
      <p className="mb-3 text-sm text-stone-600">
        Use o número que o livro já tem na biblioteca. O próximo número livre é {number}.
      </p>
      <TitleForm action={createTitleAction} subjects={subjects} values={{ number }} isNew submitLabel="Cadastrar" />
    </div>
  );
}
