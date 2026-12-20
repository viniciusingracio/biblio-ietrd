import Link from "next/link";
import { AvailabilityBadge } from "@/components/ui";
import type { Availability, TitleListItem } from "@/lib/catalog";
import { padNumber } from "@/lib/text";

export function TitleList({
  items,
  availability,
  hrefFor = (t) => `/livro/${t.number}`,
}: {
  items: TitleListItem[];
  availability: Map<number, Availability>;
  hrefFor?: (t: TitleListItem) => string;
}) {
  return (
    <ul className="divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white">
      {items.map((t) => (
        <li key={t.id}>
          <Link href={hrefFor(t)} className="block px-4 py-3 text-stone-900 no-underline hover:bg-stone-50">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold leading-snug">{t.title}</p>
                <p className="text-sm text-stone-600">
                  {t.author ?? "Autor não informado"}
                  {t.subject ? ` · ${t.subject.name}` : ""}
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs text-stone-400">{padNumber(t.number)}</span>
            </div>
            <div className="mt-1.5">
              <AvailabilityBadge a={availability.get(t.id)} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function SearchForm({ action, q, placeholder }: { action: string; q?: string; placeholder?: string }) {
  return (
    <form action={action} className="flex gap-2" role="search">
      <input
        name="q"
        type="search"
        defaultValue={q}
        placeholder={placeholder ?? "Título, autor ou assunto"}
        className="input"
        aria-label="Buscar"
        enterKeyHint="search"
      />
      <button type="submit" className="btn-primary">
        Buscar
      </button>
    </form>
  );
}
