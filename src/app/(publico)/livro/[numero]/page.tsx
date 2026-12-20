import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AvailabilityBadge, PageTitle } from "@/components/ui";
import { availabilityFor } from "@/lib/catalog";
import { db } from "@/lib/db";
import { formatDay } from "@/lib/dates";
import { padNumber } from "@/lib/text";

async function load(numero: string) {
  const n = Number(numero);
  if (!Number.isInteger(n)) return null;
  return db.title.findUnique({ where: { number: n }, include: { subject: true } });
}

export async function generateMetadata({ params }: PageProps<"/livro/[numero]">): Promise<Metadata> {
  const t = await load((await params).numero);
  return { title: t?.title ?? "Livro" };
}

export default async function TitlePage({ params }: PageProps<"/livro/[numero]">) {
  const title = await load((await params).numero);
  if (!title) notFound();
  const a = (await availabilityFor([title.id])).get(title.id);
  const location = title.location ?? title.subject?.location;

  return (
    <article>
      <PageTitle back={{ href: "/", label: "Buscar outro livro" }}>{title.title}</PageTitle>
      <div className="card space-y-4">
        <div className="flex gap-4">
          {title.coverUrl && (
            // Capas vêm de bases públicas (Open Library, Google Books), com domínios variados.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={title.coverUrl} alt="" className="h-36 w-24 shrink-0 rounded-lg object-cover shadow" />
          )}
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
            <dt className="text-stone-500">Autor</dt>
            <dd className="font-medium">{title.author ?? "Não informado"}</dd>
            <dt className="text-stone-500">Assunto</dt>
            <dd className="font-medium">
              {title.subject ? <Link href={`/assunto/${title.subject.id}`}>{title.subject.name}</Link> : "—"}
            </dd>
            <dt className="text-stone-500">Número</dt>
            <dd className="font-mono font-medium">{padNumber(title.number)}</dd>
            {location && (
              <>
                <dt className="text-stone-500">Na estante</dt>
                <dd className="font-medium">{location}</dd>
              </>
            )}
          </dl>
        </div>
        <div className="rounded-xl bg-stone-50 p-3">
          <AvailabilityBadge a={a} />
          {a && a.total > 0 && a.available === 0 && a.nextDue && (
            <p className="mt-2 text-sm text-stone-600">Previsão da próxima devolução: {formatDay(a.nextDue, true)}.</p>
          )}
          {a && a.available === 0 && (
            <p className="mt-2 text-sm text-stone-600">Quer reservar? Fale com um voluntário da biblioteca.</p>
          )}
        </div>
        {title.synopsis && <p className="leading-relaxed whitespace-pre-line text-stone-700">{title.synopsis}</p>}
      </div>
    </article>
  );
}
