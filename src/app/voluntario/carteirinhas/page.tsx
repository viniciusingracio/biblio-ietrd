import { PageTitle } from "@/components/ui";
import { db } from "@/lib/db";

export default async function CardsPage() {
  const unprinted = await db.reader.count({ where: { cardPrintedAt: null, active: true } });
  return (
    <div className="space-y-4">
      <PageTitle back={{ href: "/voluntario/mais", label: "Mais" }}>Carteirinhas</PageTitle>
      <p className="text-sm text-stone-600">
        Gera uma folha A4 com até 10 carteirinhas (85 × 54 mm, tamanho de cartão) para recortar. Para um leitor só,
        use o botão Carteirinha na ficha dele.
      </p>
      <form action="/imprimir/carteirinhas" target="_blank" className="card space-y-3">
        <label className="flex items-center gap-2">
          <input type="radio" name="filtro" value="novos" defaultChecked className="size-4" />
          Leitores sem carteirinha impressa ({unprinted})
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="filtro" value="todos" className="size-4" />
          Todos os leitores ativos
        </label>
        <button className="btn-primary w-full">Gerar carteirinhas</button>
      </form>
    </div>
  );
}
