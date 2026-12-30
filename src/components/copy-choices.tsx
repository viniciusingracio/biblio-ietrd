"use client";

import { CopyStatusBadge } from "@/components/ui";
import type { CopyChoice } from "@/lib/copy-search";

/** Lista para o voluntário tocar no exemplar certo quando a busca não resolve sozinha. */
export function CopyChoices({
  data,
  onPick,
  onCancel,
  busy = false,
}: {
  data: { message: string; choices: CopyChoice[] };
  onPick: (code: string) => void;
  onCancel: () => void;
  busy?: boolean;
}) {
  return (
    <section aria-live="polite">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="font-medium">{data.message}</p>
        <button type="button" onClick={onCancel} className="btn-secondary btn-sm shrink-0">
          Cancelar
        </button>
      </div>
      <ul className="divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white">
        {data.choices.map((c) => (
          <li key={c.code}>
            <button
              type="button"
              onClick={() => onPick(c.code)}
              disabled={busy || !c.selectable}
              className="block w-full px-4 py-3 text-left hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug">{c.title}</span>
                  <span className="block text-sm text-stone-600">{c.author ?? "Autor não informado"}</span>
                </span>
                <span className="shrink-0 font-mono text-sm text-stone-500">{c.code}</span>
              </span>
              <span className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-stone-600">
                <CopyStatusBadge status={c.status} />
                {c.detail}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
