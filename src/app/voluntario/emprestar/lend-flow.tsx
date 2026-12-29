"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { CopyChoices } from "@/components/copy-choices";
import { Scanner } from "@/components/scanner";
import {
  findReaderAction,
  lendAction,
  readerSummaryAction,
  type ChooseCopy,
  type CirculationResult,
  type ReaderSummary,
} from "../circulation-actions";

export function LendFlow({ initialReader }: { initialReader: ReaderSummary | null }) {
  const [reader, setReader] = useState<ReaderSummary | null>(initialReader);
  const [choices, setChoices] = useState<{ id: number; name: string; code: string }[]>([]);
  const [readerError, setReaderError] = useState<string | null>(null);
  const [results, setResults] = useState<CirculationResult[]>([]);
  const [choose, setChoose] = useState<ChooseCopy | null>(null);
  const [pending, startTransition] = useTransition();

  function findReader(text: string) {
    setReaderError(null);
    setChoices([]);
    startTransition(async () => {
      const r = await findReaderAction(text);
      if (r.kind === "one") setReader(r.reader);
      else if (r.kind === "many") setChoices(r.readers);
      else setReaderError(r.message);
    });
  }

  function pick(id: number) {
    startTransition(async () => {
      const r = await readerSummaryAction(id);
      if (r) {
        setReader(r);
        setChoices([]);
      }
    });
  }

  function lend(text: string) {
    if (!reader) return;
    setChoose(null);
    startTransition(async () => {
      const r = await lendAction(text, reader.id);
      if (r.ok === "choose") {
        setChoose(r);
        return;
      }
      setResults((prev) => [r, ...prev]);
      if (r.ok) {
        const fresh = await readerSummaryAction(reader.id);
        if (fresh) setReader(fresh);
      }
    });
  }

  function reset() {
    setReader(null);
    setResults([]);
    setChoose(null);
    setChoices([]);
    setReaderError(null);
  }

  if (!reader) {
    return (
      <div className="space-y-4">
        <p className="text-stone-600">
          <strong>Passo 1:</strong> leia a carteirinha do leitor ou digite o nome.
        </p>
        <Scanner onCode={findReader} placeholder="Nome ou carteirinha (ex.: L0012)" busy={pending} />
        {readerError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{readerError}</p>}
        {choices.length > 0 && (
          <ul className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white">
            {choices.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => pick(c.id)} className="flex w-full justify-between px-4 py-3 text-left">
                  <span className="font-medium">{c.name}</span>
                  <span className="font-mono text-sm text-stone-500">{c.code}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <Link href="/voluntario/leitores/novo?depois=emprestar" className="btn-secondary w-full">
          ➕ Leitor novo? Cadastrar
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-lg font-semibold">{reader.name}</p>
            <p className="font-mono text-sm text-stone-500">{reader.code}</p>
          </div>
          <button type="button" onClick={reset} className="btn-secondary btn-sm">
            Trocar leitor
          </button>
        </div>
        {!reader.active && (
          <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">Leitor inativo.</p>
        )}
        {reader.overdue > 0 && (
          <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
            Atenção: este leitor tem {reader.overdue} livro(s) em atraso.
          </p>
        )}
        {reader.activeLoans.length > 0 && (
          <div className="mt-2 text-sm">
            <p className="text-stone-500">Está com:</p>
            <ul className="list-disc pl-5">
              {reader.activeLoans.map((l) => (
                <li key={l.code} className={l.overdue ? "text-red-700" : ""}>
                  {l.title} <span className="font-mono text-stone-500">({l.code})</span> · até {l.due}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <p className="text-stone-600">
        <strong>Passo 2:</strong> leia o QR de cada livro, ou digite o número ou parte do título. Pode registrar vários seguidos.
      </p>
      <Scanner onCode={lend} busy={pending} />
      {choose && <CopyChoices data={choose} onPick={lend} onCancel={() => setChoose(null)} busy={pending} />}

      <ResultList results={results} />

      {results.some((r) => r.ok) && (
        <button type="button" onClick={reset} className="btn-secondary w-full">
          Concluir e atender outro leitor
        </button>
      )}
    </div>
  );
}

export function ResultList({ results }: { results: CirculationResult[] }) {
  if (!results.length) return null;
  return (
    <ul className="space-y-2" aria-live="polite">
      {results.map((r, i) => (
        <li
          key={i}
          className={`rounded-xl border px-4 py-3 text-sm ${
            r.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {r.ok ? (
            <>
              <p className="font-semibold">
                {r.title} <span className="font-mono font-normal">({r.code})</span>
              </p>
              <p>{r.message}</p>
              {r.holdFor && (
                <div className="mt-2 rounded-lg bg-sky-100 px-3 py-2 text-sky-900">
                  <p className="font-semibold">Separe este exemplar para {r.holdFor}.</p>
                  {r.whatsapp && (
                    <a href={r.whatsapp} target="_blank" rel="noopener" className="btn-whatsapp btn-sm mt-2">
                      Avisar no WhatsApp
                    </a>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="font-medium">{r.message}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
