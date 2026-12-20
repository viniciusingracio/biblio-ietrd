import { PageTitle } from "@/components/ui";
import { db } from "@/lib/db";
import { SHEET_MODELS } from "@/lib/labels";

export default async function LabelsPage() {
  const [subjects, unprinted] = await Promise.all([
    db.subject.findMany({ orderBy: [{ rangeStart: "asc" }, { name: "asc" }] }),
    db.copy.count({ where: { labelPrintedAt: null, status: { not: "LOST" } } }),
  ]);
  return (
    <div className="space-y-4">
      <PageTitle back={{ href: "/voluntario/mais", label: "Mais" }}>Etiquetas QR</PageTitle>
      <p className="text-sm text-stone-600">
        Cada etiqueta traz o QR, o código do exemplar e o título abreviado. Abre uma página pronta para imprimir em
        papel adesivo A4 (ou salvar em PDF). Na impressão, escolha <strong>tamanho real / 100%</strong> e margens{" "}
        <strong>nenhuma</strong>.
      </p>
      <form action="/imprimir/etiquetas" target="_blank" className="card space-y-4">
        <fieldset className="space-y-2">
          <legend className="label">Quais exemplares</legend>
          <label className="flex items-center gap-2">
            <input type="radio" name="filtro" value="novos" defaultChecked className="size-4" />
            Só os que ainda não têm etiqueta ({unprinted})
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="filtro" value="assunto" className="size-4" />
            Um assunto:
          </label>
          <select name="assunto" className="input" defaultValue="">
            <option value="">— escolha —</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2">
            <input type="radio" name="filtro" value="faixa" className="size-4" />
            Uma faixa de números:
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input name="de" type="number" min={1} placeholder="Do nº" className="input" />
            <input name="ate" type="number" min={1} placeholder="Até o nº" className="input" />
          </div>
        </fieldset>
        <div>
          <label className="label" htmlFor="modelo">
            Folha adesiva
          </label>
          <select id="modelo" name="modelo" className="input" defaultValue="a4-65">
            {SHEET_MODELS.filter((m) => m.id !== "a4-10").map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="pular">
            Pular etiquetas já usadas no início da folha
          </label>
          <input id="pular" name="pular" type="number" min={0} max={64} defaultValue={0} className="input" />
        </div>
        <button className="btn-primary w-full">Gerar folha de etiquetas</button>
      </form>
    </div>
  );
}
