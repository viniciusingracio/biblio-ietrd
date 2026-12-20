"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { importAction, type ImportState } from "./actions";

export function ImportForm() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importAction, {});
  // O conteúdo fica guardado aqui para servir às duas etapas (conferir e importar).
  const [text, setText] = useState("");
  const [fileError, setFileError] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (/\.xlsx?$/i.test(file.name)) {
      setFileError("Salve a planilha como CSV (Arquivo → Salvar como → CSV) ou copie e cole as linhas abaixo.");
      return;
    }
    setText(await file.text());
  }
  return (
    <div className="space-y-4">
      <form action={action} className="card space-y-4">
        <div>
          <label className="label" htmlFor="file">
            Arquivo CSV
          </label>
          <input id="file" type="file" accept=".csv,text/csv,.txt,.tsv" onChange={onFile} className="block w-full text-sm" />
          {fileError && <p className="mt-1 text-sm text-red-700">{fileError}</p>}
        </div>
        <div>
          <label className="label" htmlFor="text">
            …ou cole aqui as linhas da planilha (com o cabeçalho)
          </label>
          <textarea
            id="text"
            name="text"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"número\ttítulo\tautor\tassunto\texemplares\n123\tO Livro dos Espíritos\tAllan Kardec\tCodificação\t3"}
            className="input font-mono text-xs"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button name="mode" value="simular" className="btn-secondary" disabled={pending}>
            {pending ? "Lendo…" : "1. Conferir"}
          </button>
          <button
            name="mode"
            value="importar"
            className="btn-primary"
            disabled={pending || !state.dryRun || (state.errors?.length ?? 0) > 0}
          >
            2. Importar
          </button>
        </div>
        <p className="text-xs text-stone-500">
          Confira primeiro: nada é gravado até você apertar Importar.
        </p>
      </form>

      {state.errors && state.errors.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="mb-1 font-semibold">Corrija na planilha antes de importar:</p>
          <ul className="list-disc space-y-0.5 pl-5">
            {state.errors.slice(0, 30).map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
          {state.errors.length > 30 && <p className="mt-1">…e mais {state.errors.length - 30}.</p>}
        </div>
      )}

      {state.summary && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            state.done ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-sky-200 bg-sky-50 text-sky-900"
          }`}
        >
          <p className="mb-1 font-semibold">{state.done ? "Importação concluída:" : `Conferência de ${state.total} livro(s):`}</p>
          <ul className="list-disc pl-5">
            <li>{state.summary.newTitles} título(s) novo(s)</li>
            <li>{state.summary.updatedTitles} título(s) já existente(s), atualizado(s)</li>
            <li>{state.summary.newCopies} exemplar(es) novo(s)</li>
            {state.summary.newSubjects.length > 0 && <li>Assuntos novos: {state.summary.newSubjects.join(", ")}</li>}
          </ul>
          {state.done && (
            <Link href="/voluntario/etiquetas" className="btn-primary btn-sm mt-3">
              Imprimir etiquetas dos novos exemplares
            </Link>
          )}
        </div>
      )}

      {state.preview && !state.done && (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 text-stone-600">
              <tr>
                <th className="px-2 py-1.5">Nº</th>
                <th className="px-2 py-1.5">Título</th>
                <th className="px-2 py-1.5">Autor</th>
                <th className="px-2 py-1.5">Assunto</th>
                <th className="px-2 py-1.5">Ex.</th>
              </tr>
            </thead>
            <tbody>
              {state.preview.map((r) => (
                <tr key={r.number} className="border-t border-stone-100">
                  <td className="px-2 py-1 font-mono">{r.number}</td>
                  <td className="px-2 py-1">{r.title}</td>
                  <td className="px-2 py-1">{r.author}</td>
                  <td className="px-2 py-1">{r.subject}</td>
                  <td className="px-2 py-1">{r.copies}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
