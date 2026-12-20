"use client";

import Link from "next/link";

export function PrintToolbar({
  count,
  noun,
  backHref,
  markAction,
  ids,
  marked,
  here,
}: {
  count: number;
  noun: string;
  backHref: string;
  markAction?: (form: FormData) => Promise<void>;
  ids?: number[];
  marked?: boolean;
  /** URL desta página, para voltar a ela depois de marcar. */
  here?: string;
}) {
  return (
    <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2">
      <Link href={backHref} className="btn-secondary btn-sm">
        ← Voltar
      </Link>
      <p className="flex-1 text-sm text-stone-700">
        {count} {noun}
      </p>
      <button type="button" onClick={() => window.print()} className="btn-primary btn-sm" disabled={count === 0}>
        🖨️ Imprimir
      </button>
      {markAction && ids && ids.length > 0 && !marked && (
        <form action={markAction}>
          <input type="hidden" name="ids" value={ids.join(",")} />
          <input type="hidden" name="here" value={here ?? ""} />
          <button className="btn-secondary btn-sm">Marcar como impressas</button>
        </form>
      )}
      {marked && <span className="text-sm font-medium text-emerald-700">✓ Marcadas como impressas</span>}
    </div>
  );
}
