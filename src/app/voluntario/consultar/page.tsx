"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Scanner } from "@/components/scanner";
import { PageTitle } from "@/components/ui";
import { parseScan } from "@/lib/text";
import { titleIdByNumberAction } from "../circulation-actions";

/** Lê qualquer QR (livro ou carteirinha), ou acha o livro pelo número ou título, e abre a ficha. */
export default function LookupPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onCode(text: string) {
    setError(null);
    const scan = parseScan(text);
    if (scan?.kind === "copy") router.push(`/voluntario/exemplar/${scan.code}`);
    else if (scan?.kind === "reader") router.push(`/voluntario/leitores/carteirinha/${scan.cardNumber}`);
    else if (text.includes("://")) setError("Esse QR não é da biblioteca.");
    else
      startTransition(async () => {
        const id = /^\d{1,6}$/.test(text) ? await titleIdByNumberAction(Number(text)) : null;
        router.push(id ? `/voluntario/acervo/${id}` : `/voluntario/acervo?q=${encodeURIComponent(text)}`);
      });
  }

  return (
    <div>
      <PageTitle back={{ href: "/voluntario", label: "Painel" }}>Consultar QR</PageTitle>
      <p className="mb-4 text-stone-600">Leia o QR de um livro ou de uma carteirinha, ou digite o número ou o título do livro.</p>
      <Scanner onCode={onCode} placeholder="Livro ou carteirinha (ex.: L0012)" busy={pending} />
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
    </div>
  );
}
