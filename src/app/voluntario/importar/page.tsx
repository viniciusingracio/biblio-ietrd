import { PageTitle } from "@/components/ui";
import { ImportForm } from "./import-form";

export default function ImportPage() {
  return (
    <div className="space-y-4">
      <PageTitle back={{ href: "/voluntario/mais", label: "Mais" }}>Importar planilha</PageTitle>
      <div className="text-sm text-stone-600">
        <p>
          A planilha precisa das colunas <strong>número</strong> e <strong>título</strong>. Também aceita{" "}
          <strong>autor</strong>, <strong>assunto</strong>, <strong>exemplares</strong>, <strong>isbn</strong> e{" "}
          <strong>localização</strong>.
        </p>
        <p className="mt-1">
          Livros que já existem (mesmo número) são atualizados. Exemplares nunca são apagados: se a planilha disser 3 e
          o livro tiver 2, cria mais 1. <a href="/modelo-importacao.csv">Baixar planilha modelo</a>.
        </p>
      </div>
      <ImportForm />
    </div>
  );
}
