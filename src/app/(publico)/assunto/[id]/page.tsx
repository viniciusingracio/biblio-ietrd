import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TitleList } from "@/components/title-list";
import { EmptyState, PageTitle } from "@/components/ui";
import { availabilityFor, listTitlesBySubject } from "@/lib/catalog";
import { db } from "@/lib/db";

async function load(id: string) {
  const n = Number(id);
  if (!Number.isInteger(n)) return null;
  return db.subject.findUnique({ where: { id: n } });
}

export async function generateMetadata({ params }: PageProps<"/assunto/[id]">): Promise<Metadata> {
  const s = await load((await params).id);
  return { title: s?.name ?? "Assunto" };
}

export default async function SubjectPage({ params }: PageProps<"/assunto/[id]">) {
  const subject = await load((await params).id);
  if (!subject) notFound();
  const items = await listTitlesBySubject(subject.id);
  const availability = await availabilityFor(items.map((t) => t.id));
  return (
    <div>
      <PageTitle back={{ href: "/", label: "Início" }}>{subject.name}</PageTitle>
      {subject.location && <p className="-mt-2 mb-4 text-stone-600">Na estante: {subject.location}</p>}
      {items.length ? (
        <TitleList items={items} availability={availability} />
      ) : (
        <EmptyState>Nenhum livro neste assunto ainda.</EmptyState>
      )}
    </div>
  );
}
