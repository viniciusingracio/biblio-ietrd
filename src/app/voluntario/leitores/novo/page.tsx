import { ReaderForm } from "@/components/reader-form";
import { Flash, PageTitle, first } from "@/components/ui";
import { createReaderAction } from "@/app/voluntario/actions";

export default async function NewReaderPage({ searchParams }: PageProps<"/voluntario/leitores/novo">) {
  const sp = await searchParams;
  const then = first(sp.depois) === "emprestar" ? "emprestar" : undefined;
  return (
    <div>
      <PageTitle back={{ href: "/voluntario/leitores", label: "Leitores" }}>Cadastrar leitor</PageTitle>
      <Flash msg={sp.msg} erro={sp.erro} />
      <ReaderForm
        action={createReaderAction}
        then={then}
        submitLabel={then ? "Cadastrar e continuar o empréstimo" : "Cadastrar"}
      />
    </div>
  );
}
