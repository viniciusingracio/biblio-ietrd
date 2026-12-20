"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Scanner } from "@/components/scanner";
import { PageTitle } from "@/components/ui";
import { parseScan } from "@/lib/text";

/** Lê qualquer QR (livro ou carteirinha) e abre a ficha correspondente. */
export default function LookupPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  function onCode(text: string) {
    const scan = parseScan(text);
    if (scan?.kind === "copy") router.push(`/voluntario/exemplar/${scan.code}`);
    else if (scan?.kind === "reader") router.push(`/voluntario/leitores/carteirinha/${scan.cardNumber}`);
    else setError(`Não reconheci o código “${text}”.`);
  }

  return (
    <div>
      <PageTitle back={{ href: "/voluntario", label: "Painel" }}>Consultar QR</PageTitle>
      <p className="mb-4 text-stone-600">Leia o QR de um livro ou de uma carteirinha para ver a ficha.</p>
      <Scanner onCode={onCode} placeholder="Código do livro ou carteirinha" />
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
    </div>
  );
}
